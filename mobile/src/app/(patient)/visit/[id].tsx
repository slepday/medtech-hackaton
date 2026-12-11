import { Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useVisit } from "@/lib/hooks";
import { formatDate, weekday } from "@/lib/format";
import { Card, ErrorView, LoadingView, Notice, Row, Screen, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

export default function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const query = useVisit(Number(id));

  if (query.isLoading) {
    return (
      <Screen>
        <LoadingView label="Открываем протокол" />
      </Screen>
    );
  }
  if (query.isError || !query.data?.visit) {
    return (
      <Screen>
        <ErrorView message={(query.error as Error)?.message || "Протокол не найден"} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const visit = query.data.visit;
  return (
    <Screen>
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="caption" tone="muted">Из карточки пациента</T>
      </Row>

      <T variant="h1" style={{ marginTop: space(4) }}>{visit.title}</T>
      <T variant="small" tone="muted" style={{ marginTop: space(1.5) }}>
        {formatDate(visit.date)}, {weekday(visit.date, true)}
      </T>

      {visit.groups.map((group, index) => (
        <Card key={`${group.group}-${index}`} style={{ marginTop: space(4) }}>
          <T variant="label" tone="muted">{group.group}</T>
          <View style={{ marginTop: space(3) }}>
            {group.fields.map((field, i) => (
              <View key={`${field.label}-${i}`} style={[styles.field, i > 0 && styles.fieldBorder]}>
                <T variant="caption" tone="muted">{field.label}</T>
                <T variant="small" style={{ marginTop: space(1), lineHeight: 21 }}>{field.value}</T>
              </View>
            ))}
          </View>
        </Card>
      ))}

      <View style={{ marginTop: space(5) }}>
        <Notice text="Протокол сформирован в МИС клиники. Редактирование доступно только врачу." tone="sky" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  field: { paddingVertical: space(2) },
  fieldBorder: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
});
