#!/usr/bin/env node
/**
 * Дымовой тест BFF и интеграции с MyDoc.
 * Запуск: npm run smoke  (при запущенном server)
 */

const BASE = process.env.SMOKE_BASE || "http://localhost:8787";
const PATIENT = { phone: "77777888888", password: "n65E7759" };
const DOCTOR = { phone: "79991234561", password: "demo1234" };

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function call(path, { token, method = "GET", body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { status: res.status, json };
}

async function main() {
  console.log(`MyDoc smoke: ${BASE}\n`);

  const health = await call("/health");
  check("BFF отвечает", health.status === 200 && health.json?.ok, JSON.stringify(health.json));
  console.log(`    режим: ${health.json?.demoMode ? "demo" : "live"}`);

  const login = await call("/api/auth/login", {
    method: "POST",
    body: { ...PATIENT, role: "patient" },
  });
  check("вход пациента", login.status === 200 && login.json?.token, login.json?.error?.message);
  const patientToken = login.json?.token;

  const clinics = await call("/api/clinics", { token: patientToken });
  const clinicList = clinics.json?.clinics || [];
  check("клиники получены", clinics.status === 200 && clinicList.length > 0);
  check("клиник не меньше двух", clinicList.length >= 2, `найдено ${clinicList.length}`);

  const branchId = clinicList[0]?.id;
  const services = await call(`/api/clinics/${branchId}/services`, { token: patientToken });
  const serviceList = services.json?.services || [];
  check("услуги онлайн-записи", services.status === 200 && serviceList.length > 0);
  check("есть категории услуг", (services.json?.categories || []).length > 0);

  const serviceId = serviceList[0]?.id;
  const staff = await call(`/api/clinics/${branchId}/staff?serviceIds=${serviceId}`, {
    token: patientToken,
  });
  const staffList = staff.json?.staff || [];
  check("врачи для услуги", staff.status === 200 && staffList.length > 0);

  if (staffList[0]) {
    const slots = await call(
      `/api/clinics/${branchId}/slots?serviceIds=${serviceId}&staffId=${staffList[0].id}`,
      { token: patientToken },
    );
    check("слоты получены", slots.status === 200 && Array.isArray(slots.json?.slots));
    check("есть доступные дни", (slots.json?.available_dates || []).length > 0);
  }

  const appointments = await call("/api/patient/appointments", { token: patientToken });
  check("записи пациента", appointments.status === 200 && Array.isArray(appointments.json?.appointments));

  const visits = await call("/api/patient/visits", { token: patientToken });
  const visitList = visits.json?.visits || [];
  check("протоколы из карточки", visits.status === 200 && visitList.length > 0);
  check(
    "протоколы разобраны на разделы",
    visitList.some((v) => (v.groups || []).length > 0),
    `${visitList.length} осмотров`,
  );

  const records = await call("/api/patient/records", { token: patientToken });
  check("локальные документы", records.status === 200 && Array.isArray(records.json?.records));

  const doctorLogin = await call("/api/auth/login", {
    method: "POST",
    body: { ...DOCTOR, role: "doctor" },
  });
  check("вход врача", doctorLogin.status === 200 && doctorLogin.json?.token);
  const doctorToken = doctorLogin.json?.token;

  const today = new Date().toISOString().slice(0, 10);
  const schedule = await call(`/api/doctor/schedule?branchId=${branchId}&date=${today}`, {
    token: doctorToken,
  });
  check("расписание врача", schedule.status === 200 && Array.isArray(schedule.json?.appointments));

  const templates = await call("/api/doctor/templates", { token: doctorToken });
  check("шаблоны протоколов", (templates.json?.templates || []).length >= 3);

  const denied = await call("/api/patient/appointments", { token: doctorToken });
  check("врач не получает записи пациента", denied.status === 403);

  console.log(`\nИтог: ${passed} ✓, ${failed} ✗`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error("Сбой smoke-теста:", error.message);
  process.exit(1);
});
