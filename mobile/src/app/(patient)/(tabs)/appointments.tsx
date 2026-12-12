import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CalendarPlus } from "lucide-react-native";
import { useCancelAppointment, useClinics, useMyAppointments } from "@/lib/hooks";
import { dayLabel, money, todayISO } from "@/lib/format";
import { preparationFor } from "@/lib/preparation";
import { AppointmentCard } from "@/components/AppointmentCard";
import { Badge, Button, Card, Chip, EmptyState, ErrorView, LoadingView, Row, Screen, Segmented, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

export default function AppointmentsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [openId, setOpenId] = useState<number | null>(null);
  const [branchFilter, setBranchFilter] = useState<number | null>(null);

  const clinicsQuery = useClinics();
  const query = useMyAppointments();
  const cancelMutation = useCancelAppointment();

  const clinics = clinicsQuery.data?.clinics || [];
  const appointments = query.data?.appointments || [];
  const today = todayISO();
  const nowHM = new Date().toTimeString().slice(0, 5);

  const { upcoming, past } = useMemo(() => {
    const up: typeof appointments = [];
    const prev: typeof appointments = [];
    for (const a of appointments) {
      const active = a.status !== "cancelled" && a.status !== "no_show";
      const future = a.day > today || (a.day === today && a.time_to >= nowHM);
      if (active && future) up.push(a);
      else prev.push(a);
    }
    up.sort((a, b) => (a.day + a.time_from).localeCompare(b.day + b.time_from));
    prev.sort((a, b) => (b.day + b.time_from).localeCompare(a.day + a.time_from));
    return { upcoming: up, past: prev };
  }, [appointments, today, nowHM]);

  const list = (tab === "upcoming" ? upcoming : past).filter(
    (a) => !branchFilter || a.branch_id === branchFilter,
  );

  function cancel(id: number, branchId: number) {
    const run = async () => {
      try {
        await cancelMutation.mutateAsync({ id, branchId });
      } catch (error: any) {
        if (Platform.OS !== "web") Alert.alert("Ошибка", error.message);
      }
    };
    if (Platform.OS === "web") {
      void run();
      return;
    }
    Alert.alert("Отменить запись?", "Слот освободится, клиника получит уведомление.", [
      { text: "Оставить", style: "cancel" },
      { text: "Отменить", style: "destructive", onPress: () => void run() },
    ]);
  }

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />
      }
    >
      <Row justify="space-between" style={{ paddingTop: space(4), marginBottom: space(4) }}>
        <T variant="h1">Мои записи</T>
        <Pressable onPress={() => router.push("/(patient)/booking")} style={styles.add}>
          <CalendarPlus size={20} color={colors.white} strokeWidth={2} />
        </Pressable>
      </Row>

      <View style={{ marginTop: space(4) }}>
        <Segmented
          options={[
            { key: "upcoming", label: `Предстоящие · ${upcoming.length}` },
            { key: "past", label: `Прошлые · ${past.length}` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {clinics.length > 1 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space(2), marginTop: space(3) }}>
          <Chip label="Все клиники" selected={branchFilter === null} onPress={() => setBranchFilter(null)} />
          {clinics.map((clinic) => (
            <Chip
              key={clinic.id}
              label={clinic.name}
              selected={branchFilter === clinic.id}
              onPress={() => setBranchFilter(clinic.id)}
            />
          ))}
        </View>
      ) : null}

      <View style={{ gap: space(3), marginTop: space(4) }}>
        {query.isLoading ? <LoadingView /> : null}
        {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

        {list.map((item) => {
          const clinic = clinics.find((c) => c.id === item.branch_id);
          const isOpen = openId === item.id;
          return (
            <View key={item.id}>
              <AppointmentCard
                appointment={item}
                clinicName={clinic?.name}
                onPress={() => setOpenId(isOpen ? null : item.id)}
              />
              {isOpen ? (
                <View style={styles.details}>
                  <DetailRow label="Клиника" value={clinic?.name || "—"} />
                  <DetailRow label="Адрес" value={clinic?.address || "—"} />
                  <DetailRow label="Услуги" value={item.service_names.join(", ")} />
                  <DetailRow label="Стоимость" value={money(item.total_cost)} />
                  {item.comment ? <DetailRow label="Комментарий" value={item.comment} /> : null}

                  {(() => {
                    const prep = preparationFor(item.service_names);
                    if (!prep) return null;
                    return (
                      <View style={styles.prep}>
                        <T variant="small" style={{ fontFamily: "Manrope_700Bold" }}>{prep.title}</T>
                        {prep.items.map((line, i) => (
                          <T key={i} variant="caption" tone="muted" style={{ marginTop: space(1.5), lineHeight: 17 }}>
                            • {line}
                          </T>
                        ))}
                        {prep.note ? (
                          <T variant="caption" tone="muted" style={{ marginTop: space(2), lineHeight: 16 }}>
                            {prep.note}
                          </T>
                        ) : null}
                      </View>
                    );
                  })()}

                  <Row gap={2} style={{ marginTop: space(4) }}>
                    {tab === "upcoming" ? (
                      <>
                        <Button
                          title="Перенести"
                          variant="secondary"
                          compact
                          onPress={() =>
                            router.push({
                              pathname: "/(patient)/reschedule/[id]",
                              params: {
                                id: String(item.id),
                                branchId: String(item.branch_id),
                                masterId: String(item.master_id),
                                serviceIds: item.service_ids.join(","),
                                serviceName: item.service_names.join(", "),
                                current: `${dayLabel(item.day)}, ${item.time_from}`,
                              },
                            })
                          }
                          style={{ flex: 1 }}
                        />
                        <Button
                          title="Отменить"
                          variant="danger"
                          compact
                          onPress={() => cancel(item.id, item.branch_id)}
                          style={{ flex: 1 }}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          title="Записаться снова"
                          compact
                          onPress={() =>
                            router.push({
                              pathname: "/(patient)/booking",
                              params: {
                                branchId: String(item.branch_id),
                                serviceId: item.service_ids[0] ? String(item.service_ids[0]) : "",
                                masterId: String(item.master_id),
                              },
                            })
                          }
                          style={{ flex: 1 }}
                        />
                        <Button
                          title="Документы"
                          variant="secondary"
                          compact
                          onPress={() => router.push("/(patient)/(tabs)/records")}
                          style={{ flex: 1 }}
                        />
                      </>
                    )}
                  </Row>
                </View>
              ) : null}
            </View>
          );
        })}

        {!query.isLoading && list.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarPlus}
              title={tab === "upcoming" ? "Нет предстоящих записей" : "История пуста"}
              description={tab === "upcoming" ? "Запишитесь к врачу — это займёт минуту." : "Здесь появятся завершённые приёмы."}
            />
            {tab === "upcoming" ? (
              <Button title="Записаться" onPress={() => router.push("/(patient)/booking")} style={{ marginBottom: space(2) }} />
            ) : null}
          </Card>
        ) : null}
      </View>

      {tab === "past" && past.length ? (
        <View style={{ marginTop: space(4) }}>
          <Badge label={`${past.length} завершённых приёмов`} tone="neutral" />
        </View>
      ) : null}
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Row justify="space-between" style={{ paddingVertical: space(1.5) }}>
      <T variant="caption" tone="muted">{label}</T>
      <T variant="small" style={{ maxWidth: "65%", textAlign: "right" }}>{value}</T>
    </Row>
  );
}

const styles = StyleSheet.create({
  add: {
    width: 44,
    height: 44,
    borderRadius: 2,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  details: {
    marginTop: space(2),
    padding: space(4),
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
  },
  prep: {
    marginTop: space(4),
    padding: space(3.5),
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
