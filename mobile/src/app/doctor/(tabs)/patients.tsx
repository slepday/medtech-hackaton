import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Search, Users } from "lucide-react-native";
import { useDoctorPatients } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { Avatar, Card, EmptyState, ErrorView, LoadingView, Row, Screen, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export default function DoctorPatients() {
  const router = useRouter();
  const branchId = useSession((s) => s.activeBranchId);
  const [search, setSearch] = useState("");
  const query = useDoctorPatients(branchId, search);
  const patients = query.data?.patients || [];

  return (
    <Screen>
      <T variant="h1" style={{ paddingTop: space(4) }}>Пациенты</T>
      <T variant="small" tone="muted" style={{ marginTop: space(1) }}>
        Карточки в пределах ваших прав
      </T>

      <View style={styles.search}>
        <Search size={18} color={colors.muted} strokeWidth={1.8} />
        <TextInput
          style={styles.input}
          placeholder="ФИО, ИИН или телефон"
          placeholderTextColor={colors.faint}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      <View style={{ gap: space(3), marginTop: space(4) }}>
        {query.isLoading ? <LoadingView /> : null}
        {query.isError ? <ErrorView message={(query.error as Error).message} onRetry={() => void query.refetch()} /> : null}

        {patients.map((patient) => (
          <Pressable
            key={patient.id}
            onPress={() => router.push({ pathname: "/doctor/patient/[id]", params: { id: String(patient.id) } })}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
          >
            <Avatar name={patient.fio} />
            <View style={{ flex: 1 }}>
              <T variant="h3" style={{ fontSize: 15 }}>{patient.fio}</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{patient.phone}</T>
              <T variant="caption" tone="muted">ИИН {patient.iin}</T>
            </View>
            <ChevronRight size={18} color={colors.faint} strokeWidth={1.8} />
          </Pressable>
        ))}

        {!query.isLoading && patients.length === 0 ? (
          <Card>
            <EmptyState icon={Users} title="Пациенты не найдены" description="Уточните запрос или выберите другую клинику." />
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    marginTop: space(4),
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space(4),
    minHeight: 50,
  },
  input: { flex: 1, fontFamily: font.medium, fontSize: 15, color: colors.ink, paddingVertical: space(2) },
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
});
