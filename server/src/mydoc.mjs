import { config, isDemoMode } from "./config.mjs";

export class MyDocError extends Error {
  constructor(message, status = 502, details = null) {
    super(message);
    this.name = "MyDocError";
    this.status = status;
    this.details = details;
  }
}

const cache = new Map();
let chain = Promise.resolve();
let lastRequestAt = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function enqueue(task) {
  const run = chain.then(async () => {
    const wait = Math.max(0, config.mydocMinIntervalMs - (Date.now() - lastRequestAt));
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return task();
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function buildUrl(path, query) {
  const url = new URL(config.mydocBaseUrl + path);
  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/**
 * Единый выход в API MyDoc:
 * - последовательная очередь (лимит 1 запрос / 2 секунды);
 * - TTL-кэш чтения;
 * - API отдаёт ошибки с HTTP 200 и IsSuccess:false, поэтому проверяем тело.
 */
export async function mydoc(path, { method = "GET", query, body, ttl = 0, timeoutMs = 20000 } = {}) {
  if (isDemoMode()) throw new MyDocError("MYDOC_TOKEN не задан", 503);

  const url = buildUrl(path, query);
  const cacheKey = method === "GET" ? url : null;

  if (cacheKey && ttl > 0) {
    const hit = cache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) return hit.value;
  }

  const value = await enqueue(async () => {
    const attempt = async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          method,
          headers: {
            Authorization: config.mydocToken,
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        const text = await res.text();
        let json = null;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          throw new MyDocError("MyDoc вернул не-JSON ответ", 502, text.slice(0, 200));
        }

        if (res.status === 401) throw new MyDocError("MyDoc: неверный токен", 502, json);
        if (res.status === 403) throw new MyDocError("MyDoc: нет прав на филиал", 403, json);
        if (res.status === 429) throw new MyDocError("MyDoc: превышен лимит запросов", 429, json);
        if (res.status >= 500) throw new MyDocError(`MyDoc: ошибка ${res.status}`, 502, json);
        if (json?.IsSuccess === false) {
          throw new MyDocError(json.Error || "MyDoc: ошибка запроса", 422, json);
        }
        return json?.Data ?? null;
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      return await attempt();
    } catch (error) {
      // повторяем только безопасные GET и только при перегрузке/сетевой ошибке
      const retryable =
        method === "GET" && [429, 502, 503, 504].includes(Number(error?.status));
      if (!retryable) {
        if (error?.name === "AbortError") throw new MyDocError("MyDoc не ответил вовремя", 504);
        if (error instanceof MyDocError) throw error;
        throw new MyDocError("MyDoc: сеть недоступна", 502, String(error));
      }
      await sleep(config.mydocMinIntervalMs);
      return await attempt();
    }
  });

  if (cacheKey && ttl > 0) cache.set(cacheKey, { value, expiresAt: Date.now() + ttl * 1000 });
  return value;
}

export const ttl = {
  branches: 900,
  services: 600,
  staff: 600,
  slots: 20,
  patients: 120,
  journal: 60,
  seeing: 300,
};

export async function getBranches() {
  const data = await mydoc("/branches", { query: { limit: 100 }, ttl: ttl.branches });
  return Array.isArray(data) ? data : [];
}

export async function getStaff(branchId) {
  const list = await mydoc("/bookingstaff", { query: { branch_id: branchId }, ttl: ttl.staff });
  return Array.isArray(list) ? list : [];
}

export function clearCache() {
  cache.clear();
}
