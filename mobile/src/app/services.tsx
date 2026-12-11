import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics, useServices } from "@/lib/hooks";
import { durationLabel, money } from "@/lib/format";
import { EmptyState, ErrorView, LoadingView, Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function ServicesScreen() {
  const router = useRouter();
  const activeBranchId = useSession((s) => s.activeBranchId);
  const setActiveBranch = useSession((s) => s.setActiveBranch);
  const clinicsQuery = useClinics();
  const query = useServices(activeBranchId);

  const clinics = clinicsQuery.data?.clinics || [];
  const categories = query.data?.categories || [];
  const services = query.data?.services || [];

  return (
    <Screen>
      <Row gap={3} style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="h1">Услуги и цены</T>
      </Row>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {clinics.map((clinic) => {
          const selected = clinic.id === activeBranchId;
          return (
            <Pressable key={clinic.id} onPress={() => setActiveBranch(clinic.id)} style={styles.tab}>
              <T variant="small" style={{ fontFamily: "Manrope_600SemiBold", color: selected ? colors.ink : colors.muted }}>
                {clinic.name}
              </T>
              <View style={[styles.underline, selected && { backgroundColor: colors.primary }]} />
            </Pressable>
          );
        })}
      </ScrollView>

      {query.isLoading ? <LoadingView label="Загружаем услуги" /> : null}
      {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

      {categories.map((category) => {
        const items = services.filter((s) => s.cat_id === category.id);
        if (!items.length) return null;
        return (
          <View key={category.id} style={{ marginTop: space(5) }}>
            <T variant="label" tone="muted">{category.name}</T>
            <View style={{ marginTop: space(2) }}>
              {items.map((service) => (
                <Pressable
                  key={service.id}
                  onPress={() => router.push("/(patient)/booking")}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
                >
                  <View style={{ flex: 1 }}>
                    <T variant="body">{service.name}</T>
                    <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{durationLabel(service.duration)}</T>
                  </View>
                  <T variant="small" style={{ fontFamily: "Manrope_600SemiBold" }}>{money(service.cost)}</T>
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}

      {!query.isLoading && services.length === 0 ? (
        <EmptyState icon={ChevronLeft} title="Услуги не найдены" description="Для этой клиники не настроена онлайн-запись." />
      ) : null}

      <T variant="caption" tone="muted" style={{ marginTop: space(6), lineHeight: 17 }}>
        Цены указаны по данным клиники. Точную стоимость уточняйте на приёме.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { gap: space(6), paddingTop: space(5) },
  tab: { paddingBottom: space(2), alignItems: "center" },
  underline: { height: 2, width: "100%", backgroundColor: "transparent", marginTop: space(2) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
