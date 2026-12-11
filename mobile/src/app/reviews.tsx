import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft, MessageSquare, Star } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { useClinics, useReviews } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { EmptyState, ErrorView, LoadingView, Row, Screen, T } from "@/components/ui";
import { colors, space } from "@/theme";

export default function ReviewsScreen() {
  const router = useRouter();
  const branchId = useSession((s) => s.activeBranchId);
  const clinics = useClinics().data?.clinics || [];
  const query = useReviews(branchId);
  const reviews = query.data?.reviews || [];
  const clinic = clinics.find((c) => c.id === branchId);

  return (
    <Screen>
      <Row gap={3} style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="h1">Отзывы</T>
      </Row>
      <T variant="small" tone="muted" style={{ marginTop: space(2) }}>
        {clinic?.name || "Клиника"}
      </T>

      {query.isLoading ? <LoadingView label="Загружаем отзывы" /> : null}
      {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

      <View style={{ marginTop: space(4) }}>
        {reviews.map((review) => (
          <View key={review.id} style={styles.row}>
            <Row justify="space-between">
              <T variant="body" style={{ fontFamily: "Manrope_600SemiBold" }}>{review.client_name}</T>
              <Row gap={1}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={13}
                    color={i < review.stars ? colors.wheatInk : colors.line}
                    fill={i < review.stars ? colors.wheat : "transparent"}
                    strokeWidth={1.4}
                  />
                ))}
              </Row>
            </Row>
            <T variant="small" tone="soft" style={{ marginTop: space(2), lineHeight: 21 }}>
              {review.review}
            </T>
            <T variant="caption" tone="muted" style={{ marginTop: space(2) }}>{formatDate(review.date)}</T>
          </View>
        ))}
      </View>

      {!query.isLoading && reviews.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Отзывов пока нет" description="Отзывы пациентов появятся здесь." />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: space(4),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
});
