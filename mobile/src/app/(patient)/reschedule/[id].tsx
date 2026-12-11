import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CalendarClock, ChevronLeft, Clock } from "lucide-react-native";
import { useRescheduleAppointment, useSlots } from "@/lib/hooks";
import { formatDate, weekday } from "@/lib/format";
import { Badge, Button, Card, ErrorView, LoadingView, Notice, Row, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export default function RescheduleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    branchId: string;
    masterId: string;
    serviceIds: string;
    serviceName?: string;
    current?: string;
  }>();

  const serviceIds = useMemo(
    () => String(params.serviceIds || "").split(",").map(Number).filter(Boolean),
    [params.serviceIds],
  );

  const [date, setDate] = useState<string | undefined>();
  const [slot, setSlot] = useState<string | null>(null);

  const slotsQuery = useSlots(Number(params.branchId), Number(params.masterId), serviceIds, date);
  const mutation = useRescheduleAppointment();

  const selectedDate = date || slotsQuery.data?.date || undefined;
  const slots = slotsQuery.data?.slots || [];
  const dates = slotsQuery.data?.available_dates || (selectedDate ? [selectedDate] : []);

  async function confirm() {
    if (!selectedDate || !slot) return;
    try {
      await mutation.mutateAsync({
        id: Number(params.id),
        day: selectedDate,
        timeFrom: slot,
        masterId: Number(params.masterId),
        serviceIds,
      });
      if (Platform.OS === "web") {
        router.replace("/(patient)/(tabs)/appointments");
        return;
      }
      Alert.alert("Запись перенесена", `${formatDate(selectedDate)}, ${slot}`, [
        { text: "Мои записи", onPress: () => router.replace("/(patient)/(tabs)/appointments") },
      ]);
    } catch (error: any) {
      if (Platform.OS !== "web") {
        Alert.alert("Не удалось перенести", error.message || "Выберите другое время");
      }
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <Row justify="space-between" style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <T variant="h3">Перенос записи</T>
          <T variant="caption" tone="muted">{params.serviceName || "Приём"}</T>
        </View>
        <View style={{ width: 44 }} />
      </Row>

      <ScrollView contentContainerStyle={{ padding: space(5), paddingBottom: space(28) }}>
        <Card>
          <Row gap={3}>
            <View style={styles.icon}>
              <CalendarClock size={20} color={colors.primary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="caption" tone="muted">Сейчас</T>
              <T variant="h3" style={{ marginTop: 2 }}>{params.current || "—"}</T>
            </View>
            <Badge label="активна" tone="success" />
          </Row>
        </Card>

        <T variant="label" tone="muted" style={{ marginTop: space(6) }}>Новая дата</T>
        {slotsQuery.isLoading && !dates.length ? <LoadingView label="Ищем свободное время" /> : null}
        {slotsQuery.isError ? (
          <ErrorView message={(slotsQuery.error as Error).message} onRetry={() => void slotsQuery.refetch()} />
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2), paddingVertical: space(3) }}>
          {dates.map((iso) => {
            const active = iso === selectedDate;
            return (
              <Pressable
                key={iso}
                onPress={() => {
                  setDate(iso);
                  setSlot(null);
                }}
                style={[styles.date, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}
              >
                <T variant="caption" style={{ color: active ? "rgba(255,255,255,0.75)" : colors.muted }}>
                  {weekday(iso)}
                </T>
                <T variant="h2" style={{ color: active ? colors.white : colors.ink, marginVertical: 1 }}>
                  {iso.slice(8, 10)}
                </T>
                <T variant="caption" style={{ color: active ? "rgba(255,255,255,0.75)" : colors.muted }}>
                  {formatDate(iso, "short").split(" ")[1]}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>

        <T variant="label" tone="muted" style={{ marginTop: space(4) }}>Свободное время</T>
        <View style={styles.slots}>
          {slots.map((s) => {
            const active = s.from_time === slot;
            return (
              <Pressable
                key={s.from_time}
                onPress={() => setSlot(s.from_time)}
                style={[styles.slot, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <T variant="small" style={{ color: active ? colors.white : colors.ink, fontFamily: font.semibold }}>
                  {s.from_time}
                </T>
              </Pressable>
            );
          })}
        </View>

        {!slotsQuery.isLoading && slots.length === 0 ? (
          <Notice text="На эту дату свободных окон нет. Выберите другой день." tone="wheat" />
        ) : (
          <Row gap={2} style={{ marginTop: space(3) }}>
            <Clock size={13} color={colors.muted} strokeWidth={1.8} />
            <T variant="caption" tone="muted">Слот занимается сразу после подтверждения</T>
          </Row>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space(4)) }]}>
        <Button
          title="Перенести"
          disabled={!selectedDate || !slot}
          loading={mutation.isPending}
          onPress={() => void confirm()}
          style={{ flex: 1 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space(4), paddingVertical: space(2) },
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
  icon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  date: {
    width: 58,
    paddingVertical: space(2.5),
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: space(2), marginTop: space(3) },
  slot: {
    paddingVertical: space(2.5),
    paddingHorizontal: space(4),
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space(5),
    paddingTop: space(3),
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
