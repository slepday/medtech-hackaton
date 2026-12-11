import { isDemoMode, config } from "./config.mjs";
import { mydoc, ttl, getBranches, getStaff } from "./mydoc.mjs";
import { visitToSections } from "./php.mjs";
import * as demo from "./fixtures.mjs";
import * as store from "./db.mjs";

const STATUS = {
  1: { code: "pending", label: "Ожидает", tone: "warning" },
  2: { code: "visited", label: "Завершён", tone: "neutral" },
  3: { code: "no_show", label: "Не пришёл", tone: "danger" },
  4: { code: "confirmed", label: "Подтверждён", tone: "success" },
  5: { code: "prepaid", label: "Предоплата", tone: "success" },
  0: { code: "cancelled", label: "Отменён", tone: "danger" },
};

const TZ_OFFSET = 5 * 3600; // Asia/Almaty, UTC+5

function dayFromTs(ts) {
  return new Date((Number(ts) + TZ_OFFSET) * 1000).toISOString().slice(0, 10);
}

/** MyDoc отдаёт дату рождения как dd.mm.YYYY; приводим к ISO. */
function dobISO(value) {
  if (!value) return "";
  const match = String(value).match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : String(value);
}

function timeFromSeconds(value) {
  const total = Number(value || 0);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ---------------------------------------------------------------- клиники

export async function clinicsFor(user) {
  if (!isDemoMode()) {
    const branches = await getBranches();
    const allowed = config.demoBranchIds.length ? config.demoBranchIds : user?.branchIds || [];
    return branches
      .filter((b) => allowed.length === 0 || allowed.includes(b.id))
      .map((b) => {
        const known = demo.clinics.find((c) => c.id === b.id);
        return {
          id: b.id,
          name: b.short_name || b.name,
          short_name: b.name,
          address: known?.address || "",
          phone: known?.phone || "",
          demo: false,
        };
      });
  }
  return demo.clinics.filter((c) => !user?.branchIds?.length || user.branchIds.includes(c.id));
}

// ---------------------------------------------------------------- услуги

export async function servicesFor(branchId) {
  if (!isDemoMode()) {
    const data = await mydoc("/bookingservices", { query: { branch_id: branchId }, ttl: ttl.services });
    return {
      categories: data?.categories || [],
      services: (data?.services || []).map((s) => ({
        id: s.id,
        cat_id: s.cat_id,
        branch_id: s.branch_id,
        name: s.name,
        cost: Number(s.cost || s.minCost || 0),
        duration: Number(s.duration || 1800),
        isonline: s.isonline ?? 1,
      })),
    };
  }
  return {
    categories: demo.categories.filter((c) => c.branch_id === Number(branchId)),
    services: demo.services.filter((s) => s.branch_id === Number(branchId)),
  };
}

export async function staffFor(branchId, serviceIds = []) {
  if (!isDemoMode()) {
    const list = serviceIds.length
      ? await mydoc("/bookingstaff", {
          query: { branch_id: branchId, service_ids: serviceIds.join(",") },
          ttl: ttl.staff,
        })
      : await getStaff(branchId);
    return (list || []).map((s) => ({
      id: s.id,
      branch_id: Number(branchId),
      fullname: s.fullname,
      position: s.position || "Врач",
      photo: s.photo || null,
      rating: s.rating ?? null,
      reviews_count: s.reviews_count ?? 0,
      cost: s.cost != null ? Number(s.cost) : null,
    }));
  }
  return demo.staff
    .filter((s) => s.branch_id === Number(branchId))
    .filter((s) => !serviceIds.length || serviceIds.some((id) => s.serviceIds.includes(Number(id))))
    .map((s) => ({ ...s }));
}

export async function slotsFor({ branchId, staffId, serviceIds, date }) {
  if (!isDemoMode()) {
    const data = await mydoc("/bookingavailability", {
      query: {
        branch_id: branchId,
        staff_id: staffId,
        service_ids: serviceIds.join(","),
        datetime: date || undefined,
      },
      ttl: ttl.slots,
    });

    // API отдаёт свободные окна (from–to), а не готовые слоты.
    // Разбиваем окно на получасовые старты с учётом длительности услуги.
    const windows = data?.slots || [];
    let duration = 1800;
    try {
      const { services } = await servicesFor(branchId);
      duration = Math.max(
        ...serviceIds.map((id) => services.find((s) => s.id === Number(id))?.duration || 1800),
        1800,
      );
    } catch {
      /* оставляем 30 минут */
    }
    const step = 30 * 60;
    const slots = [];
    for (const window of windows) {
      for (let start = Number(window.from); start + duration <= Number(window.to); start += step) {
        slots.push({
          from: start,
          to: start + duration,
          from_time: timeFromSeconds(start),
          to_time: timeFromSeconds(start + duration),
        });
        if (slots.length >= 30) break;
      }
      if (slots.length >= 30) break;
    }

    return {
      date: data?.date || date || null,
      slots,
      available_dates: data?.available_dates || [],
    };
  }
  return demoSlots({ branchId, staffId, serviceIds, date });
}

// ---------------------------------------------------------------- записи

async function serviceNamesFor(branchId) {
  if (isDemoMode()) {
    return Object.fromEntries(demo.services.map((s) => [s.id, s.name]));
  }
  const { services } = await servicesFor(branchId);
  return Object.fromEntries(services.map((s) => [s.id, s.name]));
}

function mapJournalItem(item, { masterNames = {}, patientNames = {}, serviceNames = {} } = {}) {
  const status = STATUS[item.status] || STATUS[1];
  const details = (item.details || []).filter((d) => d.detail_status !== 0);
  return {
    id: item.id,
    branch_id: item.branch_id,
    patient_id: item.patient_id,
    patient_name: patientNames[item.patient_id] || null,
    master_id: item.master_id,
    master_name: masterNames[item.master_id] || null,
    service_ids: details.map((d) => d.service_id),
    service_names: details.map((d) => serviceNames[d.service_id] || `Услуга #${d.service_id}`),
    day: dayFromTs(item.day),
    time_from: timeFromSeconds(item.timefrom),
    time_to: timeFromSeconds(item.timeto),
    status: status.code,
    status_label: status.label,
    tone: status.tone,
    comment: item.comment || "",
    total_cost: details.reduce((sum, d) => sum + Number(d.cost || 0), 0),
  };
}

export async function appointmentsFor({ patientId, masterId, branchId, day }) {
  if (isDemoMode()) {
    return store
      .demoAppointments()
      .filter((a) => !patientId || a.patient_id === Number(patientId))
      .filter((a) => !masterId || a.master_id === Number(masterId))
      .filter((a) => !branchId || a.branch_id === Number(branchId))
      .filter((a) => !day || a.day === day)
      .map((a) => ({
        id: a.id,
        branch_id: a.branch_id,
        patient_id: a.patient_id,
        patient_name: a.patient_id === 169123 ? "Петров Кирилл Иванович" : null,
        master_id: a.master_id,
        master_name: a.master_name,
        service_ids: JSON.parse(a.service_ids),
        service_names: (a.service_names || "").split(", ").filter(Boolean),
        day: a.day,
        time_from: a.time_from,
        time_to: a.time_to,
        status: STATUS[a.status]?.code || "pending",
        status_label: STATUS[a.status]?.label || "Ожидает",
        tone: STATUS[a.status]?.tone || "warning",
        comment: a.comment || "",
        total_cost: a.total_cost,
      }));
  }

  const items = await mydoc("/journal", {
    query: {
      patient_id: patientId || undefined,
      master_id: masterId || undefined,
      branch_id: branchId || undefined,
      day: day || undefined,
      rec_status: 1,
      limit: 100,
    },
    ttl: ttl.journal,
  });

  const effectiveBranch = branchId || items?.[0]?.branch_id;
  const [staff, serviceNames] = await Promise.all([
    effectiveBranch ? getStaff(effectiveBranch).catch(() => []) : [],
    effectiveBranch ? serviceNamesFor(effectiveBranch).catch(() => ({})) : {},
  ]);
  const masterNames = Object.fromEntries(staff.map((s) => [s.id, s.fullname]));

  let patientNames = {};
  if (masterId) {
    const ids = [...new Set((items || []).map((i) => i.patient_id))].slice(0, 10);
    const cards = await Promise.all(
      ids.map((id) =>
        mydoc("/patients", { query: { id, limit: 1 }, ttl: ttl.patients }).catch(() => null),
      ),
    );
    for (const card of cards) {
      const p = card?.[0];
      if (p) patientNames[p.id] = p.fio;
    }
  }

  return (items || []).map((item) => mapJournalItem(item, { masterNames, patientNames, serviceNames }));
}

export async function createAppointment({ user, branchId, masterId, serviceIds, day, timeFrom }) {
  if (isDemoMode()) {
    const duration = Math.max(
      ...serviceIds.map((id) => demo.services.find((s) => s.id === Number(id))?.duration || 1800),
    );
    const [h, m] = timeFrom.split(":").map(Number);
    const endMin = h * 60 + m + duration / 60;
    const timeTo = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
    const names = serviceIds.map((id) => demo.services.find((s) => s.id === Number(id))?.name || "Услуга");
    const cost = serviceIds.reduce((sum, id) => sum + (demo.services.find((s) => s.id === Number(id))?.cost || 0), 0);
    const master = demo.staff.find((s) => s.id === Number(masterId));
    const existing = store.findDemoAppointment({
      branchId,
      patientId: user.patientId,
      masterId,
      day,
      timeFrom,
    });
    if (existing) return { id: existing.id, duplicate: true };
    const id = store.insertDemoAppointment({
      branchId,
      patientId: user.patientId,
      masterId,
      masterName: master?.fullname,
      serviceIds,
      serviceNames: names,
      day,
      timeFrom,
      timeTo,
      totalCost: cost,
    });
    return { id, day, time_from: timeFrom, time_to: timeTo, total_cost: cost, duplicate: false };
  }

  const payload = {
    branch_id: Number(branchId),
    master_id: Number(masterId),
    service_ids: serviceIds.join(","),
    day,
    time_from: timeFrom,
    country_id: await countryIdKz(),
    source: await defaultSourceId(),
  };
  if (user.patientId) payload.cl_id = user.patientId;

  const created = await mydoc("/appointments", { method: "POST", body: payload });
  return { ...created, duplicate: false };
}

export async function cancelAppointment({ id, branchId, reason }) {
  if (isDemoMode()) {
    store.setDemoAppointmentStatus(Number(id), 0);
    return { id, status: 0 };
  }
  const qs = new URLSearchParams();
  if (branchId) qs.set("branch_id", branchId);
  if (reason) qs.set("comment", reason);
  const suffix = qs.toString() ? `?${qs}` : "";
  return mydoc(`/appointments/${id}${suffix}`, { method: "DELETE" });
}

export async function rescheduleAppointment({ id, day, timeFrom, masterId, serviceIds }) {
  if (isDemoMode()) {
    const duration = Math.max(
      ...serviceIds.map((sid) => demo.services.find((s) => s.id === Number(sid))?.duration || 1800),
      1800,
    );
    const [h, m] = timeFrom.split(":").map(Number);
    const endMin = h * 60 + m + duration / 60;
    const timeTo = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
    store.moveDemoAppointment(Number(id), { day, timeFrom, timeTo, masterId, serviceIds });
    return { id, day, time_from: timeFrom, time_to: timeTo, master_id: masterId };
  }
  return mydoc(`/appointments/${id}`, {
    method: "PATCH",
    body: {
      day,
      time_from: timeFrom,
      master_id: Number(masterId),
      service_ids: serviceIds.join(","),
    },
  });
}

let cachedCountryId = null;
let cachedSourceId = null;

async function countryIdKz() {
  if (cachedCountryId) return cachedCountryId;
  const list = await mydoc("/countries", { query: { code: "KZ" }, ttl: 3600 });
  cachedCountryId = list?.[0]?.id ?? 1;
  return cachedCountryId;
}

async function defaultSourceId() {
  if (cachedSourceId) return cachedSourceId;
  const list = await mydoc("/patientsources", { query: { limit: 50 }, ttl: 3600 });
  cachedSourceId = list?.[0]?.id ?? 53;
  return cachedSourceId;
}

// ---------------------------------------------------------------- карточка

function parseVisit(v) {
  const details = Array.isArray(v.details) ? v.details : [];
  const groups = details
    .map((d) => ({
      group: d.group_name || "",
      fields: visitToSections(d, d.group_name || ""),
    }))
    .filter((g) => g.fields.length > 0);
  return {
    id: v.id,
    date: dayFromTs(v.create_date),
    status: v.status,
    branchId: v.branch_id,
    title: details[0]?.group_name || groups[0]?.group || "Осмотр",
    groups,
  };
}

export async function patientVisits({ patientId, branchId }) {
  if (isDemoMode()) {
    return [
      {
        id: 1,
        date: demo.today(),
        status: 1,
        branchId: 2,
        title: "Ультразвуковое исследование почек",
        groups: [
          {
            group: "Правая почка",
            fields: [
              { label: "Расположена", value: "в типичном месте" },
              { label: "Размеры", value: "1,1 × 0,5" },
            ],
          },
          { group: "Заключение", fields: [{ label: "УЗ признаки", value: "Патологии не выявлено" }] },
        ],
      },
    ];
  }

  const list = await mydoc("/patientseeing", {
    query: { patient_id: patientId, status: 1, limit: 50 },
    ttl: ttl.seeing,
  });
  return (list || [])
    .filter((v) => !branchId || v.branch_id === Number(branchId))
    .map(parseVisit);
}

export async function patientCard({ patientId, branchId }) {
  const records = store.listRecords({ patientId: Number(patientId), branchId: Number(branchId) });
  const appointments = await appointmentsFor({ patientId: Number(patientId), branchId });

  if (isDemoMode()) {
    return {
      patient: {
        id: 169123,
        fio: "Петров Кирилл Иванович",
        iin: "888888895376",
        phone: "77777888888",
        dob: "01.01.2000",
        sex: 0,
        address: "г. Петропавловск",
        branch_id: 2,
      },
      visits: await patientVisits({ patientId, branchId }),
      appointments,
      records,
    };
  }

  const list = await mydoc("/patients", { query: { id: patientId, branch_id: branchId, limit: 1 }, ttl: ttl.patients });
  const patient = list?.[0];
  const visits = await patientVisits({ patientId, branchId }).catch(() => []);
  return {
    patient: patient
      ? {
          id: patient.id,
          fio: patient.fio,
          iin: patient.iin,
          phone: patient.phone,
          dob: dobISO(patient.dob),
          sex: patient.sex,
          address: patient.address,
          branch_id: patient.branch_id,
        }
      : null,
    visits,
    appointments,
    records,
  };
}

// ---------------------------------------------------------------- врач

export async function doctorPatients({ branchId, query }) {
  if (isDemoMode()) {
    return [
      { id: 169123, fio: "Петров Кирилл Иванович", phone: "77777888888", iin: "888888895376", dob: "2000-01-01" },
      { id: 104031, fio: "Аладинский Вячеслав", phone: "77761889257", iin: "910923350103", dob: "1991-09-23" },
    ];
  }
  const q = String(query || "").trim();
  const digits = q.replace(/\D/g, "");
  const params = { branch_id: branchId, limit: 30 };
  if (digits.length === 12) params.iin = digits;
  else if (digits.length >= 10) params.phone = digits;
  else if (q) params.fio = q;

  const list = await mydoc("/patients", { query: params, ttl: ttl.patients });
  return (list || []).map((p) => ({ id: p.id, fio: p.fio, phone: p.phone, iin: p.iin, dob: dobISO(p.dob) }));
}

export async function reviewsFor(branchId) {
  if (isDemoMode()) {
    return [
      {
        id: 1,
        client_name: "Айгуль С.",
        stars: 5,
        date: "2026-12-10",
        review: "Внимательный врач, всё объяснил, записали быстро.",
      },
      {
        id: 2,
        client_name: "Дмитрий К.",
        stars: 5,
        date: "2026-12-08",
        review: "УЗИ сделали вовремя, чисто и спокойно.",
      },
    ];
  }
  const list = await mydoc("/reviews", {
    query: { branch_id: branchId, status: 1, limit: 30 },
    ttl: ttl.seeing,
  });
  return (list || []).map((r) => ({
    id: r.id,
    client_name: r.client_name || "Пациент",
    stars: r.stars,
    date: dayFromTs(r.day_added),
    review: r.review || "",
  }));
}

export async function bonusesFor({ branchId }) {  const data = demo.bonuses[Number(branchId)] || { balance: 0, history: [] };
  return { ...data, branch_id: Number(branchId) };
}

export async function paymentsFor({ patientId, branchId }) {
  if (isDemoMode()) {
    return (await appointmentsFor({ patientId, branchId })).map((a) => ({
      id: a.id,
      date: a.day,
      title: a.service_names.join(", "),
      amount: a.total_cost,
      status: a.status === "confirmed" || a.status === "visited" || a.status === "prepaid" ? "paid" : "pending",
      branch_id: a.branch_id,
    }));
  }
  const list = await mydoc("/journalpayments", {
    query: { client_id: patientId, branch_id: branchId, limit: 50 },
    ttl: ttl.journal,
  });
  return (list || []).map((p) => ({
    id: p.id,
    date: dayFromTs(p.date),
    title: p.comment || `Платёж #${p.id}`,
    amount: Number(p.money || 0),
    status: p.status === 1 ? "paid" : "cancelled",
    branch_id: p.branch_id,
  }));
}

export function templatesFor({ branchId }) {
  return demo.templates;
}

export function templateById(id) {
  return demo.templates.find((t) => t.id === id) || null;
}

// ---------------------------------------------------------------- слоты демо

function demoSlots({ branchId, staffId, serviceIds, date }) {
  const doctor = demo.staff.find((s) => s.id === Number(staffId) && s.branch_id === Number(branchId));
  const selected = (serviceIds || []).map(Number);
  const duration = Math.max(
    ...selected.map((id) => demo.services.find((s) => s.id === id)?.duration || 1800),
    1800,
  );
  const day = date || demo.today();
  const booked = store.demoAppointments().filter((a) => a.master_id === Number(staffId) && a.day === day && a.status !== 0);
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const slots = [];
  if (doctor) {
    for (let m = 9 * 60; m + duration / 60 <= 17 * 60; m += 30) {
      const end = m + duration / 60;
      const busy = booked.some((a) => m < toMin(a.time_to) && end > toMin(a.time_from));
      if (!busy) {
        slots.push({
          from_time: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
          to_time: `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`,
        });
      }
    }
  }
  return {
    date: day,
    slots,
    available_dates: Array.from({ length: 14 }, (_, i) => demo.addDays(i)),
  };
}
