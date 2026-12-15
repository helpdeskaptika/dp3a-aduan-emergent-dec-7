// Editable site content (managed by superadmin): hook + icon map + offline fallback.
import { useQuery } from "@tanstack/react-query";
import {
  Baby,
  BookOpen,
  GraduationCap,
  HeartHandshake,
  Home,
  Phone,
  Scale,
  ShieldCheck,
  Siren,
  Sprout,
  Stethoscope,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { SiteContent } from "@/lib/types";

export const SERVICE_ICONS: Record<string, LucideIcon> = {
  siren: Siren,
  "heart-handshake": HeartHandshake,
  scale: Scale,
  "shield-check": ShieldCheck,
  home: Home,
  sprout: Sprout,
  phone: Phone,
  users: Users,
  "book-open": BookOpen,
  stethoscope: Stethoscope,
  baby: Baby,
  "graduation-cap": GraduationCap,
};

export function serviceIcon(name: string): LucideIcon {
  return SERVICE_ICONS[name] ?? HeartHandshake;
}

export function waLink(wa: string): string {
  return `https://wa.me/${wa.replace(/[^0-9]/g, "")}`;
}

// Mirrors backend/lib/site_defaults.py — shown only if the API is unreachable.
export const FALLBACK_CONTENT: SiteContent = {
  updated_at: null,
  branding: { logo_url: "", name: "DP3A KABUPATEN DOMPU", tagline: { id: "Nusa Tenggara Barat", en: "West Nusa Tenggara" } },
  hero: {
    title: { id: "Ruang Aman untuk Perempuan & Anak Dompu", en: "A Safe Space for the Women & Children of Dompu" },
    subtitle: {
      id: "Laporkan kekerasan, diskriminasi, atau eksploitasi dengan aman. Anda bisa melapor secara anonim dan memantau tindak lanjutnya dengan nomor tiket.",
      en: "Report violence, discrimination, or exploitation safely. You can report anonymously and follow up using a ticket number.",
    },
  },
  about: {
    vision: {
      id: "“Terwujudnya Perempuan Berdaya dan Anak Terlindungi menuju Dompu Maju.”",
      en: "“Empowered Women and Protected Children toward a Progressive (Maju) Dompu.”",
    },
    missions: [],
    structure: [],
    legal: [],
  },
  services: [],
  contact: {
    sapa: "129",
    wa: "+62 852-3888-129",
    email: "dp3a@dompukab.go.id",
    address: {
      id: "Gedung Cluster II, Jl. Bhayangkara No.13. Bada, Dompu - NTB",
      en: "Gedung Cluster II, Jl. Bhayangkara No.13. Bada, Dompu - NTB",
    },
    hours: { id: "Senin–Jumat, 08.00–15.00 WITA", en: "Mon–Fri, 08:00–15:00 WITA" },
  },
};

export function useSiteContent(): SiteContent {
  const q = useQuery({
    queryKey: ["content"],
    queryFn: () => apiGet<SiteContent>("/content"),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return !q.isError && q.data ? q.data : FALLBACK_CONTENT;
}
