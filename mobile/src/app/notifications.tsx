import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, CalendarCheck, FileCheck2 } from "lucide-react-native";
import { Card, EmptyState, Row, Screen, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

const ITEMS = [
  {
    id: 1,
    icon: CalendarCheck,
    title: "Запись подтверждена",
    body: "МЦ доктора Аладинской, УЗИ, 18:15. Приём подтверждён клиникой.",
    time: "40 минут назад",
  },
  {
    id: 2,
    icon: Bell,
    title: "Напоминание о приёме",
    body: "Приём через 48 часов. Возьмите с собой удостоверение личности.",
    time: "вчера",
  },
  {
    id: 3,
    icon: FileCheck2,
    title: "Готов протокол",
    body: "Протокол УЗИ добавлен в раздел «Документы».",
    time: "2 дня назад",
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <T variant="h1">Уведомления</T>
        <Pressable onPress={() => router.back()}>
          <T variant="small" tone="primary">Закрыть</T>
        </Pressable>
      </Row>

      <View style={{ gap: space(3), marginTop: space(5) }}>
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id}>
              <Row gap={3} align="flex-start">
                <View style={styles.icon}>
                  <Icon size={18} color={colors.primary} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="h3" style={{ fontSize: 15 }}>{item.title}</T>
                  <T variant="small" tone="soft" style={{ marginTop: space(1), lineHeight: 20 }}>{item.body}</T>
                  <T variant="caption" tone="muted" style={{ marginTop: space(2) }}>{item.time}</T>
                </View>
              </Row>
            </Card>
          );
        })}
        {ITEMS.length === 0 ? (
          <Card>
            <EmptyState icon={Bell} title="Уведомлений нет" />
          </Card>
        ) : null}
      </View>

      <T variant="caption" tone="muted" style={{ marginTop: space(5), textAlign: "center", lineHeight: 16 }}>
        WhatsApp-уведомления отправляет клиника. Push в прототипе не подключён.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
