import { Alert, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Repeat, ShieldCheck } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { getApiBaseUrl } from "@/lib/server";
import { useBonuses, useClinics, usePayments } from "@/lib/hooks";
import { formatDate, money } from "@/lib/format";
import {
  Avatar,
  Badge,
  Button,
  Divider,
  EmptyState,
  ListRow,
  Notice,
  Row,
  Screen,
  SectionHeader,
  T,
} from "@/components/ui";
import { colors, space } from "@/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);
  const switchRole = useSession((s) => s.switchRole);
  const logout = useSession((s) => s.logout);

  const clinicsQuery = useClinics();
  const bonusesQuery = useBonuses(activeBranchId);
  const paymentsQuery = usePayments(activeBranchId);

  const clinics = clinicsQuery.data?.clinics || [];
  const bonuses = bonusesQuery.data;
  const payments = paymentsQuery.data?.payments || [];
  const hasDoctor = user?.roles.includes("doctor");

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={bonusesQuery.isRefetching || paymentsQuery.isRefetching}
          onRefresh={() => {
            void bonusesQuery.refetch();
            void paymentsQuery.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <T variant="h1" style={{ paddingTop: space(4) }}>Профиль</T>

      <Row gap={3} style={{ marginTop: space(5) }}>
        <Avatar name={user?.fullname || "Пациент"} size={56} />
        <View style={{ flex: 1 }}>
          <T variant="h3">{user?.fullname}</T>
          <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{user?.phone}</T>
        </View>
        <Badge label="Пациент" tone="primary" />
      </Row>

      <View style={{ marginTop: space(4) }}>
        <Row justify="space-between" style={styles.dataRow}>
          <T variant="small" tone="muted">ИИН</T>
          <T variant="small">{user?.iin || "—"}</T>
        </Row>
        <Row justify="space-between" style={styles.dataRow}>
          <T variant="small" tone="muted">Карта пациента</T>
          <T variant="small">#{user?.patientId ?? "—"}</T>
        </Row>
      </View>

      {hasDoctor ? (
        <Row justify="space-between" style={[styles.dataRow, { marginTop: space(3) }]}>
          <Row gap={2}>
            <Repeat size={16} color={colors.primary} strokeWidth={1.8} />
            <T variant="small">Кабинет врача доступен</T>
          </Row>
          <Button
            title="Перейти"
            compact
            variant="secondary"
            onPress={async () => {
              try {
                await switchRole("doctor");
                router.replace("/doctor");
              } catch (e: any) {
                if (Platform.OS !== "web") Alert.alert("Ошибка", e.message);
              }
            }}
          />
        </Row>
      ) : null}

      <SectionHeader title="Клиники" />
      {clinics.map((clinic) => {
        const selected = clinic.id === activeBranchId;
        return (
          <View key={clinic.id} style={styles.clinicRow}>
            <View style={{ flex: 1 }}>
              <T variant="body">{clinic.name}</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{clinic.address}</T>
            </View>
            {selected ? (
              <T variant="caption" tone="primary">выбрана</T>
            ) : (
              <T variant="caption" tone="muted" onPress={() => setActiveBranch(clinic.id)}>выбрать</T>
            )}
          </View>
        );
      })}

      <SectionHeader title="Бонусы" />
      <Row justify="space-between" align="flex-end">
        <View>
          <T variant="caption" tone="muted">Доступно</T>
          <T variant="display" tone="primary" style={{ marginTop: 2 }}>{money(bonuses?.balance ?? 0)}</T>
        </View>
        {bonuses?.expires_at ? (
          <T variant="caption" tone="muted">до {bonuses.expires_at}</T>
        ) : null}
      </Row>
      <View style={{ marginTop: space(2) }}>
        {(bonuses?.history || []).map((item) => (
          <Row key={item.id} justify="space-between" style={styles.dataRow}>
            <View style={{ flex: 1 }}>
              <T variant="small">{item.title}</T>
              <T variant="caption" tone="muted">{formatDate(item.date)}</T>
            </View>
            <T variant="small" tone={item.amount >= 0 ? "success" : "muted"}>
              {item.amount > 0 ? "+" : ""}{money(item.amount)}
            </T>
          </Row>
        ))}
      </View>

      <SectionHeader title="Платежи" />
      {payments.length === 0 ? (
        <T variant="small" tone="muted" style={{ marginTop: space(2) }}>
          Оплата производится на приёме в клинике.
        </T>
      ) : (
        payments.slice(0, 5).map((payment) => (
          <Row key={payment.id} justify="space-between" style={styles.dataRow}>
            <View style={{ flex: 1 }}>
              <T variant="small" numberOfLines={1}>{payment.title}</T>
              <T variant="caption" tone="muted">{formatDate(payment.date)}</T>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <T variant="small">{money(payment.amount)}</T>
              <T variant="caption" tone={payment.status === "paid" ? "success" : "muted"}>
                {payment.status === "paid" ? "оплачено" : "ожидает"}
              </T>
            </View>
          </Row>
        ))
      )}

      <SectionHeader title="Настройки" />
      <ListRow
        icon={ShieldCheck}
        title="Безопасность"
        subtitle="Токен клиники хранится на сервере"
        onPress={() => {
          if (Platform.OS !== "web") {
            Alert.alert("Безопасность", "Сессия хранится в защищённом хранилище устройства. Токен MyDoc в приложение не попадает.");
          }
        }}
      />
      <ListRow icon={LogOut} title="Выйти" onPress={() => void logout()} last />

      <View style={{ marginTop: space(6) }}>
        <Notice text="Данные предоставлены клиникой. Приложение не заменяет консультацию врача." tone="sky" />
      </View>
      <T variant="caption" tone="muted" style={{ marginTop: space(4), textAlign: "center" }}>
        Сервер: {getApiBaseUrl()}
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dataRow: {
    paddingVertical: space(3.5),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  clinicRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
