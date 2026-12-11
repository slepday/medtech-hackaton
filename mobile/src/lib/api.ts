import Constants from "expo-constants";

function resolveBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (host) return `http://${host}:8787`;
  return "http://localhost:8787";
}

export const API_BASE_URL = resolveBaseUrl();

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "error") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  timeoutMs?: number;
};

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, query, timeoutMs = 30000 } = options;

  let url = API_BASE_URL + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      qs.set(key, String(value));
    }
    const s = qs.toString();
    if (s) url += `?${s}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError("Сервер вернул неожиданный ответ", res.status, "bad_response");
    }

    if (!res.ok) {
      throw new ApiError(json?.error?.message || `Ошибка ${res.status}`, res.status, json?.error?.code || "http");
    }
    return json as T;
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    if (error?.name === "AbortError") throw new ApiError("Сервер не отвечает, проверьте сеть", 504, "timeout");
    throw new ApiError(`Нет связи с сервером (${API_BASE_URL})`, 0, "network");
  } finally {
    clearTimeout(timer);
  }
}
