import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronRight, Globe, LogOut, Phone } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function MenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useSession((s) => s.user);
  const role = useSession((s) => s.role);
  const logout = useSession((s) => s.logout);

  const isDoctor = role === "doctor";

  const patientItems = [
    { title: "Записаться к врачу", href: "/(patient)/booking" },
    { title: "Услуги и цены", href: "/services" },
    { title: "Врачи", href: "/doctors" },
    { title: "Отзывы", href: "/reviews" },
    { title: "Мои записи", href: "/(patient)/(tabs)/appointments" },
    { title: "Документы и протоколы", href: "/(patient)/(tabs)/records" },
    { title: "Бонусы и платежи", href: "/(patient)/(tabs)/profile" },
    { title: "О клинике", href: "/about" },
    { title: "Профиль", href: "/(patient)/(tabs)/profile" },
    { title: "О приложении", href: "/about-app" },
  ];

  const doctorItems = [
    { title: "Расписание", href: "/doctor/(tabs)" },
    { title: "Пациенты", href: "/doctor/(tabs)/patients" },
    { title: "Уведомления", href: "/notifications" },
    { title: "О клинике", href: "/about" },
    { title: "Профиль врача", href: "/doctor/(tabs)/profile" },
    { title: "О приложении", href: "/about-app" },
  ];

  const items = isDoctor ? doctorItems : patientItems;

  function go(href: string) {
    router.replace(href as any);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Image source={require("../../assets/logo-small.png")} style={styles.logo} resizeMode="contain" />
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <T variant="small" tone="primary">Закрыть</T>
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: space(5) }}>
          <View style={styles.user}>
            <T variant="caption" tone="muted">{isDoctor ? "Кабинет врача" : "Личный кабинет"}</T>
            <T variant="h2" style={{ marginTop: space(1) }}>{user?.fullname}</T>
            <T variant="caption" tone="muted" style={{ marginTop: space(1) }}>{user?.phone}</T>
          </View>

          <View style={{ marginTop: space(6) }}>
            {items.map((item) => (
              <Pressable
                key={item.title + item.href}
                onPress={() => go(item.href)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
              >
                <T variant="h3" style={{ flex: 1 }}>{item.title}</T>
                <ChevronRight size={20} color={colors.faint} strokeWidth={1.6} />
              </Pressable>
            ))}

            {user?.roles.includes(isDoctor ? "patient" : "doctor") ? (
              <Pressable
                onPress={async () => {
                  await useSession.getState().switchRole(isDoctor ? "patient" : "doctor");
                  router.replace(isDoctor ? "/" : "/doctor");
                }}
                style={styles.row}
              >
                <T variant="h3" style={{ flex: 1 }}>{isDoctor ? "Режим пациента" : "Кабинет врача"}</T>
                <ChevronRight size={20} color={colors.faint} strokeWidth={1.6} />
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                void logout();
                router.replace("/login");
              }}
              style={styles.row}
            >
              <T variant="h3" tone="danger" style={{ flex: 1 }}>Выйти</T>
              <LogOut size={18} color={colors.danger} strokeWidth={1.7} />
            </Pressable>
          </View>

          <View style={styles.contacts}>
            <T variant="label" tone="muted">Клиника</T>
            <T variant="small" style={{ marginTop: space(2) }}>
              МЦ доктора Аладинской{"\n"}
              г. Петропавловск, ул. Интернациональная, 90
            </T>
            <Pressable
              onPress={() => Linking.openURL("tel:+77152500999")}
              style={styles.contactRow}
            >
              <Phone size={16} color={colors.primary} strokeWidth={1.8} />
              <T variant="small" tone="primary">+7 (7152) 500-999</T>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL("https://www.instagram.com/newlifediagn")}
              style={styles.contactRow}
            >
              <Globe size={16} color={colors.primary} strokeWidth={1.8} />
              <T variant="small" tone="primary">@newlifediagn</T>
            </Pressable>
          </View>
        </View>
        <View style={{ height: insets.bottom + space(8) }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space(5),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  logo: { width: 150, height: 52 },
  user: { paddingTop: space(6) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4.5),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  contacts: {
    marginTop: space(8),
    paddingTop: space(5),
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  contactRow: { flexDirection: "row", alignItems: "center", gap: space(2), marginTop: space(3) },
});
