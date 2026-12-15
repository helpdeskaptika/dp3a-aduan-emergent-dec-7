import { Navigate, useSearchParams } from "react-router-dom";
import { UserButton, useAuth } from "@/components/auth/LocalAuthProvider";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, FileSpreadsheet, History, Inbox, LayoutDashboard, Newspaper, PanelsTopLeft, ShieldAlert, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuthState } from "@/components/auth/LocalAuthProvider";
import AuditPanel from "@/components/admin/AuditPanel";
import ComplaintsPanel from "@/components/admin/ComplaintsPanel";
import ContentPanel from "@/components/admin/ContentPanel";
import NewsPanel from "@/components/admin/NewsPanel";
import OverviewPanel from "@/components/admin/OverviewPanel";
import ReportsPanel from "@/components/admin/ReportsPanel";
import StatsPanel from "@/components/admin/StatsPanel";
import UsersPanel, { ROLE_LABELS } from "@/components/admin/UsersPanel";
import { Badge } from "@/components/ui/badge";
import { apiGet } from "@/lib/api";
import type { Me } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Section {
  key: string;
  label: string;
  icon: LucideIcon;
  perm: string;
  desc: string;
}

const SECTIONS: Section[] = [
  { key: "overview", label: "Ringkasan", icon: LayoutDashboard, perm: "dashboard:read", desc: "Gambaran kasus dan pengaduan terbaru" },
  { key: "complaints", label: "Pengaduan", icon: Inbox, perm: "complaints:read", desc: "Verifikasi, tindak lanjut, dan tanggapan resmi" },
  { key: "reports", label: "Laporan CSV", icon: FileSpreadsheet, perm: "reports:export", desc: "Unduh laporan untuk administrasi dinas" },
  { key: "news", label: "Berita", icon: Newspaper, perm: "news:manage", desc: "Tulis, ubah, dan hapus berita & artikel edukasi" },
  { key: "content", label: "Konten Halaman", icon: PanelsTopLeft, perm: "content:manage", desc: "Beranda, profil, layanan, dan kontak" },
  { key: "stats", label: "Statistik", icon: BarChart3, perm: "stats:manage", desc: "Angka kasus per tahun di halaman publik" },
  { key: "users", label: "Pengguna", icon: Users, perm: "users:manage", desc: "Atur peran superadmin, admin, dan petugas" },
  { key: "audit", label: "Log Aktivitas", icon: History, perm: "audit:read", desc: "Siapa mengubah apa dan kapan" },
];

export default function Admin() {
  const state = useAuthState();
  const { isSignedIn } = useAuth();
  const { tx } = useLang();
  if (state !== "ready") {
    return (
      <p className="py-24 text-center text-muted-foreground" data-testid="admin-auth-loading">
        {state === "loading"
          ? tx({ id: "Memuat portal petugas…", en: "Loading officer portal…" })
          : tx({ id: "Portal petugas sedang tidak tersedia.", en: "The officer portal is currently unavailable." })}
      </p>
    );
  }
  return (
    <>
      {isSignedIn ? <AdminConsole /> : <Navigate to="/sign-in" replace />}
    </>
  );
}

function AdminConsole() {
  const { getToken } = useAuth();
  const [params, setParams] = useSearchParams();
  const meQ = useQuery({
    queryKey: ["me"],
    queryFn: async () => apiGet<Me>("/me", await getToken()),
    retry: false,
  });
  const me = meQ.isError ? null : meQ.data;
  const perms = new Set(me?.permissions ?? []);
  const allowed = SECTIONS.filter((s) => perms.has(s.perm));
  const active = allowed.find((s) => s.key === params.get("tab")) ?? allowed[0];
  const go = (key: string) => setParams({ tab: key });

  return (
    <section className="mx-auto max-w-7xl px-4 py-8" data-testid="admin-page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
            {me?.role === "superadmin" ? "Dashboard Superadmin" : "Portal Petugas"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight" data-testid="admin-section-title">{active?.label ?? "Portal Petugas"}</h1>
          {active && <p className="text-sm text-muted-foreground">{active.desc}</p>}
        </div>
        <div className="flex items-center gap-3">
          {me && (
            <Badge variant="outline" data-testid="admin-role-badge">
              {ROLE_LABELS[me.role] ?? me.role}
            </Badge>
          )}
          <UserButton />
        </div>
      </div>

      {meQ.isLoading && <p className="mt-10 text-muted-foreground">Memeriksa akses…</p>}
      {meQ.isError && <p className="mt-10 text-red-600" data-testid="admin-me-error">Gagal memeriksa akses. Muat ulang halaman.</p>}

      {me && allowed.length === 0 && (
        <div className="mt-10 rounded-3xl border border-amber-200 bg-amber-50 p-8 dark:border-amber-900 dark:bg-amber-950/30" data-testid="admin-no-access">
          <ShieldAlert className="size-8 text-amber-600" />
          <h2 className="mt-3 text-xl font-bold">Akun menunggu persetujuan</h2>
          <p className="mt-2 text-muted-foreground">
            Akun Anda sudah terdaftar sebagai petugas, namun belum diberi akses. Minta superadmin DP3A untuk menaikkan peran Anda di menu Pengguna.
          </p>
        </div>
      )}

      {me && active && (
        <div className="mt-8 grid gap-6 lg:grid-cols-[220px_1fr]">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col" data-testid="admin-nav">
            {allowed.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => go(s.key)}
                data-testid={`admin-tab-${s.key}`}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                  active.key === s.key ? "bg-teal-900 text-white dark:bg-teal-400 dark:text-teal-950" : "text-slate-600 hover:bg-muted dark:text-slate-300",
                )}
              >
                <s.icon className="size-4" />
                {s.label}
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            {active.key === "overview" && <OverviewPanel onNavigate={go} />}
            {active.key === "complaints" && <ComplaintsPanel />}
            {active.key === "reports" && <ReportsPanel canAudit={perms.has("audit:read")} />}
            {active.key === "news" && <NewsPanel />}
            {active.key === "content" && <ContentPanel />}
            {active.key === "stats" && <StatsPanel />}
            {active.key === "users" && <UsersPanel />}
            {active.key === "audit" && <AuditPanel />}
          </div>
        </div>
      )}
    </section>
  );
}
