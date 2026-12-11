import { Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, Clock, Globe, MapPin, Phone } from "lucide-react-native";
import { useClinics } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function AboutScreen() {
  const router = useRouter();
  const branchId = useSession((s) => s.activeBranchId);
  const clinics = useClinics().data?.clinics || [];
  const clinic = clinics.find((c) => c.id === branchId) || clinics[0];

  return (
    <Screen>
      <Row gap={3} style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="h1">О клинике</T>
      </Row>

      <Image source={require("../../assets/logo.png")} style={styles.logo} resizeMode="contain" />

      <T variant="h3" style={{ marginTop: space(4) }}>Медицинский центр доктора Аладинской</T>
      <T variant="small" tone="soft" style={{ marginTop: space(2), lineHeight: 21 }}>
        Диагностический центр в Петропавловске: УЗИ экспертного уровня, акушерство и гинекология,
        педиатрия, кардиология, анализы. Работаем по принципам доказательной медицины.
      </T>

      <View style={{ marginTop: space(6) }}>
        <Row gap={3} align="flex-start" style={styles.row}>
          <MapPin size={18} color={colors.muted} strokeWidth={1.7} />
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted">Адрес</T>
            <T variant="small" style={{ marginTop: 2 }}>
              г. Петропавловск, ул. Интернациональная, 90
            </T>
          </View>
        </Row>

        <Pressable onPress={() => Linking.openURL("tel:+77152500999")} style={styles.row}>
          <Phone size={18} color={colors.primary} strokeWidth={1.7} />
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted">Телефон</T>
            <T variant="small" tone="primary" style={{ marginTop: 2 }}>+7 (7152) 500-999</T>
          </View>
        </Pressable>

        <View style={styles.row}>
          <Clock size={18} color={colors.muted} strokeWidth={1.7} />
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted">Часы работы</T>
            <T variant="small" style={{ marginTop: 2 }}>Пн–Сб: 08:00–20:00 · Вс: выходной</T>
          </View>
        </View>

        <Pressable onPress={() => Linking.openURL("https://www.instagram.com/newlifediagn")} style={styles.row}>
          <Globe size={18} color={colors.primary} strokeWidth={1.7} />
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted">Сайт и соцсети</T>
            <T variant="small" tone="primary" style={{ marginTop: 2 }}>newlifediagn.kz · @newlifediagn</T>
          </View>
        </Pressable>
      </View>

      <T variant="caption" tone="muted" style={{ marginTop: space(6), lineHeight: 17 }}>
        Приложение работает с медицинской информационной системой MyDoc. Данные пациентов
        отображаются в пределах прав доступа, выданных клиникой.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 260, height: 90, marginTop: space(5) },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
