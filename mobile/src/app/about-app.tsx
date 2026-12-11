import { Linking, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, ExternalLink } from "lucide-react-native";
import { getApiBaseUrl } from "@/lib/server";
import { Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

const DONE = [
  "вход пациента и врача, код WhatsApp",
  "две клиники, права и разделение данных",
  "запись, перенос и отмена через API",
  "журнал, история, карточка пациента",
  "протоколы из МИС и их разбор",
  "8 шаблонов, создание и редактирование протокола",
  "услуги и цены, врачи, отзывы, о клинике",
  "памятка подготовки к исследованию",
];

const NOT_DONE = [
  "авторизация на стороне MyDoc — реализована на BFF",
  "сохранение протокола в МИС — локально, по согласованию",
  "файлы УЗИ, анализы, бонусы — нет методов в API",
  "подпись и печать PNG — нет метода",
  "онлайн-оплата WebKassa/Kaspi — нужен мерчант-доступ",
  "push-уведомления — только внутри приложения",
];

export default function AboutAppScreen() {
  const router = useRouter();

  return (
    <Screen>
      <Row gap={3} style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="h1">О приложении</T>
      </Row>

      <T variant="small" tone="muted" style={{ marginTop: space(2) }}>
        MyDoc Mobile · версия 1.0 · MedTech Hackathon 2026
      </T>

      <View style={styles.section}>
        <T variant="label" tone="muted">Работает</T>
        {DONE.map((item) => (
          <T key={item} variant="small" style={styles.item}>—  {item}</T>
        ))}
      </View>

      <View style={styles.section}>
        <T variant="label" tone="muted">Ограничения прототипа</T>
        {NOT_DONE.map((item) => (
          <T key={item} variant="small" tone="soft" style={styles.item}>—  {item}</T>
        ))}
      </View>

      <View style={styles.section}>
        <T variant="label" tone="muted">Технологии</T>
        <T variant="small" style={styles.item}>Expo SDK 58 · React Native · TypeScript</T>
        <T variant="small" style={styles.item}>Fastify · node:sqlite · API MyDoc v1.1</T>
        <T variant="caption" tone="muted" style={{ marginTop: space(2) }}>Сервер: {getApiBaseUrl()}</T>
      </View>

      <Pressable
        onPress={() => Linking.openURL("https://github.com/slepday/medtech-hackaton")}
        style={styles.link}
      >
        <ExternalLink size={16} color={colors.primary} strokeWidth={1.8} />
        <T variant="small" tone="primary">Исходный код на GitHub</T>
      </Pressable>

      <T variant="caption" tone="muted" style={{ marginTop: space(6), lineHeight: 17 }}>
        Медицинские данные предоставлены клиникой и отображаются в пределах прав доступа.
        Приложение не заменяет консультацию врача.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space(6), paddingTop: space(4), borderTopWidth: 1, borderTopColor: colors.line },
  item: { marginTop: space(2), lineHeight: 20 },
  link: { flexDirection: "row", alignItems: "center", gap: space(2), marginTop: space(6) },
});
