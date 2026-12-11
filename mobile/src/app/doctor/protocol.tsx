import { useEffect, useMemo, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useDoctorRecord, usePatientCard, useSaveProtocol, useTemplate, useUpdateProtocol } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { Badge, Button, Card, ErrorView, LoadingView, Notice, Row, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export default function ProtocolScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { patientId, branchId, appointmentId, templateId, recordId } = useLocalSearchParams<{
    patientId: string;
    branchId: string;
    appointmentId?: string;
    templateId: string;
    recordId?: string;
  }>();
  const user = useSession((s) => s.user);

  const templateQuery = useTemplate(templateId || null);
  const patientQuery = usePatientCard(Number(patientId), Number(branchId));
  const saveMutation = useSaveProtocol();
  const updateMutation = useUpdateProtocol();
  const recordQuery = useDoctorRecord(recordId ? Number(recordId) : null);

  const template = templateQuery.data?.template;
  const patient = patientQuery.data?.patient;
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const payload = recordQuery.data?.record?.payload;
    if (payload) setValues(payload);
  }, [recordQuery.data]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filled = useMemo(
    () => (template?.sections || []).filter((s) => String(values[s.key] || "").trim()).length,
    [template, values],
  );

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function save() {
    if (!template) return;
    const next: Record<string, string> = {};
    for (const section of template.sections) {
      if (section.required && !String(values[section.key] || "").trim()) next[section.key] = "Обязательное поле";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      if (Platform.OS !== "web") Alert.alert("Заполните обязательные поля");
      return;
    }
    try {
      const result = recordId
        ? await updateMutation.mutateAsync({
            id: Number(recordId),
            templateId: template.id,
            title: recordQuery.data?.record?.title || `${template.name} — ${patient?.fio || "пациент"}`,
            payload: values,
          })
        : await saveMutation.mutateAsync({
            patientId: Number(patientId),
            branchId: Number(branchId),
            appointmentId: appointmentId ? Number(appointmentId) : null,
            templateId: template.id,
            title: `${template.name} — ${patient?.fio || "пациент"}`,
            payload: values,
          });
      if (Platform.OS === "web") {
        router.back();
        return;
      }
      Alert.alert(recordId ? "Протокол обновлён" : "Протокол сохранён", result.note, [{ text: "К карточке", onPress: () => router.back() }]);
    } catch (error: any) {
      if (Platform.OS !== "web") Alert.alert("Не удалось сохранить", error.message);
    }
  }

  if (templateQuery.isLoading) {
    return (
      <SafeAreaView style={styles.root}>
        <LoadingView label="Открываем шаблон" />
      </SafeAreaView>
    );
  }
  if (templateQuery.isError || !template) {
    return (
      <SafeAreaView style={styles.root}>
        <ErrorView message={(templateQuery.error as Error)?.message || "Шаблон не найден"} onRetry={() => void templateQuery.refetch()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <T variant="caption" tone="muted">{template.specialty}</T>
          <T variant="h2" style={{ marginTop: 2 }}>{recordId ? "Редактирование протокола" : template.name}</T>
        </View>
        <Badge label={`${filled}/${template.sections.length}`} tone="primary" />
      </View>

      <ScrollView contentContainerStyle={{ padding: space(5), paddingBottom: space(28) }} keyboardShouldPersistTaps="handled">
        <Card>
          <Row justify="space-between">
            <View style={{ flex: 1 }}>
              <T variant="h3" style={{ fontSize: 15 }}>{patient?.fio || "Пациент"}</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                ИИН {patient?.iin || "—"} · врач {user?.fullname}
              </T>
            </View>
          </Row>
        </Card>

        <View style={{ gap: space(4), marginTop: space(5) }}>
          {template.sections.map((section) => (
            <View key={section.key}>
              <Row gap={1}>
                <T variant="small" tone="soft">{section.label}</T>
                {section.required ? <T variant="small" tone="primary">*</T> : null}
              </Row>
              <TextInput
                style={[styles.input, section.type === "textarea" && styles.textarea, errors[section.key] ? { borderColor: colors.danger } : null]}
                multiline={section.type === "textarea"}
                textAlignVertical={section.type === "textarea" ? "top" : "center"}
                placeholder={section.placeholder || "Заполните поле"}
                placeholderTextColor={colors.faint}
                value={values[section.key] || ""}
                onChangeText={(v) => setValue(section.key, v)}
              />
              {errors[section.key] ? (
                <T variant="caption" tone="danger" style={{ marginTop: space(1) }}>{errors[section.key]}</T>
              ) : null}
            </View>
          ))}
        </View>

        <View style={{ marginTop: space(5) }}>
          <Notice text="Протокол сохраняется локально: в API MyDoc метода записи протокола нет. Это согласовано с организатором." tone="wheat" />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space(4)) }]}>
        <Button title="Отмена" variant="ghost" compact onPress={() => router.back()} style={{ flex: 1 }} />
        <Button title="Сохранить" icon={Check} loading={saveMutation.isPending || updateMutation.isPending} onPress={() => void save()} style={{ flex: 2 }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space(3),
    paddingHorizontal: space(5),
    paddingVertical: space(3),
  },
  input: {
    marginTop: space(2),
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: space(4),
    paddingVertical: space(3),
    fontFamily: font.medium,
    fontSize: 15,
    color: colors.ink,
  },
  textarea: { minHeight: 104, lineHeight: 21 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: space(2),
    paddingHorizontal: space(5),
    paddingTop: space(3),
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
