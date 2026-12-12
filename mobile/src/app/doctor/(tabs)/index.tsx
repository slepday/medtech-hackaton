import { useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Coffee, Menu } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics, useDoctorSchedule } from "@/lib/hooks";
import { dateStrip, dayLabel, money, todayISO } from "@/lib/format";
import { AppointmentCard } from "@/components/AppointmentCard";
import { Badge, Button, Card, Chip, EmptyState, ErrorView, IconButton, LoadingView, Notice, Row, Screen, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

export default function DoctorSchedule() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");

  const clinicsQuery = useClinics();
  const query = useDoctorSchedule(activeBranchId, date);
  const clinics = clinicsQuery.data?.clinics || [];
  const appointments = [...(query.data?.appointments || [])].sort((a, b) => a.time_from.localeCompare(b.time_from));
  const days = dateStrip(14);
  const total = appointments.reduce((sum, a) => sum + (a.total_cost || 0), 0);
  const pending = appointments.filter((a) => ["pending", "confirmed", "prepaid"].includes(a.status));
  const done = appointments.filter((a) => ["visited", "no_show"].includes(a.status));
  const visible = filter === "pending" ? pending : filter === "done" ? done : appointments;
  const nowHM = new Date().toTimeString().slice(0, 5);
  const next = pending
    .filter((a) => a.day > todayISO() || (a.day === todayISO() && a.time_to >= nowHM))
    .sort((a, b) => a.time_from.localeCompare(b.time_from))[0];

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />
      }
    >
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <Image source={require("../../../../assets/logo-small.png")} style={{ width: 110, height: 38 }} resizeMode="contain" />
        <IconButton icon={Menu} label="Меню" onPress={() => router.push("/menu")} />
      </Row>

      <Row justify="space-between" style={{ marginTop: space(4) }}>
        <View>
          <T variant="caption" tone="muted">Кабинет врача</T>
          <T variant="h1">{user?.fullname?.split(" ").slice(0, 2).join(" ")}</T>
        </View>
        {clinics.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxWidth: 160 }} contentContainerStyle={{ gap: space(2) }}>
            {clinics.map((clinic) => {
              const selected = clinic.id === activeBranchId;
              return (
                <Pressable
                  key={clinic.id}
                  onPress={() => setActiveBranch(clinic.id)}
                  style={[styles.clinicChip, selected && { backgroundColor: colors.ink, borderColor: colors.ink }]}
                >
                  <T variant="caption" style={{ color: selected ? colors.white : colors.inkSoft }}>{clinic.short_name}</T>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <Badge label={clinics[0]?.short_name || "Клиника"} tone="neutral" />
        )}
      </Row>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2), paddingVertical: space(5) }}>
        {days.map((day) => {
          const active = day.iso === date;
          return (
            <Pressable
              key={day.iso}
              onPress={() => setDate(day.iso)}
              style={[styles.day, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
            >
              <T variant="caption" style={{ color: active ? "rgba(255,255,255,0.75)" : colors.muted }}>{day.weekday}</T>
              <T variant="h2" style={{ color: active ? colors.white : colors.ink, marginVertical: 1 }}>{day.day}</T>
              <T variant="caption" style={{ color: active ? "rgba(255,255,255,0.75)" : colors.muted }}>{day.month}</T>
            </Pressable>
          );
        })}
      </ScrollView>

      <Row gap={4} align="flex-start">
        <View style={{ flex: 1 }}>
          <T variant="caption" tone="muted">Приёмов</T>
          <T variant="h1" style={{ marginTop: 2 }}>{appointments.length}</T>
        </View>
        <View style={{ width: 1, height: 42, backgroundColor: colors.line }} />
        <View style={{ flex: 1 }}>
          <T variant="caption" tone="muted">Сумма услуг</T>
          <T variant="h2" style={{ marginTop: 2 }}>{money(total)}</T>
        </View>
      </Row>

      <View style={{ height: 1, backgroundColor: colors.line, marginTop: space(6) }} />
      <Row justify="space-between" style={{ marginTop: space(4), marginBottom: space(2) }}>
        <T variant="h2">Приёмы</T>
        <T variant="caption" tone="muted">{dayLabel(date)}</T>
      </Row>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2), paddingBottom: space(3) }}>
        <Chip label={`Все · ${appointments.length}`} selected={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label={`Ожидают · ${pending.length}`} selected={filter === "pending"} onPress={() => setFilter("pending")} />
        <Chip label={`Завершены · ${done.length}`} selected={filter === "done"} onPress={() => setFilter("done")} />
      </ScrollView>

      {next ? (
        <Button
          title={`Следующий: ${next.time_from} · ${next.patient_name || "пациент"}`}
          icon={undefined}
          variant="secondary"
          compact
          onPress={() =>
            router.push({
              pathname: "/doctor/patient/[id]",
              params: { id: String(next.patient_id), appointmentId: String(next.id) },
            })
          }
          style={{ marginBottom: space(3) }}
        />
      ) : null}

      <View>
        {query.isLoading ? <LoadingView label="Загружаем расписание" /> : null}
        {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

        {visible.map((item) => (
          <AppointmentCard
            key={item.id}
            appointment={item}
            mode="doctor"
            onPress={() =>
              router.push({
                pathname: "/doctor/patient/[id]",
                params: { id: String(item.patient_id), appointmentId: String(item.id) },
              })
            }
          />
        ))}

        {!query.isLoading && visible.length === 0 ? (
          <Card>
            <EmptyState icon={Coffee} title="Записей нет" description="Выберите другую дату или фильтр." />
          </Card>
        ) : null}
      </View>

      {visible.length ? (
        <View style={{ marginTop: space(4) }}>
          <Notice text="Нажмите на приём, чтобы открыть карточку пациента и заполнить протокол." tone="sky" />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  clinicChip: {
    paddingHorizontal: space(3),
    paddingVertical: space(2),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  day: {
    width: 58,
    paddingVertical: space(2.5),
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
});
