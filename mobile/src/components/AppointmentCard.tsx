import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Badge, Row, T } from "./ui";
import { colors, space } from "../theme";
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
  const minutes =
    Number(appointment.time_to.slice(0, 2)) * 60 +
    Number(appointment.time_to.slice(3, 5)) -
    (Number(appointment.time_from.slice(0, 2)) * 60 + Number(appointment.time_from.slice(3, 5)));
  const subtitle =
    mode === "doctor"
      ? `${appointment.service_names.join(", ")}${minutes > 0 ? ` · ${minutes} мин` : ""}`
      : [appointment.master_name, clinicName].filter(Boolean).join(" · ");

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={styles.time}>
        <T variant="h3" style={{ fontSize: 16 }}>{appointment.time_from}</T>
        <T variant="caption" tone="muted">{appointment.time_to}</T>
        <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{dayLabel(appointment.day)}</T>
      </View>

      <View style={{ flex: 1 }}>
        <T variant="body" numberOfLines={2} style={{ fontFamily: "Manrope_600SemiBold" }}>
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" tone="muted" style={{ marginTop: 2 }} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
        <Row gap={2} style={{ marginTop: space(2) }}>
          <Badge label={appointment.status_label} tone={appointment.tone} />
          {mode === "patient" && appointment.total_cost > 0 ? (
            <T variant="caption" tone="muted">{money(appointment.total_cost)}</T>
          ) : null}
        </Row>
      </View>

      {onPress ? <ChevronRight size={18} color={colors.faint} strokeWidth={1.6} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space(4),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  time: { width: 62 },
});
