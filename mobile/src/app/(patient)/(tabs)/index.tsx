import { useMemo } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, CalendarDays, CalendarPlus, ChevronRight, FileText, Gift, MapPin, Phone } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useBonuses, useClinics, useMyAppointments } from "@/lib/hooks";
import { dayLabel, money, todayISO } from "@/lib/format";
import { AppointmentCard } from "@/components/AppointmentCard";
import { Avatar, Badge, Button, Card, EmptyState, IconButton, LoadingView, Notice, Row, Screen, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export default function PatientHome() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);

  const clinicsQuery = useClinics();
  const appointmentsQuery = useMyAppointments();
  const bonusesQuery = useBonuses(activeBranchId);

  const clinics = clinicsQuery.data?.clinics || [];
  const activeClinic = clinics.find((c) => c.id === activeBranchId) || clinics[0] || null;
  const appointments = appointmentsQuery.data?.appointments || [];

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
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <Row gap={3}>
          <Avatar name={user?.fullname || "Пациент"} size={44} />
          <View>
            <T variant="caption" tone="muted">Здравствуйте</T>
            <T variant="h2">{user?.fullname?.split(" ").slice(1, 2).join(" ") || "Пациент"}</T>
          </View>
        </Row>
        <IconButton icon={Bell} label="Уведомления" onPress={() => router.push("/notifications")} />
      </Row>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clinicRow}>
        {clinics.map((clinic) => {
          const selected = clinic.id === activeClinic?.id;
          return (
            <Pressable
              key={clinic.id}
              onPress={() => setActiveBranch(clinic.id)}
              style={[styles.clinicTile, selected && styles.clinicTileActive]}
            >
              <Row justify="space-between">
                <T variant="caption" tone={selected ? "primary" : "muted"}>
                  {clinic.short_name}
                </T>
                {selected ? <View style={styles.clinicDot} /> : null}
              </Row>
              <T variant="h3" style={{ marginTop: space(2) }} numberOfLines={1}>
                {clinic.name}
              </T>
              <T variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
                {clinic.address}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>

      <Row justify="space-between" style={{ marginTop: space(6), marginBottom: space(3) }}>
        <T variant="h2">Ближайший приём</T>
        <Pressable onPress={() => router.push("/(patient)/(tabs)/appointments")}>
          <T variant="small" tone="primary">Все записи</T>
        </Pressable>
      </Row>

      {appointmentsQuery.isLoading ? <LoadingView /> : null}
      {next ? (
        <AppointmentCard
          appointment={next}
          clinicName={clinics.find((c) => c.id === next.branch_id)?.name}
          onPress={() => router.push("/(patient)/(tabs)/appointments")}
        />
      ) : !appointmentsQuery.isLoading ? (
        <Card>
          <EmptyState
            icon={CalendarPlus}
            title="Пока нет предстоящих приёмов"
            description="Выберите услугу и удобное время — запись займёт меньше минуты."
          />
          <Button title="Записаться" onPress={() => router.push("/(patient)/booking")} style={{ marginBottom: space(2) }} />
        </Card>
      ) : null}

      <T variant="h2" style={{ marginTop: space(7), marginBottom: space(3) }}>
        Быстрые действия
      </T>
      <View style={styles.grid}>
        <ActionTile
          title="Записаться"
          hint="Услуга, врач, время"
          icon={CalendarPlus}
          bg={colors.primarySoft}
          fg={colors.primary}
          onPress={() => router.push("/(patient)/booking")}
        />
        <ActionTile
          title="Мои записи"
          hint="Предстоящие и прошлые"
          icon={CalendarDays}
          bg={colors.skySoft}
          fg="#1C6B80"
          onPress={() => router.push("/(patient)/(tabs)/appointments")}
        />
        <ActionTile
          title="Документы"
          hint="Протоколы и анализы"
          icon={FileText}
          bg={colors.green}
          fg={colors.greenInk}
          onPress={() => router.push("/(patient)/(tabs)/records")}
        />
        <ActionTile
          title="Бонусы"
          hint={money(bonusesQuery.data?.balance ?? 0)}
          icon={Gift}
          bg={colors.wheat}
          fg={colors.wheatInk}
          onPress={() => router.push("/(patient)/(tabs)/profile")}
        />
      </View>

      {activeClinic ? (
        <Card style={{ marginTop: space(6) }}>
          <Row justify="space-between">
            <View style={{ flex: 1 }}>
              <T variant="caption" tone="muted">Клиника</T>
              <T variant="h3" style={{ marginTop: 2 }}>{activeClinic.name}</T>
              <Row gap={2} style={{ marginTop: space(2) }}>
                <MapPin size={14} color={colors.muted} strokeWidth={1.8} />
                <T variant="caption" tone="muted" style={{ flex: 1 }}>{activeClinic.address}</T>
              </Row>
            </View>
            <Pressable
              onPress={() => Linking.openURL(`tel:${activeClinic.phone.replace(/[^\d+]/g, "")}`)}
              style={styles.callButton}
            >
              <Phone size={18} color={colors.white} strokeWidth={2} />
            </Pressable>
          </Row>
        </Card>
      ) : null}

      <View style={{ marginTop: space(5) }}>
        <Notice text="Протоколы и документы в приложении — из карточки пациента клиники. Данные обновляются при каждом открытии." />
      </View>
    </Screen>
  );
}

function ActionTile({
  title,
  hint,
  icon: Icon,
  bg,
  fg,
  onPress,
}: {
  title: string;
  hint: string;
  icon: any;
  bg: string;
  fg: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, { backgroundColor: bg }, pressed && { opacity: 0.85 }]}>
      <Icon size={20} color={fg} strokeWidth={1.9} />
      <View style={{ flex: 1 }}>
        <T variant="h3" style={{ fontSize: 15 }}>{title}</T>
        <T variant="caption" tone="soft">{hint}</T>
      </View>
      <ChevronRight size={16} color={fg} strokeWidth={1.8} />
    </Pressable>
  );
}

// импорт отдельно, чтобы не путать с иконкой календаря в табах

const styles = StyleSheet.create({
  clinicRow: { gap: space(3), paddingTop: space(5), paddingBottom: space(2), paddingRight: space(5) },
  clinicTile: {
    width: 220,
    padding: space(4),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  clinicTileActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  clinicDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space(3) },
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    padding: space(3.5),
    borderRadius: radius.lg,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
