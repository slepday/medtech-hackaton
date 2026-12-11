import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || join(here, "..", "data");
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(join(dataDir, "app.db"));

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    fullname TEXT NOT NULL,
    iin TEXT,
    roles TEXT NOT NULL,
    patient_id INTEGER,
    master_ids TEXT NOT NULL DEFAULT '{}',
    branch_ids TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL,
    branch_id INTEGER NOT NULL,
    appointment_id INTEGER,
    type TEXT NOT NULL,
    template_id TEXT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    doctor TEXT,
    payload TEXT,
    file_name TEXT,
    file_size TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    phone TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS demo_appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id INTEGER NOT NULL,
    patient_id INTEGER NOT NULL,
    master_id INTEGER NOT NULL,
    master_name TEXT,
    service_ids TEXT NOT NULL,
    service_names TEXT,
    day TEXT NOT NULL,
    time_from TEXT NOT NULL,
    time_to TEXT NOT NULL,
    status INTEGER NOT NULL DEFAULT 1,
    comment TEXT,
    total_cost INTEGER NOT NULL DEFAULT 0
  );
`);

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function normalizePhone(input) {
  const digits = String(input || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("7")) return digits;
  if (digits.length === 10) return `7${digits}`;
  return digits.replace(/^8/, "7");
}

const seedUsers = [
  {
    phone: "77777888888",
    password: "n65E7759",
    fullname: "Петров Кирилл Иванович",
    iin: "888888895376",
    roles: "patient",
    patient_id: 169123,
    master_ids: {},
    branch_ids: [2, 19],
  },
  {
    phone: "79991234561",
    password: "demo1234",
    fullname: "Аладинский Вячеслав",
    iin: "",
    roles: "doctor",
    patient_id: null,
    master_ids: { 2: 435 },
    branch_ids: [2],
  },
  {
    phone: "79991234562",
    password: "demo1234",
    fullname: "Сулейменова Камилла",
    iin: "",
    roles: "doctor",
    patient_id: null,
    master_ids: { 2: 436 },
    branch_ids: [2],
  },
  {
    phone: "79991234563",
    password: "demo1234",
    fullname: "Ахметов Иванов Дональдович",
    iin: "",
    roles: "doctor",
    patient_id: null,
    master_ids: { 2: 437, 19: 437 },
    branch_ids: [2, 19],
  },
  {
    phone: "79991234564",
    password: "demo1234",
    fullname: "Матвеев Денис Константинович",
    iin: "",
    roles: "doctor",
    patient_id: null,
    master_ids: { 2: 438 },
    branch_ids: [2],
  },
  {
    phone: "79991234565",
    password: "demo1234",
    fullname: "Харитонов Сергей Миронович",
    iin: "",
    roles: "doctor",
    patient_id: null,
    master_ids: { 19: 439 },
    branch_ids: [19],
  },
  {
    phone: "77761889257",
    password: "demo1234",
    fullname: "Аладинский Вячеслав",
    iin: "910923350103",
    roles: "patient,doctor",
    patient_id: 104031,
    master_ids: { 2: 435 },
    branch_ids: [2],
  },
];

function seed() {
  if (db.prepare("SELECT COUNT(*) AS n FROM users").get().n === 0) {
    const insert = db.prepare(`
      INSERT INTO users (phone, password_hash, fullname, iin, roles, patient_id, master_ids, branch_ids)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of seedUsers) {
      insert.run(
        u.phone,
        hashPassword(u.password),
        u.fullname,
        u.iin,
        u.roles,
        u.patient_id,
        JSON.stringify(u.master_ids),
        JSON.stringify(u.branch_ids),
      );
    }
  }

  if (db.prepare("SELECT COUNT(*) AS n FROM records").get().n === 0) {
    const insert = db.prepare(`
      INSERT INTO records (patient_id, branch_id, appointment_id, type, template_id, title, date, doctor, payload, file_name, file_size)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insert.run(
      169123,
      2,
      null,
      "protocol",
      "tpl-uzi",
      "Протокол УЗИ органов брюшной полости",
      "2026-11-27",
      "Аладинский Вячеслав",
      JSON.stringify({
        area: "Органы брюшной полости",
        indications: "Плановое обследование",
        description:
          "Печень не увеличена, контуры ровные, эхогенность обычная. Желчный пузырь без конкрементов. Поджелудочная железа обычных размеров, структура однородная. Селезёнка не увеличена.",
        conclusion: "Патологии не выявлено.",
        recommendations: "Контрольное УЗИ через 12 месяцев.",
      }),
      null,
      null,
    );
    insert.run(
      169123,
      2,
      null,
      "lab",
      null,
      "Общий анализ крови",
      "2026-11-28",
      "Лаборатория МЦ",
      JSON.stringify({
        hemoglobin: "142 г/л",
        leukocytes: "5.8 ×10⁹/л",
        platelets: "236 ×10⁹/л",
        esr: "6 мм/ч",
      }),
      null,
      null,
    );
    insert.run(
      169123,
      2,
      null,
      "document",
      null,
      "Заключение УЗИ",
      "2026-11-27",
      "Аладинский Вячеслав",
      null,
      "uzi-zaklyuchenie.pdf",
      "248 КБ",
    );
  }
}

seed();

export function userByPhone(phone) {
  return db.prepare("SELECT * FROM users WHERE phone = ?").get(normalizePhone(phone));
}

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    phone: row.phone,
    fullname: row.fullname,
    iin: row.iin || null,
    roles: String(row.roles).split(",").filter(Boolean),
    patientId: row.patient_id,
    masterIds: JSON.parse(row.master_ids || "{}"),
    branchIds: JSON.parse(row.branch_ids || "[]"),
  };
}

export function createSession(user, role) {
  const token = randomBytes(24).toString("hex");
  const now = Date.now();
  db.prepare("INSERT INTO sessions (token, user_id, role, created_at, expires_at) VALUES (?, ?, ?, ?, ?)").run(
    token,
    user.id,
    role,
    now,
    now + 30 * 24 * 60 * 60 * 1000,
  );
  return token;
}

export function sessionUser(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT s.role AS session_role, u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, Date.now());
  if (!row) return null;
  return { ...publicUser(row), sessionRole: row.session_role };
}

export function dropSession(token) {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function updateSessionRole(token, role) {
  db.prepare("UPDATE sessions SET role = ? WHERE token = ?").run(role, token);
}

export function listRecords({ patientId, branchId, type }) {
  const where = ["patient_id = ?"];
  const params = [patientId];
  if (branchId) {
    where.push("branch_id = ?");
    params.push(branchId);
  }
  if (type) {
    where.push("type = ?");
    params.push(type);
  }
  return db
    .prepare(`SELECT * FROM records WHERE ${where.join(" AND ")} ORDER BY date DESC, id DESC`)
    .all(...params)
    .map(mapRecord);
}

export function getRecord(id) {
  const row = db.prepare("SELECT * FROM records WHERE id = ?").get(id);
  return row ? mapRecord(row) : null;
}

export function mapRecord(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    branchId: row.branch_id,
    appointmentId: row.appointment_id,
    type: row.type,
    templateId: row.template_id,
    title: row.title,
    date: row.date,
    doctor: row.doctor,
    payload: row.payload ? JSON.parse(row.payload) : null,
    file: row.file_name ? { name: row.file_name, size: row.file_size } : null,
  };
}

export function saveProtocol({ patientId, branchId, appointmentId, templateId, title, payload, doctor }) {
  const date = new Date().toISOString().slice(0, 10);
  const info = db
    .prepare(
      `INSERT INTO records (patient_id, branch_id, appointment_id, type, template_id, title, date, doctor, payload)
       VALUES (?, ?, ?, 'protocol', ?, ?, ?, ?, ?)`,
    )
    .run(patientId, branchId, appointmentId ?? null, templateId, title, date, doctor ?? null, JSON.stringify(payload || {}));
  return getRecord(Number(info.lastInsertRowid));
}

export function updateProtocol(id, { title, payload }) {
  db.prepare(
    "UPDATE records SET title = ?, payload = ? WHERE id = ? AND type = 'protocol'",
  ).run(title, JSON.stringify(payload || {}), id);
  return getRecord(id);
}

export function saveOtp(phone, code, ttlMs) {
  db.prepare(
    `INSERT INTO otp_codes (phone, code, expires_at, attempts) VALUES (?, ?, ?, 0)
     ON CONFLICT(phone) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at, attempts = 0`,
  ).run(phone, code, Date.now() + ttlMs);
}

export function checkOtp(phone, code) {
  const row = db.prepare("SELECT * FROM otp_codes WHERE phone = ?").get(phone);
  if (!row) return false;
  db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = ?").run(phone);
  if (row.expires_at < Date.now() || row.attempts >= 5) return false;
  return row.code === code;
}

export function clearOtp(phone) {
  db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(phone);
}

export function demoAppointments() {
  return db.prepare("SELECT * FROM demo_appointments ORDER BY day, time_from").all();
}

export function insertDemoAppointment(a) {
  const info = db
    .prepare(
      `INSERT INTO demo_appointments (branch_id, patient_id, master_id, master_name, service_ids, service_names, day, time_from, time_to, status, comment, total_cost)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    )
    .run(
      a.branchId,
      a.patientId,
      a.masterId,
      a.masterName || "",
      JSON.stringify(a.serviceIds),
      (a.serviceNames || []).join(", "),
      a.day,
      a.timeFrom,
      a.timeTo,
      a.comment || "",
      a.totalCost || 0,
    );
  return Number(info.lastInsertRowid);
}

export function findDemoAppointment({ branchId, patientId, masterId, day, timeFrom }) {
  return (
    db
      .prepare(
        `SELECT * FROM demo_appointments WHERE branch_id=? AND patient_id=? AND master_id=? AND day=? AND time_from=? AND status!=0 LIMIT 1`,
      )
      .get(branchId, patientId, masterId, day, timeFrom) || null
  );
}

export function setDemoAppointmentStatus(id, status) {
  db.prepare("UPDATE demo_appointments SET status = ? WHERE id = ?").run(status, id);
}

export function moveDemoAppointment(id, { day, timeFrom, timeTo, masterId, serviceIds }) {
  db.prepare(
    "UPDATE demo_appointments SET day = ?, time_from = ?, time_to = ?, master_id = ?, service_ids = ? WHERE id = ?",
  ).run(day, timeFrom, timeTo, masterId, JSON.stringify(serviceIds), id);
}
