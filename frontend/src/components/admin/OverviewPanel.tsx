import { useState } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StatusBadge from "@/components/site/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiGet } from "@/lib/api";
import type { AutoStats, Complaint } from "@/lib/types";
import { CATEGORY_LABELS, STATUSES, STATUS_LABELS, formatDate, useLang } from "@/lib/i18n";

const THIS_YEAR = new Date().getFullYear();
const YEARS = [THIS_YEAR, THIS_YEAR - 1, THIS_YEAR - 2, THIS_YEAR - 3];

export default function OverviewPanel({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { tx, lang } = useLang();
  const { getToken } = useAuth();
  const [year, setYear] = useState(THIS_YEAR);

  const autoQ = useQuery({
    queryKey: ["stats-auto", year],
    queryFn: async () => apiGet<AutoStats>(`/stats/auto?year=${year}`, await getToken()),
    retry: false,
  });
  const recentQ = useQuery({
    queryKey: ["complaints", ""],
    queryFn: async () => apiGet<Complaint[]>("/complaints", await getToken()),
    retry: false,
  });

  const auto = autoQ.isError ? null : autoQ.data;
  const recent = !recentQ.isError && recentQ.data ? recentQ.data.slice(0, 5) : [];
  const rate = auto && auto.total_cases > 0 ? Math.round((auto.resolved_cases / auto.total_cases) * 1000) / 10 : 0;
  const categoryData = auto
    ? Object.entries(auto.by_category).map(([k, v]) => ({ name: tx(CATEGORY_LABELS[k] ?? { id: k, en: k }), value: v }))
    : [];

  return (
    <div className="space-y-6" data-testid="admin-overview-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Angka dihitung langsung dari pengaduan yang masuk melalui situs.</p>
        <Select value={String(year)} onValueChange={(v: string) => setYear(Number(v))}>
          <SelectTrigger className="w-32" data-testid="overview-year-select">
            <SelectValue>{(v) => `Tahun ${String(v)}`}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total kasus", value: auto?.total_cases ?? "—", testId: "overview-total" },
          { label: "Selesai", value: auto?.resolved_cases ?? "—", testId: "overview-resolved" },
          { label: "Tingkat penyelesaian", value: auto ? `${rate}%` : "—", testId: "overview-rate" },
          { label: "Perlu verifikasi (Baru)", value: auto?.by_status["Baru"] ?? 0, testId: "overview-new" },
        ].map((c) => (
          <div key={c.testId} className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-3xl font-extrabold text-teal-900 dark:text-teal-200" data-testid={c.testId}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-2xl border bg-card p-5">
          <h3 className="font-bold">Kasus per kategori</h3>
          <div className="mt-4 h-64" data-testid="overview-category-chart">
            {categoryData.length === 0 ? (
              <p className="pt-20 text-center text-sm text-muted-foreground">Belum ada data tahun ini.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E1D8" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Kasus" fill="#EA580C" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <h3 className="font-bold">Status penanganan</h3>
          <ul className="mt-4 space-y-3" data-testid="overview-status-list">
            {STATUSES.map((s) => (
              <li key={s} className="flex items-center justify-between">
                <StatusBadge status={s} />
                <span className="font-bold">{auto?.by_status[s] ?? 0}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">{tx(STATUS_LABELS.Ditolak)} tidak dihitung sebagai kasus.</p>
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Pengaduan terbaru</h3>
          <Button variant="ghost" size="sm" onClick={() => onNavigate("complaints")} data-testid="overview-see-all-button">
            Lihat semua <ArrowRight className="size-4" />
          </Button>
        </div>
        <ul className="mt-3 divide-y" data-testid="overview-recent-list">
          {recent.length === 0 && <li className="py-4 text-sm text-muted-foreground">Belum ada pengaduan.</li>}
          {recent.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span className="font-mono font-semibold">{c.ticket_number}</span>
              <span className="text-muted-foreground">{tx(CATEGORY_LABELS[c.category] ?? { id: c.category, en: c.category })} · {c.kecamatan} · {formatDate(c.created_at, lang)}</span>
              <StatusBadge status={c.status} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
