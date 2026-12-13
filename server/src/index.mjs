import Fastify from "fastify";
import cors from "@fastify/cors";
import { createReadStream, existsSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { config, isDemoMode } from "./config.mjs";
import { MyDocError, clearCache } from "./mydoc.mjs";
import * as store from "./db.mjs";
import * as domain from "./domain.mjs";

const app = Fastify({ logger: { level: process.env.LOG_LEVEL || "info" } });
await app.register(cors, {
  origin: true,
  methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
});

class HttpError extends Error {
  constructor(status, message, code = "bad_request") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sessionFrom(request) {
  const token = String(request.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  const user = store.sessionUser(token);
  if (!user) throw new HttpError(401, "Сессия истекла, войдите снова", "unauthorized");
  return { user, token };
}

function requireRole(request, role) {
  const { user, token } = sessionFrom(request);
  if (user.sessionRole !== role) throw new HttpError(403, "Недостаточно прав", "forbidden");
  return { user, token };
}

app.setErrorHandler((error, request, reply) => {
  if (error instanceof MyDocError) {
    request.log.warn({ msg: error.message, details: error.details }, "mydoc error");
    return reply.status(error.status).send({ error: { message: error.message, code: "mydoc_error" } });
  }
  if (error instanceof HttpError) {
    return reply.status(error.status).send({ error: { message: error.message, code: error.code } });
  }
  if (error.statusCode && error.statusCode < 500) {
    return reply.status(error.statusCode).send({ error: { message: error.message, code: error.code || "bad_request" } });
  }
  request.log.error(error);
  return reply.status(500).send({ error: { message: "Внутренняя ошибка", code: "internal" } });
});

app.get("/health", async () => ({ ok: true, demoMode: isDemoMode(), time: new Date().toISOString() }));

app.get("/api/diagnostics", async () => {
  try {
    const branches = await domain.clinicsFor({ branchIds: [] });
    return { demoMode: isDemoMode(), branches };
  } catch (error) {
    return { demoMode: isDemoMode(), error: error.message };
  }
});

// ---------------------------------------------------------------- auth

app.post("/api/auth/login", async (request) => {
  const { phone, password, role } = request.body || {};
  if (!phone || !password) throw new HttpError(400, "Укажите телефон и пароль");
  const row = store.userByPhone(phone);
  if (!row || !store.verifyPassword(password, row.password_hash)) {
    throw new HttpError(401, "Неверный номер телефона или пароль", "invalid_credentials");
  }
  const user = store.publicUser(row);
  const requested = user.roles.includes(role) ? role : user.roles[0];
  const token = store.createSession(row, requested);
  return { token, user: { ...user, sessionRole: requested } };
});

const OTP_DEMO = process.env.OTP_DEMO !== "false";

app.post("/api/auth/otp/request", async (request) => {
  const { phone } = request.body || {};
  const normalized = store.normalizePhone(phone);
  if (!normalized) throw new HttpError(400, "Укажите телефон");
  const row = store.userByPhone(normalized);
  if (!row || !String(row.roles).includes("doctor")) throw new HttpError(404, "Врач с таким номером не найден");
  const code = OTP_DEMO ? "0000" : String(Math.floor(1000 + Math.random() * 9000));
  store.saveOtp(normalized, code, 5 * 60 * 1000);
  request.log.info({ phone: normalized, code }, "OTP issued");
  return {
    sent: true,
    channel: "whatsapp",
    demoCode: OTP_DEMO ? code : undefined,
    hint: OTP_DEMO ? "Демо-код: 0000" : "Код отправлен в WhatsApp",
  };
});

app.post("/api/auth/otp/verify", async (request) => {
  const { phone, code, role } = request.body || {};
  const normalized = store.normalizePhone(phone);
  if (!normalized || !code) throw new HttpError(400, "Укажите телефон и код");
  const accepted = store.checkOtp(normalized, String(code)) || (OTP_DEMO && String(code) === "0000");
  if (!accepted) throw new HttpError(401, "Неверный или просроченный код", "invalid_otp");
  store.clearOtp(normalized);
  const row = store.userByPhone(normalized);
  const user = store.publicUser(row);
  const requested = user.roles.includes(role) ? role : user.roles.includes("doctor") ? "doctor" : user.roles[0];
  const token = store.createSession(row, requested);
  return { token, user: { ...user, sessionRole: requested } };
});

app.post("/api/auth/logout", async (request) => {
  const { token } = sessionFrom(request);
  store.dropSession(token);
  return { ok: true };
});

app.post("/api/auth/switch-role", async (request) => {
  const { token, user } = sessionFrom(request);
  const { role } = request.body || {};
  if (!role || !user.roles.includes(role)) throw new HttpError(403, "Нет доступа к этой роли");
  store.updateSessionRole(token, role);
  return { user: { ...user, sessionRole: role } };
});

app.get("/api/me", async (request) => ({ user: sessionFrom(request).user }));

app.get("/api/demo-accounts", async () => ({
  accounts: [
    { role: "patient", phone: "+7 777 788 8888", password: "n65E7759", name: "Петров Кирилл" },
    { role: "doctor", phone: "+7 999 123 45 61", password: "demo1234", name: "Аладинский Вячеслав" },
    { role: "doctor", phone: "+7 999 123 45 63", password: "demo1234", name: "Ахметов Иванов (два филиала)" },
    { role: "doctor", phone: "+7 999 123 45 65", password: "demo1234", name: "Харитонов Сергей (MD-2)" },
  ],
}));

// ---------------------------------------------------------------- клиники

app.get("/api/clinics", async (request) => {
  const { user } = sessionFrom(request);
  return { clinics: await domain.clinicsFor(user) };
});

app.get("/api/clinics/:branchId/services", async (request) => {
  sessionFrom(request);
  return domain.servicesFor(Number(request.params.branchId));
});

app.get("/api/clinics/:branchId/staff", async (request) => {
  sessionFrom(request);
  const serviceIds = String(request.query.serviceIds || "")
    .split(",")
    .map(Number)
    .filter(Boolean);
  return { staff: await domain.staffFor(Number(request.params.branchId), serviceIds) };
});

app.get("/api/clinics/:branchId/reviews", async (request) => {
  sessionFrom(request);
  return { reviews: await domain.reviewsFor(Number(request.params.branchId)) };
});

app.get("/api/clinics/:branchId/slots", async (request) => {  sessionFrom(request);
  const serviceIds = String(request.query.serviceIds || "")
    .split(",")
    .map(Number)
    .filter(Boolean);
  if (!request.query.staffId) throw new HttpError(400, "Не выбран врач");
  if (!serviceIds.length) throw new HttpError(400, "Не выбрана услуга");
  return domain.slotsFor({
    branchId: Number(request.params.branchId),
    staffId: Number(request.query.staffId),
    serviceIds,
    date: request.query.date,
  });
});

// ---------------------------------------------------------------- пациент

app.get("/api/patient/appointments", async (request) => {
  const { user } = requireRole(request, "patient");
  return {
    appointments: await domain.appointmentsFor({
      patientId: user.patientId,
      branchId: request.query.branchId ? Number(request.query.branchId) : undefined,
    }),
  };
});

const recentBookings = new Map();

app.post("/api/patient/appointments", async (request) => {
  const { user } = requireRole(request, "patient");
  const { branchId, masterId, serviceIds, day, timeFrom } = request.body || {};
  if (!branchId || !masterId || !serviceIds?.length || !day || !timeFrom) {
    throw new HttpError(400, "Не хватает параметров записи");
  }
  const key = [user.id, branchId, masterId, day, timeFrom].join("|");
  const createdAt = recentBookings.get(key);
  if (createdAt && Date.now() - createdAt < 60_000) {
    throw new HttpError(409, "Такая запись уже создаётся, подождите", "duplicate");
  }
  recentBookings.set(key, Date.now());
  try {
    return {
      appointment: await domain.createAppointment({
        user,
        branchId: Number(branchId),
        masterId: Number(masterId),
        serviceIds: serviceIds.map(Number),
        day,
        timeFrom,
      }),
    };
  } catch (error) {
    recentBookings.delete(key);
    throw error;
  }
});

app.delete("/api/patient/appointments/:id", async (request) => {
  requireRole(request, "patient");
  return {
    appointment: await domain.cancelAppointment({
      id: Number(request.params.id),
      branchId: request.query.branchId ? Number(request.query.branchId) : undefined,
      reason: request.query.reason,
    }),
  };
});

app.patch("/api/patient/appointments/:id", async (request) => {
  requireRole(request, "patient");
  const { day, timeFrom, masterId, serviceIds } = request.body || {};
  if (!day || !timeFrom || !masterId || !serviceIds?.length) {
    throw new HttpError(400, "Не хватает параметров переноса");
  }
  return {
    appointment: await domain.rescheduleAppointment({
      id: Number(request.params.id),
      day,
      timeFrom,
      masterId: Number(masterId),
      serviceIds: serviceIds.map(Number),
    }),
  };
});

app.get("/api/patient/records", async (request) => {
  const { user } = requireRole(request, "patient");
  return {
    records: store.listRecords({
      patientId: user.patientId,
      branchId: request.query.branchId ? Number(request.query.branchId) : undefined,
      type: request.query.type,
    }),
  };
});

app.get("/api/patient/records/:id", async (request) => {
  requireRole(request, "patient");
  const record = store.getRecord(Number(request.params.id));
  if (!record) throw new HttpError(404, "Документ не найден");
  return { record };
});

app.get("/api/patient/visits", async (request) => {
  const { user } = requireRole(request, "patient");
  return {
    visits: await domain.patientVisits({
      patientId: user.patientId,
      branchId: request.query.branchId ? Number(request.query.branchId) : undefined,
    }),
  };
});

app.get("/api/patient/visits/:id", async (request) => {
  const { user } = requireRole(request, "patient");
  const visits = await domain.patientVisits({ patientId: user.patientId });
  const visit = visits.find((v) => v.id === Number(request.params.id));
  if (!visit) throw new HttpError(404, "Осмотр не найден");
  return { visit };
});

app.get("/api/patient/bonuses", async (request) => {
  const { user } = requireRole(request, "patient");
  return domain.bonusesFor({
    branchId: request.query.branchId ? Number(request.query.branchId) : user.branchIds[0],
  });
});

app.get("/api/patient/payments", async (request) => {
  const { user } = requireRole(request, "patient");
  return {
    payments: await domain.paymentsFor({
      patientId: user.patientId,
      branchId: request.query.branchId ? Number(request.query.branchId) : undefined,
    }),
  };
});

// ---------------------------------------------------------------- врач

app.get("/api/doctor/schedule", async (request) => {
  const { user } = requireRole(request, "doctor");
  const branchId = Number(request.query.branchId || user.branchIds[0]);
  const day = request.query.date || new Date().toISOString().slice(0, 10);
  const masterId = user.masterIds?.[branchId];
  if (!masterId) throw new HttpError(400, "Нет доступа к этой клинике");
  return { appointments: await domain.appointmentsFor({ masterId, branchId, day }) };
});

app.get("/api/doctor/patients", async (request) => {
  const { user } = requireRole(request, "doctor");
  return {
    patients: await domain.doctorPatients({
      branchId: request.query.branchId ? Number(request.query.branchId) : user.branchIds[0],
      query: request.query.q,
    }),
  };
});

app.get("/api/doctor/patients/:id", async (request) => {
  const { user } = requireRole(request, "doctor");
  return domain.patientCard({
    patientId: Number(request.params.id),
    branchId: request.query.branchId ? Number(request.query.branchId) : user.branchIds[0],
  });
});

app.get("/api/doctor/templates", async (request) => {
  requireRole(request, "doctor");
  return { templates: domain.templatesFor({ branchId: request.query.branchId }) };
});

app.get("/api/doctor/templates/:id", async (request) => {
  requireRole(request, "doctor");
  const template = domain.templateById(request.params.id);
  if (!template) throw new HttpError(404, "Шаблон не найден");
  return { template };
});

app.get("/api/doctor/records/:id", async (request) => {
  requireRole(request, "doctor");
  const record = store.getRecord(Number(request.params.id));
  if (!record) throw new HttpError(404, "Документ не найден");
  return { record };
});

app.put("/api/doctor/protocols/:id", async (request) => {
  const { user } = requireRole(request, "doctor");
  const { title, payload, templateId } = request.body || {};
  const existing = store.getRecord(Number(request.params.id));
  if (!existing) throw new HttpError(404, "Протокол не найден");
  const template = domain.templateById(templateId || existing.templateId);
  const missing = (template?.sections || [])
    .filter((s) => s.required && !String(payload?.[s.key] || "").trim())
    .map((s) => s.label);
  if (missing.length) throw new HttpError(422, `Заполните обязательные поля: ${missing.join(", ")}`);
  const record = store.updateProtocol(Number(request.params.id), {
    title: title || existing.title,
    payload,
  });
  return { record, author: user.fullname, note: "Изменения сохранены в BFF." };
});

app.post("/api/doctor/protocols", async (request) => {
  const { user } = requireRole(request, "doctor");
  const { patientId, branchId, appointmentId, templateId, title, payload } = request.body || {};
  if (!patientId || !branchId || !templateId || !title) throw new HttpError(400, "Не хватает данных протокола");
  const template = domain.templateById(templateId);
  const missing = (template?.sections || [])
    .filter((s) => s.required && !String(payload?.[s.key] || "").trim())
    .map((s) => s.label);
  if (missing.length) throw new HttpError(422, `Заполните обязательные поля: ${missing.join(", ")}`);

  const record = store.saveProtocol({
    patientId: Number(patientId),
    branchId: Number(branchId),
    appointmentId: appointmentId ? Number(appointmentId) : null,
    templateId,
    title,
    payload,
    doctor: user.fullname,
  });
  return {
    record,
    note: "Протокол сохранён. В API MyDoc нет метода записи протокола — организатор подтвердил локальную реализацию.",
  };
});

app.post("/api/admin/clear-cache", async () => {
  clearCache();
  return { ok: true };
});

// --- веб-сборка того же приложения: удобно открыть с любого устройства без установки ---
const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "web");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

app.get("/*", async (request, reply) => {
  const pathname = decodeURIComponent(String(request.raw.url || "/").split("?")[0]);
  const indexFile = join(WEB_ROOT, "index.html");

  if (pathname.startsWith("/api/") || pathname === "/health") {
    return reply.status(404).send({ error: { message: "Не найдено", code: "not_found" } });
  }
  if (!existsSync(indexFile)) {
    return reply.status(404).send({ error: { message: "Веб-сборка не найдена", code: "no_web_build" } });
  }

  const relative = normalize(pathname).replace(/^[\\/]+/, "");
  let file = join(WEB_ROOT, relative);
  if (!file.startsWith(WEB_ROOT) || relative === "" || !existsSync(file) || statSync(file).isDirectory()) {
    file = indexFile;
  }

  reply.header("content-type", MIME[extname(file).toLowerCase()] || "application/octet-stream");
  reply.header(
    "cache-control",
    file === indexFile ? "no-store" : "public, max-age=604800, immutable",
  );
  return reply.send(createReadStream(file));
});

app.listen({ port: config.port, host: config.host }).then(() => {
  app.log.info(`MyDoc BFF: http://localhost:${config.port} (${isDemoMode() ? "DEMO" : "LIVE"})`);

  // прогрев кэша: первый экран открывается без ожидания очереди MyDoc
  if (!isDemoMode()) {
    setTimeout(async () => {
      try {
        const branches = await domain.clinicsFor({ branchIds: [] });
        for (const branch of branches) {
          await domain.servicesFor(branch.id);
          await domain.staffFor(branch.id, []);
        }
        app.log.info("MyDoc cache warmed");
      } catch (error) {
        app.log.warn({ msg: error.message }, "warmup skipped");
      }
    }, 800);
  }
});
