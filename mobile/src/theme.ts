/**
 * Дизайн-токены.
 *
 * Палитра и тон взяты с сайта клиники newlifediagn.kz (МЦ доктора Аладинской):
 * маджента #C6007F, тёплый фон #FAF8F2, пастельные акценты.
 * Шрифт сайта — Circe; в приложении используем близкий Manrope (кириллица).
 */

export const colors = {
  // основа
  ink: "#333333",
  inkSoft: "#4A4A4A",
  muted: "#8D8D8D",
  faint: "#B9B4AC",

  bg: "#FAF8F2",
  surface: "#FFFFFF",
  surfaceWarm: "#F6F3EC",
  line: "#ECE7DD",
  lineSoft: "#F3EFE7",

  // бренд
  primary: "#C6007F",
  primaryPressed: "#A8006C",
  primarySoft: "#FFF1F6",
  primaryLine: "#F6D3E5",

  // пастель с сайта
  sky: "#D1EDF6",
  skySoft: "#EAF7FB",
  green: "#E2F0D7",
  greenInk: "#3F7A2E",
  wheat: "#FFE3B7",
  wheatInk: "#8A5A00",
  peach: "#F8E1D1",
  peachInk: "#9A4A1F",

  // семантика
  success: "#3F7A2E",
  successSoft: "#EAF4E4",
  warning: "#8A5A00",
  warningSoft: "#FFF4DE",
  danger: "#B3261E",
  dangerSoft: "#FDECEA",
  info: "#1D4ED8",
  infoSoft: "#EAF0FE",

  white: "#FFFFFF",
  overlay: "rgba(51, 51, 51, 0.35)",
} as const;

export const font = {
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extrabold: "Manrope_800ExtraBold",
} as const;

export const size = {
  display: 30,
  h1: 24,
  h2: 20,
  h3: 17,
  body: 15,
  small: 13,
  caption: 11,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const space = (n: number) => n * 4;

export const shadow = {
  card: {
    shadowColor: "#4A3B2A",
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  sheet: {
    shadowColor: "#4A3B2A",
    shadowOpacity: 0.12,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
} as const;

export type Tone = "primary" | "success" | "warning" | "danger" | "neutral" | "sky" | "green" | "wheat" | "peach";

export const tones: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.inkSoft, bg: colors.surfaceWarm },
  sky: { fg: "#1C6B80", bg: colors.skySoft },
  green: { fg: colors.greenInk, bg: colors.green },
  wheat: { fg: colors.wheatInk, bg: colors.wheat },
  peach: { fg: colors.peachInk, bg: colors.peach },
};
