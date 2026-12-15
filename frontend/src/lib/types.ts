// Hand-written mirrors of the backend Pydantic models — keep in sync in the same edit
// as backend/models/*.py. Nothing infers across the HTTP boundary.

export interface HistoryLog {
  timestamp: string;
  status: string;
  updated_by: string;
  note: string;
}

export interface Complaint {
  id: string;
  ticket_number: string;
  is_anonymous: boolean;
  reporter_name: string | null;
  reporter_phone: string | null;
  reporter_email: string | null;
  victim_category: string;
  category: string;
  kecamatan: string;
  incident_date: string;
  chronology: string;
  evidence_links: string[];
  needs_emergency_shelter: boolean;
  needs_psychological_aid: boolean;
  needs_legal_aid: boolean;
  status: string;
  priority: string;
  officer_notes: string;
  history_logs: HistoryLog[];
  created_at: string;
  updated_at: string;
}

// What anyone holding the ticket number sees — no reporter identity, no chronology.
export interface ComplaintPublic {
  ticket_number: string;
  category: string;
  kecamatan: string;
  incident_date: string;
  status: string;
  priority: string;
  officer_notes: string;
  history_logs: HistoryLog[];
  created_at: string;
  updated_at: string;
}

export interface ComplaintCreateInput {
  is_anonymous: boolean;
  reporter_name?: string | null;
  reporter_phone?: string | null;
  reporter_email?: string | null;
  victim_category: string;
  category: string;
  kecamatan: string;
  incident_date: string;
  chronology: string;
  evidence_links: string[];
  needs_emergency_shelter: boolean;
  needs_psychological_aid: boolean;
  needs_legal_aid: boolean;
}

export interface ComplaintUpdateInput {
  status?: string | null;
  priority?: string | null;
  officer_notes?: string | null;
}

export interface NewsArticle {
  id: string;
  title_id: string;
  title_en: string;
  slug: string;
  summary_id: string;
  summary_en: string;
  content_id: string;
  content_en: string;
  category: string;
  image_url: string;
  author: string;
  read_time_minutes: number;
  created_at: string;
}

export interface CaseStat {
  id: string;
  year: number;
  source: "manual" | "auto";
  total_cases: number;
  resolved_cases: number;
  by_category: Record<string, number>;
  by_kecamatan: Record<string, number>;
  updated_at: string;
}

export interface CaseStatInput {
  source: "manual" | "auto";
  total_cases: number;
  resolved_cases: number;
  by_category: Record<string, number>;
  by_kecamatan: Record<string, number>;
}

export interface AutoStats {
  year: number;
  total_cases: number;
  resolved_cases: number;
  by_category: Record<string, number>;
  by_kecamatan: Record<string, number>;
  by_status: Record<string, number>;
}

export interface NewsInput {
  title_id: string;
  title_en: string;
  summary_id: string;
  summary_en: string;
  content_id: string;
  content_en: string;
  category: string;
  image_url: string;
  author: string;
  read_time_minutes: number;
}

export interface BilingualText {
  id: string;
  en: string;
}

export interface ServiceContent {
  icon: string;
  title: BilingualText;
  desc: BilingualText;
}

export interface ContactContent {
  sapa: string;
  wa: string;
  email: string;
  address: BilingualText;
  hours: BilingualText;
}

export interface BrandingContent {
  logo_url: string;
  name: string;
  tagline: BilingualText;
}

export interface SiteContentInput {
  hero: { title: BilingualText; subtitle: BilingualText };
  about: { vision: BilingualText; missions: BilingualText[]; structure: BilingualText[]; legal: string[] };
  services: ServiceContent[];
  contact: ContactContent;
  branding: BrandingContent;
}

export interface SiteContent extends SiteContentInput {
  updated_at: string | null;
}

export interface UploadOut {
  id: string;
  url: string;
  content_type: string;
  size: number;
}

export interface AuditEntry {
  id: string;
  ts: string;
  user_id: string;
  email: string | null;
  role: string;
  action: string;
  target_type: string;
  target_id: string;
  summary: string;
}

export interface ReportColumnsResponse {
  columns: { key: string; label: string }[];
  default: string[];
}

export interface Me {
  user_id: string;
  role: string;
  email: string | null;
  permissions: string[];
}

export interface UserEntry {
  user_id: string;
  role: string;
  email: string | null;
  env: string | null;
}

export interface UsersResponse {
  roles: string[];
  users: UserEntry[];
}
