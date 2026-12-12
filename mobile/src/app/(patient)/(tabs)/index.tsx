import { useMemo } from "react";
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, CalendarDays, ChevronRight, MapPin, Menu, Phone } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useBonuses, useClinics, useMyAppointments, useServices } from "@/lib/hooks";
import { dayLabel, money, todayISO } from "@/lib/format";
import { Badge, Button, EmptyState, IconButton, LoadingView, Notice, Row, Screen, SectionHeader, T } from "@/components/ui";
import { preparationFor } from "@/lib/preparation";
import { colors, radius, space } from "@/theme";

export default function PatientHome() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);

  const clinicsQuery = useClinics();
  const appointmentsQuery = useMyAppointments();
  const bonusesQuery = useBonuses(activeBranchId);
  const servicesQuery = useServices(activeBranchId);

  const clinics = clinicsQuery.data?.clinics || [];
  const activeClinic = clinics.find((c) => c.id === activeBranchId) || clinics[0] || null;
  const appointments = appointmentsQuery.data?.appointments || [];
  const categories = servicesQuery.data?.categories || [];
  const services = servicesQuery.data?.services || [];

  const nowHM = new Date().toTimeString().slice(0, 5);
  const upcoming = useMemo(
    () =>
      appointments
        .filter((a) => a.status !== "cancelled" && a.status !== "no_show")
        .filter((a) => a.day > todayISO() || (a.day === todayISO() && a.time_to >= nowHM))
        .sort((a, b) => (a.day + a.time_from).localeCompare(b.day + b.time_from)),
    [appointments, nowHM],
  );
  const next = upcoming[0] || null;
  const prep = next ? preparationFor(next.service_names) : null;

  const refreshing = clinicsQuery.isRefetching || appointmentsQuery.isRefetching;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void clinicsQuery.refetch();
            void appointmentsQuery.refetch();
            void bonusesQuery.refetch();
            void servicesQuery.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <IconButton icon={Menu} label="Меню" onPress={() => router.push("/menu")} />
        <Image source={require("../../../../assets/logo-small.png")} style={{ width: 120, height: 42 }} resizeMode="contain" />
        <IconButton icon={Bell} label="Уведомления" onPress={() => router.push("/notifications")} />
      </Row>

      <View style={{ marginTop: space(5) }}>
        <T variant="caption" tone="muted">Здравствуйте</T>
        <T variant="h1" style={{ marginTop: 2 }}>
          {user?.fullname?.split(" ").slice(1, 2).join(" ") || "Пациент"}
        </T>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clinicTabs}>
        {clinics.map((clinic) => {
          const selected = clinic.id === activeClinic?.id;
          return (
            <Pressable key={clinic.id} onPress={() => setActiveBranch(clinic.id)} style={styles.clinicTab}>
              <T variant="small" tone={selected ? "ink" : "muted"} style={{ fontFamily: "Manrope_600SemiBold" }}>
                {clinic.name}
              </T>
              <View style={[styles.clinicUnderline, selected && { backgroundColor: colors.primary }]} />
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title="Ближайший приём" action="Все записи" onAction={() => router.push("/(patient)/(tabs)/appointments")} />

      {appointmentsQuery.isLoading ? <LoadingView /> : null}

      {next ? (
        <View style={styles.next}>
          <Row justify="space-between" align="flex-start">
            <View style={{ flex: 1 }}>
              <T variant="caption" tone="muted">{dayLabel(next.day)}</T>
              <T variant="display" style={{ marginTop: 2 }}>{next.time_from}</T>
              <T variant="h3" style={{ marginTop: space(2) }}>{next.service_names.join(", ")}</T>
              <T variant="small" tone="muted" style={{ marginTop: space(1) }}>
                {next.master_name} · {clinics.find((c) => c.id === next.branch_id)?.name}
              </T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                {clinics.find((c) => c.id === next.branch_id)?.address}
              </T>
            </View>
            <Badge label={next.status_label} tone={next.tone} />
          </Row>
          <Row justify="space-between" style={{ marginTop: space(4), paddingTop: space(3), borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
            <T variant="small" tone="muted">{money(next.total_cost)}</T>
            <T variant="small" tone="primary" onPress={() => router.push("/(patient)/(tabs)/appointments")}>
              Открыть запись
            </T>
          </Row>
          {prep ? (
            <View style={styles.prepInline}>
              <T variant="caption" tone="primary">Подготовка · {prep.title}</T>
              <T variant="caption" tone="muted" numberOfLines={2} style={{ marginTop: 2 }}>
                • {prep.items[0]}
              </T>
            </View>
          ) : null}
        </View>
      ) : !appointmentsQuery.isLoading ? (
        <View style={styles.emptyBlock}>
          <EmptyState icon={CalendarDays} title="Предстоящих приёмов нет" description="Выберите услугу и удобное время." />
          <Button title="Записаться" onPress={() => router.push("/(patient)/booking")} />
        </View>
      ) : null}

      <SectionHeader title="Быстрые действия" />
      <MenuRow title="Записаться к врачу" subtitle="Услуга, врач и время" onPress={() => router.push("/(patient)/booking")} />
      <MenuRow title="Мои записи" subtitle={upcoming.length ? `Предстоящих: ${upcoming.length}` : "История приёмов"} onPress={() => router.push("/(patient)/(tabs)/appointments")} />
      <MenuRow title="Документы и протоколы" subtitle="Результаты исследований" onPress={() => router.push("/(patient)/(tabs)/records")} />
      <MenuRow
        title="Бонусы"
        subtitle="Бонусная программа клиники"
        value={money(bonusesQuery.data?.balance ?? 0)}
        onPress={() => router.push("/(patient)/(tabs)/profile")}
      />

      <SectionHeader title="Услуги" action="Все услуги" onAction={() => router.push("/(patient)/booking")} />
      {servicesQuery.isLoading ? <LoadingView label="Загружаем услуги" /> : null}
      {categories.slice(0, 6).map((category) => {
        const count = services.filter((s) => s.cat_id === category.id).length;
        return (
          <MenuRow
            key={category.id}
            title={category.name}
            subtitle={`${count} ${count === 1 ? "услуга" : "услуг"}`}
            onPress={() => router.push("/(patient)/booking")}
          />
        );
      })}

      {activeClinic ? (
        <>
          <SectionHeader title="Клиника" />
          <Row gap={2} align="flex-start" style={{ paddingVertical: space(2) }}>
            <MapPin size={16} color={colors.muted} strokeWidth={1.7} />
            <T variant="small" tone="soft" style={{ flex: 1 }}>{activeClinic.address}</T>
          </Row>
          <Pressable onPress={() => Linking.openURL(`tel:${activeClinic.phone.replace(/[^\d+]/g, "")}`)} style={{ marginTop: space(2) }}>
            <Row gap={2}>
              <Phone size={16} color={colors.primary} strokeWidth={1.7} />
              <T variant="small" tone="primary">{activeClinic.phone || "+7 (7152) 500-999"}</T>
            </Row>
          </Pressable>
        </>
      ) : null}

      <View style={{ marginTop: space(6) }}>
        <Notice text="Протоколы и документы загружаются из карточки пациента клиники. Оплата — на приёме." tone="sky" />
      </View>
    </Screen>
  );
}

function MenuRow({
  title,
  subtitle,
  value,
  onPress,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <T variant="body">{title}</T>
        {subtitle ? <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{subtitle}</T> : null}
      </View>
      {value ? <T variant="small">{value}</T> : null}
      <ChevronRight size={18} color={colors.faint} strokeWidth={1.6} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clinicTabs: { gap: space(6), paddingTop: space(6) },
  clinicTab: { paddingBottom: space(2), alignItems: "center" },
  clinicUnderline: { height: 2, width: "100%", backgroundColor: "transparent", marginTop: space(2) },
  next: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: space(4),
  },
  emptyBlock: { borderTopWidth: 1, borderTopColor: colors.lineSoft, paddingTop: space(2) },
  prepInline: {
    marginTop: space(3),
    paddingTop: space(3),
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
