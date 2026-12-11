import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Badge, Row, T } from "./ui";
import { colors, radius, space } from "../theme";
import { dayLabel, money } from "../lib/format";
import type { Appointment } from "../lib/types";

export function AppointmentCard({
  appointment,
  onPress,
  mode = "patient",
  clinicName,
}: {
  appointment: Appointment;
  onPress?: () => void;
  mode?: "patient" | "doctor";
  clinicName?: string;
}) {
  const title =
    mode === "doctor"
      ? appointment.patient_name || `Пациент #${appointment.patient_id}`
      : appointment.service_names.join(", ") || "Приём";
  const subtitle =
    mode === "doctor"
      ? appointment.service_names.join(", ")
      : [appointment.master_name, clinicName].filter(Boolean).join(" · ");

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.time}>
        <T variant="h3" tone="primary">{appointment.time_from}</T>
        <T variant="caption" tone="muted">{appointment.time_to}</T>
      </View>

      <View style={{ flex: 1 }}>
        <T variant="caption" tone="muted">{dayLabel(appointment.day)}</T>
        <T variant="h3" style={{ marginTop: 2 }} numberOfLines={2}>
          {title}
        </T>
        {subtitle ? (
          <T variant="small" tone="soft" style={{ marginTop: 2 }} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
        <Row gap={2} style={{ marginTop: space(2.5) }}>
          <Badge label={appointment.status_label} tone={appointment.tone} />
          {mode === "patient" && appointment.total_cost > 0 ? (
            <T variant="caption" tone="muted">{money(appointment.total_cost)}</T>
          ) : null}
        </Row>
      </View>

      {onPress ? <ChevronRight size={18} color={colors.faint} strokeWidth={1.8} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(4),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space(4),
  },
  time: {
    width: 64,
    paddingVertical: space(2),
    alignItems: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
});
