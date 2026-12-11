import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Appointment,
  BonusInfo,
  Category,
  Clinic,
  Doctor,
  PatientCard,
  PatientSummary,
  Payment,
  RecordItem,
  Review,
  Service,
  SlotsResponse,
  Template,
  Visit,
} from "./types";

export function useClinics() {
  return useQuery({
    queryKey: ["clinics"],
    queryFn: () => api<{ clinics: Clinic[] }>("/api/clinics"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useServices(branchId: number | null) {
  return useQuery({
    queryKey: ["services", branchId],
    queryFn: () => api<{ services: Service[]; categories: Category[] }>(`/api/clinics/${branchId}/services`),
    enabled: Boolean(branchId),
  });
}

export function useStaff(branchId: number | null, serviceIds: number[]) {
  return useQuery({
    queryKey: ["staff", branchId, serviceIds],
    queryFn: () =>
      api<{ staff: Doctor[] }>(`/api/clinics/${branchId}/staff`, { query: { serviceIds: serviceIds.join(",") } }),
    enabled: Boolean(branchId),
  });
}

export function useSlots(branchId: number | null, staffId: number | null, serviceIds: number[], date?: string) {
  return useQuery({
    queryKey: ["slots", branchId, staffId, serviceIds, date],
    queryFn: () =>
      api<SlotsResponse>(`/api/clinics/${branchId}/slots`, {
        query: { staffId, serviceIds: serviceIds.join(","), date },
      }),
    enabled: Boolean(branchId && staffId && serviceIds.length),
  });
}

export function useMyAppointments(branchId?: number | null) {
  return useQuery({
    queryKey: ["appointments", branchId],
    queryFn: () =>
      api<{ appointments: Appointment[] }>("/api/patient/appointments", {
        query: { branchId: branchId || undefined },
      }),
  });
}

export function useCreateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { branchId: number; masterId: number; serviceIds: number[]; day: string; timeFrom: string }) =>
      api<{ appointment: { id: number; duplicate?: boolean } }>("/api/patient/appointments", {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["slots"] });
    },
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, branchId }: { id: number; branchId?: number }) =>
      api(`/api/patient/appointments/${id}`, {
        method: "DELETE",
        query: { branchId, reason: "Отменено пациентом в приложении" },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["slots"] });
    },
  });
}

export function useRescheduleAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; day: string; timeFrom: string; masterId: number; serviceIds: number[] }) =>
      api<{ appointment: unknown }>(`/api/patient/appointments/${input.id}`, {
        method: "PATCH",
        body: {
          day: input.day,
          timeFrom: input.timeFrom,
          masterId: input.masterId,
          serviceIds: input.serviceIds,
        },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["appointments"] });
      void qc.invalidateQueries({ queryKey: ["slots"] });
    },
  });
}

export function useRecords(branchId?: number | null, type?: string) {
  return useQuery({
    queryKey: ["records", branchId, type],
    queryFn: () =>
      api<{ records: RecordItem[] }>("/api/patient/records", {
        query: { branchId: branchId || undefined, type: type || undefined },
      }),
  });
}

export function useRecord(id: number) {
  return useQuery({
    queryKey: ["record", id],
    queryFn: () => api<{ record: RecordItem }>(`/api/patient/records/${id}`),
    enabled: Boolean(id),
  });
}

export function useVisits(branchId?: number | null) {
  return useQuery({
    queryKey: ["visits", branchId],
    queryFn: () =>
      api<{ visits: Visit[] }>("/api/patient/visits", { query: { branchId: branchId || undefined } }),
  });
}

export function useVisit(id: number) {
  return useQuery({
    queryKey: ["visit", id],
    queryFn: () => api<{ visit: Visit }>(`/api/patient/visits/${id}`),
    enabled: Boolean(id),
  });
}

export function useReviews(branchId: number | null) {
  return useQuery({
    queryKey: ["reviews", branchId],
    queryFn: () => api<{ reviews: Review[] }>(`/api/clinics/${branchId}/reviews`),
    enabled: Boolean(branchId),
  });
}

export function useBonuses(branchId: number | null) {
  return useQuery({
    queryKey: ["bonuses", branchId],
    queryFn: () => api<BonusInfo>("/api/patient/bonuses", { query: { branchId } }),
    enabled: Boolean(branchId),
  });
}

export function usePayments(branchId: number | null) {
  return useQuery({
    queryKey: ["payments", branchId],
    queryFn: () => api<{ payments: Payment[] }>("/api/patient/payments", { query: { branchId } }),
    enabled: Boolean(branchId),
  });
}

export function useDoctorSchedule(branchId: number | null, date: string) {
  return useQuery({
    queryKey: ["doctor-schedule", branchId, date],
    queryFn: () =>
      api<{ appointments: Appointment[] }>("/api/doctor/schedule", { query: { branchId, date } }),
    enabled: Boolean(branchId),
  });
}

export function useDoctorPatients(branchId: number | null, search: string) {
  return useQuery({
    queryKey: ["doctor-patients", branchId, search],
    queryFn: () =>
      api<{ patients: PatientSummary[] }>("/api/doctor/patients", {
        query: { branchId, q: search || undefined },
      }),
    enabled: Boolean(branchId),
  });
}

export function usePatientCard(patientId: number | null, branchId: number | null) {
  return useQuery({
    queryKey: ["patient-card", patientId, branchId],
    queryFn: () => api<PatientCard>(`/api/doctor/patients/${patientId}`, { query: { branchId: branchId || undefined } }),
    enabled: Boolean(patientId),
  });
}

export function useTemplates(branchId: number | null) {
  return useQuery({
    queryKey: ["templates", branchId],
    queryFn: () => api<{ templates: Template[] }>("/api/doctor/templates", { query: { branchId } }),
  });
}

export function useDoctorRecord(id: number | null) {
  return useQuery({
    queryKey: ["doctor-record", id],
    queryFn: () => api<{ record: RecordItem }>(`/api/doctor/records/${id}`),
    enabled: Boolean(id),
  });
}

export function useUpdateProtocol() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; templateId: string; title: string; payload: Record<string, string> }) =>
      api<{ record: RecordItem; note: string }>(`/api/doctor/protocols/${input.id}`, {
        method: "PUT",
        body: { templateId: input.templateId, title: input.title, payload: input.payload },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["patient-card"] });
      void qc.invalidateQueries({ queryKey: ["records"] });
      void qc.invalidateQueries({ queryKey: ["doctor-record"] });
    },
  });
}

export function useTemplate(id: string | null) {
  return useQuery({
    queryKey: ["template", id],
    queryFn: () => api<{ template: Template }>(`/api/doctor/templates/${id}`),
    enabled: Boolean(id),
  });
}

export function useSaveProtocol() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      patientId: number;
      branchId: number;
      appointmentId?: number | null;
      templateId: string;
      title: string;
      payload: Record<string, string>;
    }) =>
      api<{ record: RecordItem; note: string }>("/api/doctor/protocols", { method: "POST", body: input }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["patient-card"] });
      void qc.invalidateQueries({ queryKey: ["records"] });
    },
  });
}
