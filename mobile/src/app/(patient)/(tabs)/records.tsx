import { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, FileText, FlaskConical, FolderOpen, Stethoscope } from "lucide-react-native";
import { useRecords, useVisits } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { Badge, Card, EmptyState, ErrorView, LoadingView, Row, Screen, Segmented, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";
import type { RecordItem } from "@/lib/types";

const TYPE = {
  protocol: { icon: FileText, label: "Протокол", tone: "primary" as const },
  lab: { icon: FlaskConical, label: "Анализ", tone: "green" as const },
  document: { icon: FolderOpen, label: "Документ", tone: "sky" as const },
};

export default function RecordsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"visits" | "docs">("visits");
  const branchId = useSession((s) => s.activeBranchId);
  const visitsQuery = useVisits(branchId);
  const recordsQuery = useRecords(branchId);

  const visits = visitsQuery.data?.visits || [];
  const records = recordsQuery.data?.records || [];

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={visitsQuery.isRefetching || recordsQuery.isRefetching}
          onRefresh={() => {
            void visitsQuery.refetch();
            void recordsQuery.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <T variant="h1" style={{ paddingTop: space(4) }}>Документы</T>
      <T variant="small" tone="muted" style={{ marginTop: space(1) }}>
        Протоколы исследований, анализы и справки
      </T>

      <View style={{ marginTop: space(4) }}>
        <Segmented
          options={[
            { key: "visits", label: `Осмотры · ${visits.length}` },
            { key: "docs", label: `Файлы · ${records.length}` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      <View style={{ gap: space(3), marginTop: space(4) }}>
        {tab === "visits" ? (
          <>
            {visitsQuery.isLoading ? <LoadingView label="Загружаем протоколы" /> : null}
            {visitsQuery.isError ? (
              <ErrorView message={(visitsQuery.error as Error).message} onRetry={() => void visitsQuery.refetch()} />
            ) : null}
            {visits.map((visit) => (
              <Pressable
                key={visit.id}
                onPress={() => router.push({ pathname: "/(patient)/visit/[id]", params: { id: String(visit.id) } })}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.icon}>
                  <Stethoscope size={19} color={colors.primary} strokeWidth={1.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="h3" style={{ fontSize: 15 }} numberOfLines={2}>{visit.title}</T>
                  <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                    {formatDate(visit.date)} · разделов: {visit.groups.length}
                  </T>
                </View>
                <ChevronRight size={18} color={colors.faint} strokeWidth={1.8} />
              </Pressable>
            ))}
            {!visitsQuery.isLoading && visits.length === 0 ? (
              <Card>
                <EmptyState icon={Stethoscope} title="Осмотров пока нет" description="После приёма здесь появится протокол исследования." />
              </Card>
            ) : null}
          </>
        ) : (
          <>
            {recordsQuery.isLoading ? <LoadingView label="Загружаем документы" /> : null}
            {recordsQuery.isError ? (
              <ErrorView message={(recordsQuery.error as Error).message} onRetry={() => void recordsQuery.refetch()} />
            ) : null}
            {records.map((record: RecordItem) => {
              const meta = TYPE[record.type] || TYPE.document;
              const Icon = meta.icon;
              return (
                <Pressable
                  key={record.id}
                  onPress={() => router.push({ pathname: "/(patient)/record/[id]", params: { id: String(record.id) } })}
                  style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
                >
                  <View style={styles.icon}>
                    <Icon size={19} color={colors.primary} strokeWidth={1.8} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T variant="h3" style={{ fontSize: 15 }} numberOfLines={2}>{record.title}</T>
                    <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                      {formatDate(record.date)} · {record.doctor || "Клиника"}
                    </T>
                    <View style={{ marginTop: space(1.5), alignSelf: "flex-start" }}>
                      <Badge label={meta.label} tone={meta.tone} />
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.faint} strokeWidth={1.8} />
                </Pressable>
              );
            })}
            {!recordsQuery.isLoading && records.length === 0 ? (
              <Card>
                <EmptyState icon={FolderOpen} title="Файлов нет" description="Здесь появятся анализы и справки." />
              </Card>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    padding: space(4),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
