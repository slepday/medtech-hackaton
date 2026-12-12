/**
 * Дизайн-токены.
 *
 * Бренд клиники: маджента #C6007F, логотип NewLife Diagnostic.
 * Визуальный язык — как у медицинского учреждения, а не у лендинга:
 * белый фон, тонкие линии, минимум скруглений и теней, крупная типографика.
 */

export const colors = {
  ink: "#1B1B1B",
  inkSoft: "#444444",
  muted: "#6F6F6F",
  faint: "#A3A3A3",

  bg: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceWarm: "#F7F7F7",
  line: "#DCDCDC",
  lineSoft: "#EAEAEA",

  primary: "#C6007F",
  primaryPressed: "#A8006C",
  primarySoft: "#FDF0F7",
  primaryLine: "#F0CFE2",

  sky: "#D1EDF6",
  skySoft: "#EAF7FB",
  green: "#E2F0D7",
  greenInk: "#3F7A2E",
  wheat: "#FFE3B7",
  wheatInk: "#8A5A00",
  peach: "#F8E1D1",
  peachInk: "#9A4A1F",

  success: "#3F7A2E",
  successSoft: "#EAF4E4",
  warning: "#8A5A00",
  warningSoft: "#FFF4DE",
  danger: "#B3261E",
  dangerSoft: "#FDECEA",
  info: "#1D4ED8",
  infoSoft: "#EAF0FE",

  white: "#FFFFFF",
  overlay: "rgba(27, 27, 27, 0.35)",
} as const;

export const font = {
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extrabold: "Manrope_800ExtraBold",
} as const;

export const size = {
  display: 28,
  h1: 24,
  h2: 20,
  h3: 17,
  body: 15,
  small: 13,
  caption: 11,
} as const;

export const radius = {
  sm: 2,
  md: 4,
  lg: 6,
  xl: 8,
  pill: 999,
} as const;

export const space = (n: number) => n * 4;

export const shadow = {
  card: {},
  sheet: {},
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
