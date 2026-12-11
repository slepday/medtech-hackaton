import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, CalendarCheck, FileCheck2, Stethoscope } from "lucide-react-native";
import { useClinics, useDoctorSchedule, useMyAppointments, useVisits } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { dayLabel, formatDate, todayISO } from "@/lib/format";
import { Card, EmptyState, LoadingView, Row, Screen, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

export default function NotificationsScreen() {
  const router = useRouter();
  const role = useSession((s) => s.role);
  const branchId = useSession((s) => s.activeBranchId);
  const isDoctor = role === "doctor";

  const appointmentsQuery = useMyAppointments();
  const visitsQuery = useVisits();
  const clinicsQuery = useClinics();
  const scheduleQuery = useDoctorSchedule(isDoctor ? branchId : null, todayISO());

  const clinics = clinicsQuery.data?.clinics || [];
  const visits = isDoctor ? [] : visitsQuery.data?.visits || [];
  const appointments = isDoctor ? [] : appointmentsQuery.data?.appointments || [];
  const schedule = isDoctor ? scheduleQuery.data?.appointments || [] : [];

  const items = useMemo(() => {
    if (isDoctor) {
      return schedule.map((a, index) => ({
        id: `d-${a.id}`,
        kind: "appointment" as const,
        title: `Приём в ${a.time_from}`,
        body: `${a.patient_name || "Пациент"} · ${a.service_names.join(", ")}`,
        order: index,
        date: a.day,
        icon: Stethoscope,
      }));
    }
    const today = todayISO();
    const nowHM = new Date().toTimeString().slice(0, 5);
    const reminders = appointments
      .filter((a) => a.status !== "cancelled" && a.status !== "no_show")
      .filter((a) => a.day > today || (a.day === today && a.time_to >= nowHM))
      .slice(0, 5)
      .map((a, index) => ({
        id: `a-${a.id}`,
        kind: "appointment" as const,
        title: a.day === today ? "Приём сегодня" : "Напоминание о приёме",
        body: `${clinics.find((c) => c.id === a.branch_id)?.name || "Клиника"} · ${a.service_names.join(", ")} · ${dayLabel(a.day)}, ${a.time_from}`,
        order: index,
        date: a.day,
        icon: CalendarCheck,
      }));
    const results = visits.slice(0, 3).map((v, index) => ({
      id: `v-${v.id}`,
      kind: "result" as const,
      title: "Протокол готов",
      body: `${v.title}. Открыть в разделе «Документы».`,
      order: 100 + index,
      date: v.date,
      icon: FileCheck2,
    }));
    return [...reminders, ...results];
  }, [appointments, visits, clinics, isDoctor, schedule]);

  const loading = isDoctor ? scheduleQuery.isLoading : appointmentsQuery.isLoading || visitsQuery.isLoading;

  return (
    <Screen>
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <T variant="h1">Уведомления</T>
        <Pressable onPress={() => router.back()}>
          <T variant="small" tone="primary">Закрыть</T>
        </Pressable>
      </Row>

      <View style={{ gap: space(3), marginTop: space(5) }}>
        {loading ? <LoadingView /> : null}

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id}>
              <Row gap={3} align="flex-start">
                <View style={styles.icon}>
                  <Icon size={18} color={colors.primary} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="h3" style={{ fontSize: 15 }}>{item.title}</T>
                  <T variant="small" tone="soft" style={{ marginTop: space(1), lineHeight: 20 }}>{item.body}</T>
                  <T variant="caption" tone="muted" style={{ marginTop: space(2) }}>{formatDate(item.date)}</T>
                </View>
              </Row>
            </Card>
          );
        })}

        {!loading && items.length === 0 ? (
          <Card>
            <EmptyState icon={Bell} title="Уведомлений нет" description="Здесь появятся напоминания о приёмах и готовые протоколы." />
          </Card>
        ) : null}
      </View>

      <T variant="caption" tone="muted" style={{ marginTop: space(5), textAlign: "center", lineHeight: 16 }}>
        Напоминания строятся по вашим записям и протоколам. WhatsApp-сообщения отправляет клиника,
        push в прототипе не подключён.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
