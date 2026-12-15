// Bilingual (ID/EN) context + shared vocabulary for the whole site.
import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Lang = "id" | "en";
export interface Bilingual {
  id: string;
  en: string;
}

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  tx: (text: Bilingual) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

function initialLang(): Lang {
  try {
    const stored = localStorage.getItem("dp3a-lang");
    if (stored === "id" || stored === "en") return stored;
  } catch {
    // storage unavailable — default below
  }
  return "id";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      setLang: (next: Lang) => {
        setLangState(next);
        try {
          localStorage.setItem("dp3a-lang", next);
        } catch {
          // ignore private-mode failures
        }
        document.documentElement.lang = next;
      },
      tx: (text: Bilingual) => text[lang],
    }),
    [lang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used within LangProvider");
  return ctx;
}

export function formatDate(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// ── Shared vocabulary ─────────────────────────────────────────────────────────

export const NAV: { to: string; label: Bilingual }[] = [
  { to: "/", label: { id: "Beranda", en: "Home" } },
  { to: "/tentang", label: { id: "Tentang", en: "About" } },
  { to: "/layanan", label: { id: "Layanan", en: "Services" } },
  { to: "/pengaduan", label: { id: "Pengaduan", en: "Report" } },
  { to: "/lacak", label: { id: "Lacak Kasus", en: "Track Case" } },
  { to: "/statistik", label: { id: "Statistik", en: "Statistics" } },
  { to: "/berita", label: { id: "Berita", en: "News" } },
  { to: "/kontak", label: { id: "Kontak", en: "Contact" } },
];

export const STATUS_LABELS: Record<string, Bilingual> = {
  Baru: { id: "Baru", en: "New" },
  Diverifikasi: { id: "Diverifikasi", en: "Verified" },
  "Dalam Proses": { id: "Dalam Proses", en: "In Progress" },
  Selesai: { id: "Selesai", en: "Resolved" },
  Ditolak: { id: "Ditolak", en: "Rejected" },
};

export const STATUSES = Object.keys(STATUS_LABELS);

export const PRIORITY_LABELS: Record<string, Bilingual> = {
  Tinggi: { id: "Tinggi", en: "High" },
  Sedang: { id: "Sedang", en: "Medium" },
  Rendah: { id: "Rendah", en: "Low" },
};

export const PRIORITIES = Object.keys(PRIORITY_LABELS);

export const CATEGORY_LABELS: Record<string, Bilingual> = {
  KDRT: { id: "Kekerasan Dalam Rumah Tangga", en: "Domestic Violence" },
  "Kekerasan Seksual": { id: "Kekerasan Seksual", en: "Sexual Violence" },
  "Perlindungan Anak": { id: "Perlindungan Anak", en: "Child Protection" },
  "Trafficking/TPPO": { id: "Trafficking/TPPO", en: "Trafficking" },
  "Penelantaran & Eksploitasi": { id: "Penelantaran & Eksploitasi", en: "Neglect & Exploitation" },
  Diskriminasi: { id: "Diskriminasi", en: "Discrimination" },
  Lainnya: { id: "Lainnya", en: "Other" },
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS);

export const VICTIM_LABELS: Record<string, Bilingual> = {
  "Perempuan Dewasa": { id: "Perempuan Dewasa", en: "Adult Woman" },
  "Anak Laki-laki": { id: "Anak Laki-laki", en: "Boy" },
  "Anak Perempuan": { id: "Anak Perempuan", en: "Girl" },
  Lainnya: { id: "Lainnya", en: "Other" },
};

export const VICTIM_CATEGORIES = Object.keys(VICTIM_LABELS);

export const KECAMATAN = ["Dompu", "Woja", "Hu'u", "Kempo", "Kilo", "Manggelewa", "Pajo", "Pekat"];

export const NEWS_CATEGORY_LABELS: Record<string, Bilingual> = {
  Edukasi: { id: "Edukasi", en: "Education" },
  Kegiatan: { id: "Kegiatan", en: "Activities" },
  Regulasi: { id: "Regulasi", en: "Regulation" },
  Sosialisasi: { id: "Sosialisasi", en: "Outreach" },
};

export const FLOW_STEPS: Bilingual[] = [
  {
    id: "Isi formulir pengaduan — pilih mode anonim atau beridentitas, ceritakan kejadian.",
    en: "Fill in the complaint form — choose anonymous or identified mode and describe the incident.",
  },
  {
    id: "Dapatkan nomor tiket unik untuk melacak perkembangan laporan Anda.",
    en: "Receive a unique ticket number to track the progress of your report.",
  },
  {
    id: "Petugas UPTD PPA memverifikasi laporan maksimal 1x24 jam.",
    en: "UPTD PPA officers verify the report within 24 hours.",
  },
  {
    id: "Tindak lanjut dan pendampingan: psikolog, hukum, atau medis sesuai kebutuhan.",
    en: "Follow-up and accompaniment: psychologist, legal, or medical support as needed.",
  },
  {
    id: "Penyelesaian kasus dan rekomendasi, dipantau melalui halaman Lacak Kasus.",
    en: "Case resolution and recommendations, monitored via the Track Case page.",
  },
];
