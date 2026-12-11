import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, LucideIcon } from "lucide-react-native";
import { colors, font, radius, shadow, size, space, tones, Tone } from "../theme";

// ---------------------------------------------------------------- текст

type TextTone = "ink" | "soft" | "muted" | "primary" | "white" | "success" | "danger";

const toneColor: Record<TextTone, string> = {
  ink: colors.ink,
  soft: colors.inkSoft,
  muted: colors.muted,
  primary: colors.primary,
  white: colors.white,
  success: colors.success,
  danger: colors.danger,
};

export function T({
  children,
  variant = "body",
  tone = "ink",
  style,
  numberOfLines,
  onPress,
}: {
  children: React.ReactNode;
  variant?: "display" | "h1" | "h2" | "h3" | "body" | "small" | "caption" | "label";
  tone?: TextTone;
  style?: any;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  return (
    <Text
      onPress={onPress}
      numberOfLines={numberOfLines}
      style={[textStyles[variant], { color: toneColor[tone] }, style]}
    >
      {children}
    </Text>
  );
}

const textStyles = StyleSheet.create({
  display: { fontFamily: font.bold, fontSize: size.display, lineHeight: 36, letterSpacing: -0.8 },
  h1: { fontFamily: font.bold, fontSize: size.h1, lineHeight: 30, letterSpacing: -0.5 },
  h2: { fontFamily: font.bold, fontSize: size.h2, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontFamily: font.semibold, fontSize: size.h3, lineHeight: 23, letterSpacing: -0.2 },
  body: { fontFamily: font.medium, fontSize: size.body, lineHeight: 22 },
  small: { fontFamily: font.medium, fontSize: size.small, lineHeight: 19 },
  caption: { fontFamily: font.medium, fontSize: size.caption, lineHeight: 15, letterSpacing: 0.2 },
  label: { fontFamily: font.medium, fontSize: size.caption, lineHeight: 15, letterSpacing: 0.6, textTransform: "uppercase" },
});

// ---------------------------------------------------------------- каркас

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
  refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement;
}) {
  const content = <View style={[padded && { paddingHorizontal: space(5) }, style]}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: space(12) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const body = <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
      {body}
    </Pressable>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function Row({
  children,
  style,
  gap = 3,
  align = "center",
  justify = "flex-start",
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
}) {
  return (
    <View style={[{ flexDirection: "row", alignItems: align, justifyContent: justify, gap: space(gap) }, style]}>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- кнопки

export function Button({
  title,
  onPress,
  variant = "primary",
  icon: Icon,
  loading,
  disabled,
  style,
  compact,
}: {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const palette = {
    primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
    secondary: { bg: colors.surface, fg: colors.ink, border: colors.line },
    ghost: { bg: "transparent", fg: colors.primary, border: "transparent" },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
  }[variant];

  const disabledPalette = { fg: colors.faint };
  const fg = disabled ? disabledPalette.fg : palette.fg;

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: disabled ? colors.surfaceWarm : pressed && variant === "primary" ? colors.primaryPressed : palette.bg,
          borderColor: disabled ? colors.line : palette.border,
        },
        loading && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Row gap={2} justify="center">
          {Icon ? <Icon size={18} color={fg} strokeWidth={2} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </Row>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  tone = "neutral",
  size: iconSize = 20,
  label,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  tone?: "neutral" | "primary";
  size?: number;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        tone === "primary" && { backgroundColor: colors.primary, borderColor: colors.primary },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Icon size={iconSize} color={tone === "primary" ? colors.white : colors.ink} strokeWidth={1.9} />
    </Pressable>
  );
}

// ---------------------------------------------------------------- поля

export function Input({
  label,
  hint,
  error,
  right,
  ...props
}: TextInputProps & { label?: string; hint?: string; error?: string | null; right?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: space(4) }}>
      {label ? (
        <T variant="small" tone="soft" style={{ marginBottom: space(2) }}>
          {label}
        </T>
      ) : null}
      <View style={[styles.inputWrap, error ? { borderColor: colors.danger } : null]}>
        <TextInput
          placeholderTextColor={colors.faint}
          style={styles.input}
          autoCapitalize="none"
          {...props}
        />
        {right}
      </View>
      {error ? (
        <T variant="caption" tone="danger" style={{ marginTop: space(1.5) }}>
          {error}
        </T>
      ) : hint ? (
        <T variant="caption" tone="muted" style={{ marginTop: space(1.5) }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- метки

export function Badge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const c = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon: Icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: colors.ink, borderColor: colors.ink },
        pressed && { opacity: 0.8 },
      ]}
    >
      {Icon ? <Icon size={14} color={selected ? colors.white : colors.inkSoft} strokeWidth={1.9} /> : null}
      <Text style={[styles.chipText, selected && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && { color: colors.ink }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Avatar({ name, size: avatarSize = 44, tone = "pink" }: { name: string; size?: number; tone?: "pink" | "sky" | "green" | "wheat" }) {
  const bg = {
    pink: colors.primarySoft,
    sky: colors.skySoft,
    green: colors.green,
    wheat: colors.wheat,
  }[tone];
  const fg = {
    pink: colors.primary,
    sky: "#1C6B80",
    green: colors.greenInk,
    wheat: colors.wheatInk,
  }[tone];
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <View
      style={{
        width: avatarSize,
        height: avatarSize,
        borderRadius: avatarSize / 2,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: font.bold, fontSize: avatarSize * 0.34, color: fg }}>{initials}</Text>
    </View>
  );
}

// ---------------------------------------------------------------- состояния

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <View style={{ alignItems: "center", paddingVertical: space(12) }}>
      <View style={styles.emptyIcon}>
        <Icon size={26} color={colors.faint} strokeWidth={1.6} />
      </View>
      <T variant="h3" style={{ marginTop: space(4), textAlign: "center" }}>
        {title}
      </T>
      {description ? (
        <T variant="small" tone="muted" style={{ marginTop: space(2), textAlign: "center", maxWidth: 280 }}>
          {description}
        </T>
      ) : null}
    </View>
  );
}

export function LoadingView({ label }: { label?: string }) {
  return (
    <View style={{ paddingVertical: space(12), alignItems: "center" }}>
      <ActivityIndicator color={colors.primary} />
      {label ? (
        <T variant="small" tone="muted" style={{ marginTop: space(3) }}>
          {label}
        </T>
      ) : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ paddingVertical: space(8), alignItems: "center" }}>
      <T variant="h3" style={{ textAlign: "center" }}>
        {message}
      </T>
      {onRetry ? (
        <Button title="Повторить" variant="secondary" compact onPress={onRetry} style={{ marginTop: space(4) }} />
      ) : null}
    </View>
  );
}

export function Notice({ text, tone = "wheat" }: { text: string; tone?: Tone }) {
  return (
    <View style={[styles.notice, { backgroundColor: tones[tone].bg }]}>
      <View style={[styles.noticeDot, { backgroundColor: tones[tone].fg }]} />
      <T variant="caption" style={{ flex: 1, color: tones[tone].fg }}>
        {text}
      </T>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  value,
  onPress,
  icon: Icon,
  last,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  icon?: LucideIcon;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.listRow, !last && styles.listRowBorder, pressed && { opacity: 0.7 }]}
    >
      {Icon ? <Icon size={20} color={colors.inkSoft} strokeWidth={1.8} /> : null}
      <View style={{ flex: 1 }}>
        <T variant="body">{title}</T>
        {subtitle ? (
          <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {value ? <T variant="small" tone="muted">{value}</T> : null}
      {onPress ? <ChevronRight size={18} color={colors.faint} strokeWidth={1.8} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  cardPadded: { padding: space(4) },
  divider: { height: 1, backgroundColor: colors.lineSoft, marginVertical: space(3) },
  button: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space(5),
  },
  buttonCompact: { minHeight: 42, paddingHorizontal: space(4) },
  buttonText: { fontFamily: font.semibold, fontSize: 16, letterSpacing: -0.1 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space(4),
    minHeight: 54,
  },
  input: { flex: 1, fontFamily: font.medium, fontSize: 16, color: colors.ink, paddingVertical: space(2) },
  badge: { paddingHorizontal: space(2.5), paddingVertical: space(1), borderRadius: radius.pill, alignSelf: "flex-start" },
  badgeText: { fontFamily: font.semibold, fontSize: size.caption, letterSpacing: 0.2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    paddingHorizontal: space(4),
    paddingVertical: space(2.5),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  chipText: { fontFamily: font.semibold, fontSize: size.small, color: colors.inkSoft },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: space(1),
    gap: space(1),
  },
  segment: { flex: 1, paddingVertical: space(2.5), borderRadius: radius.sm, alignItems: "center" },
  segmentActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  segmentText: { fontFamily: font.semibold, fontSize: size.small, color: colors.muted },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  notice: { flexDirection: "row", gap: space(2.5), padding: space(3), borderRadius: radius.md, alignItems: "flex-start" },
  noticeDot: { width: 5, height: 5, borderRadius: 3, marginTop: 5 },
  listRow: { flexDirection: "row", alignItems: "center", gap: space(3), paddingVertical: space(3.5) },
  listRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
});
