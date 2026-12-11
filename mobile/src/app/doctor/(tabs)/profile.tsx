import { Alert, Platform, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Repeat, ShieldCheck } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics } from "@/lib/hooks";
import { Avatar, Badge, Button, Card, Divider, ListRow, Notice, Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function DoctorProfile() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);
  const switchRole = useSession((s) => s.switchRole);
  const logout = useSession((s) => s.logout);
  const clinics = useClinics().data?.clinics || [];
  const hasPatient = user?.roles.includes("patient");

  return (
    <Screen>
      <T variant="h1" style={{ paddingTop: space(4) }}>Профиль врача</T>

      <Card style={{ marginTop: space(4) }}>
        <Row gap={3}>
          <Avatar name={user?.fullname || "Врач"} size={54} tone="sky" />
          <View style={{ flex: 1 }}>
            <T variant="h3">{user?.fullname}</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{user?.phone}</T>
            <View style={{ marginTop: space(2) }}>
              <Badge label="Врач" tone="sky" />
            </View>
          </View>
        </Row>
        <Divider />
        <Row justify="space-between" style={{ paddingVertical: space(1) }}>
          <T variant="small" tone="muted">Доступ к клиникам</T>
          <T variant="small">{user?.branchIds.join(", ")}</T>
        </Row>
      </Card>

      {hasPatient ? (
        <Card style={{ marginTop: space(3) }}>
          <Row gap={3}>
            <View style={styles.icon}>
              <Repeat size={20} color={colors.primary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="h3" style={{ fontSize: 15 }}>Режим пациента</T>
              <T variant="caption" tone="muted">Личные записи и документы</T>
            </View>
            <Button
              title="Перейти"
              compact
              variant="secondary"
              onPress={async () => {
                try {
                  await switchRole("patient");
                  router.replace("/");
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
        {clinics.map((clinic) => (
          <Card key={clinic.id} onPress={() => setActiveBranch(clinic.id)} style={clinic.id === activeBranchId ? styles.selected : undefined}>
            <Row justify="space-between">
              <View style={{ flex: 1 }}>
                <T variant="h3" style={{ fontSize: 15 }}>{clinic.name}</T>
                <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{clinic.address}</T>
              </View>
              {clinic.id === activeBranchId ? <Badge label="выбрана" tone="primary" /> : null}
            </Row>
          </Card>
        ))}
      </View>

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(3) }}>Доступно в приложении</T>
      <Card padded={false}>
        <ListRow title="Расписание и приёмы" subtitle="Из журнала MyDoc" last={false} />
        <ListRow title="Карточка и история" subtitle="Осмотры, протоколы, документы" last={false} />
        <ListRow title="Протоколы по шаблонам" subtitle="Локально: в API методов нет" last />
      </Card>

      <View style={{ marginTop: space(4) }}>
        <Notice text="Права проверяются на сервере: врач видит только свои клиники и приёмы." tone="sky" />
      </View>

      <Button
        title="Выйти"
        variant="danger"
        icon={LogOut}
        onPress={() => {
          if (Platform.OS === "web") {
            void logout();
            return;
          }
          Alert.alert("Выйти?", "Сессия будет завершена.", [
            { text: "Отмена", style: "cancel" },
            { text: "Выйти", style: "destructive", onPress: () => void logout() },
          ]);
        }}
        style={{ marginTop: space(6) }}
      />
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
});
