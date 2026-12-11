const MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const WEEKDAYS_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

export function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysISO(iso: string, days: number) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDate(iso: string, variant: "long" | "short" = "long") {
  if (!iso) return "";
  const d = parseDate(iso);
  return variant === "short" ? `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}` : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function weekday(iso: string, full = false) {
  const d = parseDate(iso);
  return full ? WEEKDAYS_FULL[d.getDay()] : WEEKDAYS[d.getDay()];
}

export function dayLabel(iso: string) {
  const today = todayISO();
  if (iso === today) return "Сегодня";
  if (iso === addDaysISO(today, 1)) return "Завтра";
  if (iso === addDaysISO(today, -1)) return "Вчера";
  return `${formatDate(iso)}, ${weekday(iso)}`;
}

export function money(value: number) {
  return `${Math.round(value).toLocaleString("ru-RU").replace(/\u00a0/g, " ")} ₸`;
}

export function durationLabel(seconds: number) {
  const min = Math.round(seconds / 60);
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

export function dateStrip(days = 14, fromISO = todayISO()) {
  return Array.from({ length: days }, (_, i) => {
    const iso = addDaysISO(fromISO, i);
    const d = parseDate(iso);
    return {
      iso,
      day: d.getDate(),
      weekday: i === 0 ? "сегодня" : WEEKDAYS[d.getDay()],
      month: MONTHS_SHORT[d.getMonth()],
    };
  });
}

export function formatPhone(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^8/, "7").slice(0, 11);
  if (!digits) return "";
  const rest = digits.startsWith("7") ? digits.slice(1) : digits;
  const parts = [rest.slice(0, 3), rest.slice(3, 6), rest.slice(6, 8), rest.slice(8, 10)].filter(Boolean);
  return `+7 ${parts.join(" ")}`.trim();
}
