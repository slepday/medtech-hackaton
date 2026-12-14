import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Linking, Pressable as RNPressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronDown, ChevronLeft, ChevronUp, FilePlus2, Stethoscope } from "lucide-react-native";
import { usePatientCard, useTemplates } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { dayLabel, formatDate } from "@/lib/format";
import { Avatar, Badge, Button, Card, Divider, EmptyState, ErrorView, LoadingView, Notice, Row, Screen, Segmented, T } from "@/components/ui";
import { colors, radius, space } from "@/theme";

export default function DoctorPatientCard() {
  const router = useRouter();
  const { id, appointmentId } = useLocalSearchParams<{ id: string; appointmentId?: string }>();
  const branchId = useSession((s) => s.activeBranchId);
  const [tab, setTab] = useState<"history" | "docs">("history");
  const [openVisit, setOpenVisit] = useState<number | null>(null);
  const [openRecord, setOpenRecord] = useState<number | null>(null);

  const query = usePatientCard(Number(id), branchId);
  const templatesQuery = useTemplates(branchId);

  if (query.isLoading) {
    return (
      <Screen>
        <LoadingView label="Открываем карточку" />
      </Screen>
    );
  }
  if (query.isError || !query.data?.patient) {
    return (
      <Screen>
        <ErrorView message={(query.error as Error)?.message || "Пациент не найден"} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const card = query.data;
  const patient = card.patient!;
  const templates = templatesQuery.data?.templates || [];

  const lastProtocol = card.records.find((r) => r.type === "protocol" && r.payload);
  const fieldFromVisit = (visit: (typeof card.visits)[number], keys: string[]) => {
    for (const group of visit.groups || []) {
      for (const field of group.fields) {
        const label = (field.label || "").toLowerCase();
        const value = String(field.value || "").trim();
        if (value && keys.some((k) => label.includes(k))) return value;
      }
    }
    return "";
  };
  // ищем по всем приёмам из МИС: у последнего визита может не быть диагноза,
  // а у предыдущего — быть (например, УЗИ после консультации)
  const findVisitField = (keys: string[]) => {
    for (const visit of card.visits) {
      const value = fieldFromVisit(visit, keys);
      if (value) return { value, date: visit.date };
    }
    return null;
  };
  const diagnosisFromVisit = findVisitField(["диагноз", "заключен"]);
  const treatmentFromVisit = findVisitField(["лечен", "назнач", "рекоменд"]);
  const diagnosis =
    (lastProtocol?.payload?.diagnosis as string) ||
    (lastProtocol?.payload?.conclusion as string) ||
    diagnosisFromVisit?.value ||
    "";
  const prescriptions =
    (lastProtocol?.payload?.prescriptions as string) ||
    (lastProtocol?.payload?.recommendations as string) ||
    treatmentFromVisit?.value ||
    "";
  const lastDate =
    lastProtocol?.date || diagnosisFromVisit?.date || treatmentFromVisit?.date || card.visits[0]?.date;

  function openProtocol(templateId: string) {
    router.push({
      pathname: "/doctor/protocol",
      params: {
        patientId: String(patient.id),
        branchId: String(branchId || ""),
        appointmentId: appointmentId || "",
        templateId,
      },
    });
  }

  return (
    <Screen>
      <Row justify="space-between" style={{ paddingTop: space(4) }}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <ChevronLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <T variant="caption" tone="muted">Карточка пациента</T>
      </Row>

      <Card style={{ marginTop: space(4) }}>
        <Row gap={3}>
          <Avatar name={patient.fio} size={52} tone="sky" />
          <View style={{ flex: 1 }}>
            <T variant="h3">{patient.fio}</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
              {patient.dob ? `${formatDate(patient.dob)} · ` : ""}{patient.sex === 0 ? "жен" : "муж"}
            </T>
          </View>
        </Row>
        <Divider />
        <Row justify="space-between" style={{ paddingVertical: space(1) }}>
          <T variant="small" tone="muted">ИИН</T>
          <T variant="small">{patient.iin || "—"}</T>
        </Row>
        <RNPressable
          onPress={() => Linking.openURL(`tel:${patient.phone.replace(/[^\d+]/g, "")}`)}
          style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: space(1) }}
        >
          <T variant="small" tone="muted">Телефон</T>
          <T variant="small" tone="primary">{patient.phone}</T>
        </RNPressable>
        <Row justify="space-between" style={{ paddingVertical: space(1) }}>
          <T variant="small" tone="muted">Адрес</T>
          <T variant="small" style={{ maxWidth: "62%", textAlign: "right" }}>{patient.address || "—"}</T>
        </Row>
      </Card>

      <View style={styles.summary}>
        <T variant="label" tone="muted">Перед приёмом</T>
        {lastDate ? (
          <T variant="caption" tone="muted" style={{ marginTop: space(2) }}>
            Последний документ: {formatDate(lastDate)}
          </T>
        ) : null}
        {diagnosis ? (
          <View style={{ marginTop: space(3) }}>
            <T variant="caption" tone="muted">Диагноз</T>
            <T variant="small" numberOfLines={2} style={{ marginTop: 2 }}>{diagnosis}</T>
          </View>
        ) : null}
        {prescriptions ? (
          <View style={{ marginTop: space(3) }}>
            <T variant="caption" tone="muted">Назначения</T>
            <T variant="small" numberOfLines={3} style={{ marginTop: 2 }}>{prescriptions}</T>
          </View>
        ) : null}
        {!diagnosis && !prescriptions ? (
          <T variant="small" tone="muted" style={{ marginTop: space(2) }}>Сохранённых протоколов пока нет</T>
        ) : null}
      </View>

      <T variant="h2" style={{ marginTop: space(6), marginBottom: space(2) }}>Новый протокол</T>
      <T variant="caption" tone="muted">Структура полей соответствует шаблону клиники</T>
      <View style={{ gap: space(2), marginTop: space(3) }}>
        {templates.slice(0, 3).map((template) => (
          <Pressable key={template.id} onPress={() => openProtocol(template.id)} style={styles.template}>
            <View style={styles.templateIcon}>
              <FilePlus2 size={18} color={colors.primary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="h3" style={{ fontSize: 15 }}>{template.name}</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                {template.specialty} · {template.sections.length} полей
              </T>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={{ marginTop: space(6) }}>
        <Segmented
          options={[
            { key: "history", label: `История · ${card.visits.length + card.appointments.length}` },
            { key: "docs", label: `Документы · ${card.records.length}` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      <View style={{ gap: space(3), marginTop: space(4) }}>
        {tab === "history" ? (
          <>
            {card.visits.map((visit) => {
              const open = openVisit === visit.id;
              return (
                <Pressable key={`v-${visit.id}`} onPress={() => setOpenVisit(open ? null : visit.id)}>
                  <Card style={open ? { backgroundColor: colors.surfaceWarm } : undefined}>
                    <Row justify="space-between">
                      <View style={{ flex: 1 }}>
                        <T variant="h3" style={{ fontSize: 15 }}>{visit.title}</T>
                        <T variant="caption" tone="muted" style={{ marginTop: 2 }}>{formatDate(visit.date)}</T>
                      </View>
                      {open ? <ChevronUp size={18} color={colors.muted} /> : <ChevronDown size={18} color={colors.muted} />}
                    </Row>
                    {open
                      ? visit.groups.map((group, gi) => (
                          <View key={gi} style={{ marginTop: space(3) }}>
                            <T variant="label" tone="muted">{group.group}</T>
                            {group.fields.map((field, fi) => (
                              <View key={fi} style={{ marginTop: space(2) }}>
                                <T variant="caption" tone="muted">{field.label}</T>
                                <T variant="small" style={{ marginTop: 2, lineHeight: 20 }}>{field.value}</T>
                              </View>
                            ))}
                          </View>
                        ))
                      : null}
                  </Card>
                </Pressable>
              );
            })}

            {card.appointments.map((item) => (
              <Card key={`a-${item.id}`}>
                <Row justify="space-between">
                  <View style={{ flex: 1 }}>
                    <T variant="h3" style={{ fontSize: 15 }}>{item.service_names.join(", ")}</T>
                    <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                      {dayLabel(item.day)}, {item.time_from}–{item.time_to}
                    </T>
                  </View>
                  <Badge label={item.status_label} tone={item.tone} />
                </Row>
              </Card>
            ))}

            {card.visits.length === 0 && card.appointments.length === 0 ? (
              <Card>
                <EmptyState icon={Stethoscope} title="История пуста" description="У пациента ещё не было приёмов в этой клинике." />
              </Card>
            ) : null}
          </>
        ) : (
          <>
            {card.records.map((record) => {
              const open = openRecord === record.id;
              return (
                <Pressable key={record.id} onPress={() => setOpenRecord(open ? null : record.id)}>
                  <Card style={open ? { backgroundColor: colors.surfaceWarm } : undefined}>
                    <Row justify="space-between">
                      <View style={{ flex: 1 }}>
                        <T variant="h3" style={{ fontSize: 15 }}>{record.title}</T>
                        <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                          {formatDate(record.date)} · {record.doctor || "—"}
                        </T>
                      </View>
                      {open ? <ChevronUp size={18} color={colors.muted} /> : <ChevronDown size={18} color={colors.muted} />}
                    </Row>
                    {open && record.payload
                      ? Object.entries(record.payload).map(([key, value]) => (
                          <View key={key} style={{ marginTop: space(2) }}>
                            <T variant="caption" tone="muted">{key}</T>
                            <T variant="small" style={{ marginTop: 2, lineHeight: 20 }}>{String(value)}</T>
                          </View>
                        ))
                      : null}
                    {open && record.type === "protocol" && record.templateId ? (
                      <Button
                        title="Редактировать протокол"
                        variant="secondary"
                        compact
                        onPress={() =>
                          router.push({
                            pathname: "/doctor/protocol",
                            params: {
                              patientId: String(patient.id),
                              branchId: String(branchId || ""),
                              templateId: record.templateId as string,
                              recordId: String(record.id),
                            },
                          })
                        }
                        style={{ marginTop: space(3) }}
                      />
                    ) : null}
                  </Card>
                </Pressable>
              );
            })}
            {card.records.length === 0 ? (
              <Card>
                <EmptyState icon={FilePlus2} title="Документов нет" description="Протоколы появятся после приёма." />
              </Card>
            ) : null}
          </>
        )}
      </View>

      <View style={{ marginTop: space(4) }}>
        <Notice text="Данные ограничены правами врача и клиникой. Доступ проверяется на стороне MyDoc." tone="sky" />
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
  summary: {
    marginTop: space(5),
    paddingVertical: space(4),
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  template: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(3),
    padding: space(3.5),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  templateIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
