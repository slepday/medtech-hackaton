import { useEffect, useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowRight, Check, ChevronLeft, Clock, Search, Star } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics, useCreateAppointment, useServices, useSlots, useStaff } from "@/lib/hooks";
import { dayLabel, durationLabel, formatDate, money, weekday } from "@/lib/format";
import { preparationFor } from "@/lib/preparation";
import { Avatar, Badge, Button, Chip, EmptyState, ErrorView, LoadingView, Notice, Row, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export default function BookingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ serviceId?: string; masterId?: string; branchId?: string }>();
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);

  const initialService = params.serviceId ? Number(params.serviceId) : null;
  const initialDoctor = params.masterId ? Number(params.masterId) : null;

  const [step, setStep] = useState(initialService ? 2 : 1);
  const [branchId, setBranchId] = useState<number | null>(params.branchId ? Number(params.branchId) : activeBranchId);
  const [serviceId, setServiceId] = useState<number | null>(initialService);
  const [doctorId, setDoctorId] = useState<number | null>(initialDoctor);
  const [date, setDate] = useState<string | undefined>();
  const [slot, setSlot] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const clinicsQuery = useClinics();
  const servicesQuery = useServices(branchId);
  const staffQuery = useStaff(branchId, serviceId ? [serviceId] : []);
  const slotsQuery = useSlots(branchId, doctorId, serviceId ? [serviceId] : [], date);
  const createMutation = useCreateAppointment();

  const clinics = clinicsQuery.data?.clinics || [];
  const services = servicesQuery.data?.services || [];
  const categories = servicesQuery.data?.categories || [];
  const staff = staffQuery.data?.staff || [];
  const service = services.find((s) => s.id === serviceId) || null;
  const doctor = staff.find((s) => s.id === doctorId) || null;
  const selectedDate = date || slotsQuery.data?.date || undefined;
  const slots = slotsQuery.data?.slots || [];
  const dateOptions = slotsQuery.data?.available_dates || (selectedDate ? [selectedDate] : []);

  useEffect(() => {
    if (branchId) setActiveBranch(branchId);
  }, [branchId, setActiveBranch]);

  useEffect(() => {
    setSlot(null);
    setDate(undefined);
  }, [doctorId, serviceId]);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .map((cat) => ({
        cat,
        items: services.filter((s) => s.cat_id === cat.id && (!q || s.name.toLowerCase().includes(q))),
      }))
      .filter((g) => g.items.length);
  }, [categories, services, search]);

  const canNext = step === 1 ? Boolean(serviceId) : step === 2 ? Boolean(doctorId && slot && selectedDate) : true;

  async function confirm() {
    if (!branchId || !doctorId || !serviceId || !selectedDate || !slot) return;
    try {
      const result = await createMutation.mutateAsync({
        branchId,
        masterId: doctorId,
        serviceIds: [serviceId],
        day: selectedDate,
        timeFrom: slot,
      });
      const duplicate = (result.appointment as any)?.duplicate;
      if (Platform.OS === "web") {
        router.replace("/(patient)/(tabs)/appointments");
        return;
      }
      Alert.alert(
        duplicate ? "Запись уже есть" : "Вы записаны",
        `${dayLabel(selectedDate)}, ${slot}\n${doctor?.fullname || ""}\n${service?.name || ""}`,
        [{ text: "Мои записи", onPress: () => router.replace("/(patient)/(tabs)/appointments") }],
      );
    } catch (error: any) {
      if (Platform.OS === "web") return;
      Alert.alert("Не удалось записаться", error.message || "Попробуйте другое время");
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <Row justify="space-between" style={styles.header}>
        <Pressable onPress={() => (step > 1 ? setStep(step - 1) : router.back())} style={styles.back}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <T variant="h3">Новая запись</T>
          <T variant="caption" tone="muted">Шаг {step} из 3</T>
        </View>
        <View style={{ width: 44 }} />
      </Row>

      <View style={styles.progress}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.progressBar, i <= step && { backgroundColor: colors.primary }]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: space(5), paddingBottom: space(32) }} showsVerticalScrollIndicator={false}>
        {step === 1 ? (
          <>
            <T variant="h1">Выберите услугу</T>
            <View style={styles.searchWrap}>
              <Search size={18} color={colors.muted} strokeWidth={1.8} />
              <TextInput
                style={styles.searchInput}
                placeholder="Поиск услуги"
                placeholderTextColor={colors.faint}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clinicTabs}>
              {clinics.map((clinic) => {
                const selected = clinic.id === branchId;
                return (
                  <Pressable
                    key={clinic.id}
                    onPress={() => {
                      setBranchId(clinic.id);
                      setServiceId(null);
                      setDoctorId(null);
                    }}
                    style={styles.clinicTab}
                  >
                    <T variant="small" style={{ fontFamily: "Manrope_600SemiBold", color: selected ? colors.ink : colors.muted }}>
                      {clinic.name}
                    </T>
                    <View style={[styles.clinicUnderline, selected && { backgroundColor: colors.primary }]} />
                  </Pressable>
                );
              })}
            </ScrollView>

            {servicesQuery.isLoading ? <LoadingView label="Загружаем услуги" /> : null}
            {servicesQuery.isError ? (
              <ErrorView message={(servicesQuery.error as Error).message} onRetry={() => void servicesQuery.refetch()} />
            ) : null}

            {grouped.map((group) => (
              <View key={group.cat.id} style={{ marginBottom: space(6) }}>
                <T variant="label" tone="muted">{group.cat.name}</T>
                <View style={{ marginTop: space(3), gap: space(2) }}>
                  {group.items.map((item) => {
                    const selected = item.id === serviceId;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          setServiceId(item.id);
                          setDoctorId(null);
                        }}
                        style={[styles.service, selected && styles.serviceSelected]}
                      >
                        <View style={{ flex: 1 }}>
                          <T variant="body" style={{ fontFamily: "Manrope_600SemiBold" }}>{item.name}</T>
                          <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{durationLabel(item.duration)}</T>
                        </View>
                        <T variant="small" style={{ fontFamily: "Manrope_600SemiBold" }}>{money(item.cost)}</T>
                        <View style={[styles.radio, selected && styles.radioActive]}>
                          {selected ? <Check size={12} color={colors.white} strokeWidth={3} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {!servicesQuery.isLoading && grouped.length === 0 ? (
              <EmptyState icon={Clock} title="Нет доступных услуг" description="Для этой клиники не настроена онлайн-запись." />
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <T variant="h1">Врач и время</T>
            <T variant="small" tone="muted" style={{ marginTop: space(2) }}>
              {service?.name} · {durationLabel(service?.duration || 0)}
            </T>

            {staffQuery.isLoading ? <LoadingView label="Ищем врачей" /> : null}
            {staffQuery.isError ? (
              <ErrorView message={(staffQuery.error as Error).message} onRetry={() => void staffQuery.refetch()} />
            ) : null}

            <View style={{ gap: space(2), marginTop: space(4) }}>
              {staff.map((item) => {
                const selected = item.id === doctorId;
                return (
                  <Pressable key={item.id} onPress={() => setDoctorId(item.id)} style={[styles.service, selected && styles.serviceSelected]}>
                    <Avatar name={item.fullname} size={44} tone="pink" />
                    <View style={{ flex: 1 }}>
                      <T variant="h3" style={{ fontSize: 15 }}>{item.fullname}</T>
                      <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{item.position}</T>
                      {item.rating ? (
                        <Row gap={1} style={{ marginTop: space(1) }}>
                          <Star size={12} color={colors.wheatInk} fill={colors.wheat} strokeWidth={0} />
                          <T variant="caption" tone="muted">{item.rating} · {item.reviews_count} отзывов</T>
                        </Row>
                      ) : null}
                    </View>
                    <View style={[styles.radio, selected && styles.radioActive]}>
                      {selected ? <Check size={13} color={colors.white} strokeWidth={3} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {doctorId ? (
              <>
                <T variant="label" tone="muted" style={{ marginTop: space(6) }}>Дата</T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2), paddingVertical: space(3) }}>
                  {dateOptions.map((iso) => {
                    const active = iso === selectedDate;
                    return (
                      <Pressable
                        key={iso}
                        onPress={() => setDate(iso)}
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
                {slotsQuery.isLoading ? <LoadingView label="Проверяем слоты" /> : null}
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
                  <Notice text="На этот день свободных окон нет. Выберите другую дату." tone="wheat" />
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <T variant="h1">Проверьте запись</T>
            <View style={styles.summary}>
              <T variant="h2">{selectedDate ? dayLabel(selectedDate) : "—"}, {slot}</T>
              <T variant="small" tone="soft" style={{ marginTop: space(1) }}>
                {doctor?.fullname} · {doctor?.position}
              </T>
              <View style={{ height: 1, backgroundColor: colors.line, marginVertical: space(4) }} />
              <SummaryRow label="Клиника" value={clinics.find((c) => c.id === branchId)?.name || "—"} />
              <SummaryRow label="Услуга" value={service?.name || "—"} />
              <SummaryRow label="Длительность" value={durationLabel(service?.duration || 0)} />
              <SummaryRow label="Стоимость" value={money(service?.cost || 0)} strong />
            </View>

            {(() => {
              const prep = preparationFor(service ? [service.name] : []);
              if (!prep) return null;
              return (
                <View style={styles.prep}>
                  <T variant="h3" style={{ fontSize: 15 }}>{prep.title}</T>
                  {prep.items.map((line, i) => (
                    <T key={i} variant="caption" tone="muted" style={{ marginTop: space(1.5), lineHeight: 17 }}>
                      • {line}
                    </T>
                  ))}
                </View>
              );
            })()}

            <View style={{ marginTop: space(4) }}>
              <Notice text="Оплата на приёме. Онлайн-оплата WebKassa/Kaspi не подключена: нужен мерчант-доступ клиники." tone="sky" />
            </View>

            {createMutation.isError ? (
              <View style={{ marginTop: space(3) }}>
                <Notice text={(createMutation.error as Error).message} tone="danger" />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space(4)) }]}>
        {step > 1 && service ? (
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted" numberOfLines={1}>{service.name}</T>
            <T variant="h3">{money(service.cost)}</T>
          </View>
        ) : null}
        <Button
          title={step === 3 ? "Подтвердить" : "Далее"}
          icon={step === 3 ? Check : ArrowRight}
          disabled={!canNext}
          loading={createMutation.isPending}
          onPress={() => (step === 3 ? void confirm() : setStep(step + 1))}
          style={{ flex: step > 1 ? 0 : 1, minWidth: 150 }}
        />
      </View>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Row justify="space-between" style={{ paddingVertical: space(1.5) }}>
      <T variant="small" tone="muted">{label}</T>
      <T variant="small" style={{ fontFamily: strong ? font.bold : font.semibold, maxWidth: "62%", textAlign: "right" }}>
        {value}
      </T>
    </Row>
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
  progress: { flexDirection: "row", gap: space(1.5), paddingHorizontal: space(5) },
  progressBar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.line },
  searchWrap: {
    marginTop: space(4),
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: space(4),
  },
  searchInput: { flex: 1, fontFamily: font.medium, fontSize: 15, color: colors.ink, paddingVertical: space(2) },
  clinicTabs: { gap: space(6), paddingVertical: space(4) },
  clinicTab: { paddingBottom: space(2), alignItems: "center" },
  clinicUnderline: { height: 2, width: "100%", backgroundColor: "transparent", marginTop: space(2) },
  service: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  serviceSelected: { backgroundColor: colors.primarySoft },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  date: {
    width: 58,
    paddingVertical: space(2.5),
    alignItems: "center",
    borderRadius: radius.sm,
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
  prep: {
    marginTop: space(4),
    padding: space(4),
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceWarm,
  },
  summary: {
    marginTop: space(5),
    paddingVertical: space(4),
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingHorizontal: space(5),
    paddingTop: space(3),
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
