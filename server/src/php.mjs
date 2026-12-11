/**
 * Мини-парсер PHP-сериализации.
 * API MyDoc отдаёт поле `details.data` строкой вида a:1:{i:0;a:6:{i:0;s:5:"Жалобы";...}}.
 * Нужен только для чтения, поэтому поддерживаем массивы, строки, числа и null.
 */

export function phpUnserialize(input) {
  if (typeof input !== "string" || !input) return null;
  const buf = Buffer.from(input, "utf8");
  let pos = 0;

  function readUntil(char) {
    const start = pos;
    while (pos < buf.length && buf[pos] !== char.charCodeAt(0)) pos++;
    const value = buf.slice(start, pos).toString("utf8");
    pos++;
    return value;
  }

  function parse() {
    if (pos >= buf.length) return null;
    const type = String.fromCharCode(buf[pos]);
    pos++;

    switch (type) {
      case "N":
        if (buf[pos] === 59) pos++; // ;
        return null;
      case "b": {
        pos++; // :
        const v = String.fromCharCode(buf[pos]);
        pos += 2; // value + ;
        return v === "1";
      }
      case "i": {
        pos++; // :
        const raw = readUntil(";");
        return Number(raw);
      }
      case "d": {
        pos++; // :
        const raw = readUntil(";");
        return Number(raw);
      }
      case "s": {
        pos++; // :
        const len = Number(readUntil(":"));
        pos++; // opening quote
        const value = buf.slice(pos, pos + len).toString("utf8");
        pos += len + 2; // closing quote + ;
        return value;
      }
      case "a": {
        pos++; // :
        const count = Number(readUntil(":"));
        pos++; // {
        const result = {};
        for (let i = 0; i < count; i += 1) {
          const key = parse();
          result[key] = parse();
        }
        pos++; // }
        return result;
      }
      default:
        return null;
    }
  }

  try {
    return parse();
  } catch {
    return null;
  }
}

/** Превращает HTML из значения поля в читаемый текст. */
export function htmlToText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

/**
 * Осмотр → секции протокола.
 *
 * Поле `details.data` приходит PHP-сериализованной строкой, но длины строк в ней
 * не соответствуют байтам (данные уже проходили перекодировку), поэтому строгий
 * парсер ненадёжен. Извлекаем строковые литералы и собираем поля по 6 значений:
 * [label, type, value, timestamp, flags, finalValue].
 */
export function visitToSections(detail, groupName = "") {
  const raw = detail?.data;
  if (typeof raw !== "string" || !raw) return [];

  const strings = [...raw.matchAll(/s:\d+:"((?:[^"\\]|\\.)*)"/g)].map((m) =>
    m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"),
  );
  if (strings.length < 6) return [];

  const fields = [];
  for (let i = 0; i + 5 < strings.length; i += 6) {
    const rawLabel = htmlToText(strings[i]);
    const finalValue = htmlToText(strings[i + 5]);
    const value = finalValue || htmlToText(strings[i + 2]);
    if (!value) continue;
    // в части шаблонов подпись поля пустая — тогда используем название раздела
    fields.push({ label: rawLabel || groupName, value });
  }
  return fields;
}
