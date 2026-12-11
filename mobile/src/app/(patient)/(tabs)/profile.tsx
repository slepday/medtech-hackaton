import { Alert, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Repeat, ShieldCheck } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { API_BASE_URL } from "@/lib/api";
import { useBonuses, useClinics, usePayments } from "@/lib/hooks";
import { formatDate, money } from "@/lib/format";
import { Avatar, Badge, Button, Card, Divider, EmptyState, ListRow, Notice, Row, Screen, T } from "@/components/ui";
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

      <Card style={{ marginTop: space(4) }}>
        <Row gap={3}>
          <Avatar name={user?.fullname || "Пациент"} size={54} />
          <View style={{ flex: 1 }}>
            <T variant="h3">{user?.fullname}</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{user?.phone}</T>
            <View style={{ marginTop: space(2) }}>
              <Badge label="Пациент" tone="primary" />
            </View>
          </View>
        </Row>
        <Divider />
        <Row justify="space-between" style={{ paddingVertical: space(1) }}>
          <T variant="small" tone="muted">ИИН</T>
          <T variant="small">{user?.iin || "—"}</T>
        </Row>
        <Row justify="space-between" style={{ paddingVertical: space(1) }}>
          <T variant="small" tone="muted">Карта пациента</T>
          <T variant="small">#{user?.patientId ?? "—"}</T>
        </Row>
      </Card>

      {hasDoctor ? (
        <Card style={{ marginTop: space(3) }}>
          <Row gap={3}>
            <View style={styles.icon}>
              <Repeat size={20} color={colors.primary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="h3" style={{ fontSize: 15 }}>Кабинет врача</T>
              <T variant="caption" tone="muted">Доступен по вашей роли</T>
            </View>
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
        </Card>
      ) : null}

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(3) }}>Клиники</T>
      <View style={{ gap: space(2) }}>
        {clinics.map((clinic) => {
          const selected = clinic.id === activeBranchId;
          return (
            <Card key={clinic.id} onPress={() => setActiveBranch(clinic.id)} style={selected ? styles.selected : undefined}>
              <Row justify="space-between">
                <View style={{ flex: 1 }}>
                  <T variant="h3" style={{ fontSize: 15 }}>{clinic.name}</T>
                  <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{clinic.address}</T>
                </View>
                {selected ? <Badge label="выбрана" tone="primary" /> : null}
              </Row>
            </Card>
          );
        })}
      </View>

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(3) }}>Бонусы</T>
      <Card>
        <Row justify="space-between">
          <View>
            <T variant="caption" tone="muted">Доступно</T>
            <T variant="h1" tone="primary" style={{ marginTop: space(1) }}>{money(bonuses?.balance ?? 0)}</T>
          </View>
          <Badge label="бонусная программа" tone="wheat" />
        </Row>
        {(bonuses?.history || []).map((item) => (
          <Row key={item.id} justify="space-between" style={{ paddingVertical: space(2) }}>
            <View style={{ flex: 1 }}>
              <T variant="small">{item.title}</T>
              <T variant="caption" tone="muted">{formatDate(item.date)}</T>
            </View>
            <T variant="small" tone={item.amount >= 0 ? "success" : "muted"}>
              {item.amount > 0 ? "+" : ""}{money(item.amount)}
            </T>
          </Row>
        ))}
        {!bonuses?.history?.length ? (
          <T variant="caption" tone="muted" style={{ marginTop: space(3) }}>История операций пуста</T>
        ) : null}
      </Card>

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(3) }}>Платежи</T>
      <Card padded={false}>
        {payments.length === 0 ? (
          <View style={{ padding: space(4) }}>
            <T variant="small" tone="muted">Оплата производится на приёме в клинике.</T>
          </View>
        ) : (
          payments.slice(0, 5).map((payment, i) => (
            <View key={payment.id} style={[styles.payment, i > 0 && styles.paymentBorder]}>
              <View style={{ flex: 1 }}>
                <T variant="small" numberOfLines={1}>{payment.title}</T>
                <T variant="caption" tone="muted">{formatDate(payment.date)}</T>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <T variant="small">{money(payment.amount)}</T>
                <Badge label={payment.status === "paid" ? "оплачено" : "ожидает"} tone={payment.status === "paid" ? "success" : "wheat"} />
              </View>
            </View>
          ))
        )}
      </Card>

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(3) }}>Настройки</T>
      <Card padded={false}>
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
      </Card>

      <View style={{ marginTop: space(5) }}>
        <Notice text="Данные предоставлены клиникой. Приложение не заменяет консультацию врача." tone="sky" />
      </View>

      <T variant="caption" tone="muted" style={{ marginTop: space(4), textAlign: "center" }}>
        Сервер: {API_BASE_URL}
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  payment: { flexDirection: "row", alignItems: "center", padding: space(4), gap: space(3) },
  paymentBorder: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
});
