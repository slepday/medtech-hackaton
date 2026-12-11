import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, Download } from "lucide-react-native";
import { useRecord } from "@/lib/hooks";
import { formatDate, weekday } from "@/lib/format";
import { Badge, Button, Card, ErrorView, LoadingView, Notice, Row, Screen, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

const LABELS: Record<string, string> = {
  hemoglobin: "Гемоглобин",
  leukocytes: "Лейкоциты",
  platelets: "Тромбоциты",
  esr: "СОЭ",
};

export default function RecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const query = useRecord(Number(id));

  if (query.isLoading) {
    return (
      <Screen>
        <LoadingView label="Открываем документ" />
      </Screen>
    );
  }
  if (query.isError || !query.data?.record) {
    return (
      <Screen>
        <ErrorView message={(query.error as Error)?.message || "Документ не найден"} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const record = query.data.record;
  const entries = Object.entries(record.payload || {}).filter(([, v]) => String(v || "").trim());

  return (
    <Screen>
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <Badge label={record.type === "lab" ? "Анализ" : record.type === "protocol" ? "Протокол" : "Документ"} tone="primary" />
      </Row>

      <T variant="h1" style={{ marginTop: space(4) }}>{record.title}</T>
      <T variant="small" tone="muted" style={{ marginTop: space(1.5) }}>
        {formatDate(record.date)}, {weekday(record.date, true)} · {record.doctor || "Клиника"}
      </T>

      <Card style={{ marginTop: space(5) }}>
        {entries.length === 0 ? (
          <T variant="small" tone="muted">Документ содержит только файл.</T>
        ) : (
          entries.map(([key, value], i) => (
            <View key={key} style={[styles.row, i > 0 && styles.rowBorder]}>
              <T variant="caption" tone="muted">{LABELS[key] || key}</T>
              <T variant="h3" style={{ fontSize: 16, marginTop: space(1) }}>{String(value)}</T>
            </View>
          ))
        )}

        {record.file ? (
          <View style={styles.file}>
            <View style={styles.fileIcon}>
              <Download size={18} color={colors.primary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="small">{record.file.name}</T>
              <T variant="caption" tone="muted">{record.file.size} · PDF</T>
            </View>
          </View>
        ) : null}
      </Card>

      <View style={{ marginTop: space(4) }}>
        <Notice text="Скачивание файлов в прототипе демонстрационное: API MyDoc не отдаёт бинарные документы." tone="wheat" />
      </View>

      <Button
        title="Скачать PDF"
        icon={Download}
        variant="secondary"
        onPress={() => {
          if (Platform.OS !== "web") Alert.alert("Демо-режим", "Файл не хранится в прототипе.");
        }}
        style={{ marginTop: space(4) }}
      />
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
  row: { paddingVertical: space(2.5) },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    marginTop: space(4),
    padding: space(3),
    borderRadius: radius.md,
    backgroundColor: colors.surfaceWarm,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
