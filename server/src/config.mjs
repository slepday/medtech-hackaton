import "dotenv/config";

export const config = {
  port: Number(process.env.PORT || 8787),
  host: process.env.HOST || "0.0.0.0",
  mydocBaseUrl: (process.env.MYDOC_BASE_URL || "https://api.my-doc.kz/api").replace(/\/+$/, ""),
  mydocToken: process.env.MYDOC_TOKEN || "",
  /**
   * Лимит MyDoc — 1 запрос в 2 секунды. Тестовый токен хакатона идёт с
   * повышенным лимитом, поэтому в .env можно поставить меньше. Для боевого
   * токена верните 2100.
   */
  mydocMinIntervalMs: Number(process.env.MYDOC_MIN_INTERVAL_MS || 2100),
  /**
   * Переопределение филиалов для демо, если токен отдаёт больше/меньше.
   * Формат: "2,19".
   */
  demoBranchIds: (process.env.DEMO_BRANCH_IDS || "").split(",").map(Number).filter(Boolean),
};

export const isDemoMode = () => !config.mydocToken;
