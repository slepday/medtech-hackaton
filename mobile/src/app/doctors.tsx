import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, Star } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics, useStaff } from "@/lib/hooks";
import { Avatar, EmptyState, ErrorView, LoadingView, Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function DoctorsScreen() {
  const router = useRouter();
  const branchId = useSession((s) => s.activeBranchId);
  const clinics = useClinics().data?.clinics || [];
  const query = useStaff(branchId, []);
  const staff = query.data?.staff || [];
  const clinic = clinics.find((c) => c.id === branchId);

  return (
    <Screen>
      <Row gap={3} style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="h1">Врачи</T>
      </Row>
      <T variant="small" tone="muted" style={{ marginTop: space(2) }}>
        {clinic?.name || "Клиника"}
      </T>

      {query.isLoading ? <LoadingView label="Загружаем врачей" /> : null}
      {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

      <View style={{ marginTop: space(4) }}>
        {staff.map((doctor) => (
          <Pressable
            key={doctor.id}
            onPress={() => router.push("/(patient)/booking")}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
          >
            <Avatar name={doctor.fullname} size={48} tone="pink" />
            <View style={{ flex: 1 }}>
              <T variant="body" style={{ fontFamily: "Manrope_600SemiBold" }}>{doctor.fullname}</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{doctor.position}</T>
              {doctor.rating ? (
                <Row gap={1} style={{ marginTop: space(1) }}>
                  <Star size={12} color={colors.wheatInk} fill={colors.wheat} strokeWidth={0} />
                  <T variant="caption" tone="muted">{doctor.rating} · {doctor.reviews_count} отзывов</T>
                </Row>
              ) : null}
            </View>
            <T variant="small" tone="primary">Записаться</T>
          </Pressable>
        ))}
      </View>

      {!query.isLoading && staff.length === 0 ? (
        <EmptyState icon={Star} title="Врачи не найдены" description="Для этой клиники не настроен список специалистов." />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
