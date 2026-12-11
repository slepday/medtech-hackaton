export type Role = "patient" | "doctor";

export type User = {
  id: number;
  phone: string;
  fullname: string;
  iin: string | null;
  roles: Role[];
  patientId: number | null;
  masterIds: Record<string, number>;
  branchIds: number[];
  sessionRole: Role;
};

export type Clinic = {
  id: number;
  name: string;
  short_name: string;
  address: string;
  phone: string;
  demo: boolean;
};

export type Service = {
  id: number;
  cat_id: number;
  branch_id: number;
  name: string;
  cost: number;
  duration: number;
  isonline: number;
};

export type Category = { id: number; branch_id: number; name: string };

export type Doctor = {
  id: number;
  branch_id: number;
  fullname: string;
  position: string;
  photo: string | null;
  rating: number | null;
  reviews_count: number;
  cost?: number | null;
};

export type Slot = { from_time: string; to_time: string };

export type SlotsResponse = {
  date: string | null;
  slots: Slot[];
  available_dates: string[];
};

export type Appointment = {
  id: number;
  branch_id: number;
  patient_id: number;
  patient_name: string | null;
  master_id: number;
  master_name: string | null;
  service_ids: number[];
  service_names: string[];
  day: string;
  time_from: string;
  time_to: string;
  status: string;
  status_label: string;
  tone: "primary" | "success" | "warning" | "danger" | "neutral";
  comment: string;
  total_cost: number;
};

export type Review = {
  id: number;
  client_name: string;
  stars: number;
  date: string;
  review: string;
};

export type Visit = {
  id: number;
  date: string;
  status: number;
  branchId: number;
  title: string;
  groups: { group: string; fields: { label: string; value: string }[] }[];
};

export type RecordItem = {
  id: number;
  patientId: number;
  branchId: number;
  appointmentId: number | null;
  type: "protocol" | "document" | "lab";
  templateId: string | null;
  title: string;
  date: string;
  doctor: string | null;
  payload: Record<string, string> | null;
  file: { name: string; size: string } | null;
};

export type TemplateSection = {
  key: string;
  label: string;
  type: "text" | "textarea";
  required: boolean;
  placeholder?: string;
};

export type Template = {
  id: string;
  name: string;
  specialty: string;
  branch_id: number;
  sections: TemplateSection[];
};

export type PatientSummary = {
  id: number;
  fio: string;
  phone: string;
  iin: string;
  dob: string;
};

export type PatientCard = {
  patient: {
    id: number;
    fio: string;
    iin: string | null;
    phone: string;
    dob: string;
    sex: number;
    address: string | null;
    branch_id: number;
  } | null;
  appointments: Appointment[];
  visits: Visit[];
  records: RecordItem[];
};

export type BonusInfo = {
  balance: number;
  history: { id: number; date: string; title: string; amount: number }[];
  expires_at?: string;
  branch_id: number;
};

export type Payment = {
  id: number;
  date: string;
  title: string;
  amount: number;
  status: "paid" | "pending" | "cancelled";
  branch_id: number;
};
