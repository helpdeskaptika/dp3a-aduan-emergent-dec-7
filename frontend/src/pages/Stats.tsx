import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "@/components/site/PageHeader";
import { apiGet } from "@/lib/api";
import type { CaseStat } from "@/lib/types";
import { CATEGORY_LABELS, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const COLORS = ["#0F3F3B", "#EA580C", "#0D9488", "#F59E0B", "#9A3412", "#64748B", "#14B8A6"];

export default function Stats() {
  const { tx } = useLang();
  const q = useQuery({ queryKey: ["stats"], queryFn: () => apiGet<CaseStat[]>("/stats"), retry: false });
  const rows = !q.isError && q.data ? q.data : [];
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const current = rows.find((r) => r.year === selectedYear) ?? rows[rows.length - 1];

  const trend = rows.map((r) => ({ year: String(r.year), total: r.total_cases, resolved: r.resolved_cases }));
  const byCategory = current
    ? Object.entries(current.by_category).map(([k, v]) => ({ name: tx(CATEGORY_LABELS[k] ?? { id: k, en: k }), value: v }))
    : [];
  const byKecamatan = current ? Object.entries(current.by_kecamatan).map(([k, v]) => ({ name: k, value: v })) : [];
  const rate = current && current.total_cases > 0 ? Math.round((current.resolved_cases / current.total_cases) * 1000) / 10 : 0;

  return (
    <div data-testid="stats-page">
      <PageHeader
        testId="stats-header"
        overline={tx({ id: "Statistik Kasus", en: "Case Statistics" })}
        title={tx({ id: "Data kasus kekerasan perempuan & anak", en: "Violence against women & children data" })}
        subtitle={tx({ id: "Data agregat yang ditangani DP3A dan UPTD PPA Kabupaten Dompu. Data individu korban tidak pernah dipublikasikan.", en: "Aggregate data handled by DP3A and UPTD PPA of Dompu Regency. Individual survivor data is never published." })}
      />

      <section className="mx-auto max-w-7xl px-4 py-12">
        {rows.length === 0 ? (
          <p className="text-center text-muted-foreground" data-testid="stats-empty">
            {q.isLoading ? tx({ id: "Memuat data…", en: "Loading data…" }) : tx({ id: "Data statistik belum tersedia.", en: "Statistics are not available yet." })}
          </p>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2" data-testid="stats-year-tabs">
              {rows.map((r) => (
                <button
                  key={r.year}
                  type="button"
                  onClick={() => setSelectedYear(r.year)}
                  data-testid={`stats-year-${r.year}`}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                    current?.year === r.year ? "border-teal-900 bg-teal-900 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-teal-950" : "hover:bg-muted",
                  )}
                >
                  {r.year}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border bg-card p-6">
                <p className="text-sm text-muted-foreground">{tx({ id: "Total kasus", en: "Total cases" })}</p>
                <p className="mt-1 text-4xl font-extrabold text-teal-900 dark:text-teal-200" data-testid="stats-total">{current?.total_cases}</p>
              </div>
              <div className="rounded-2xl border bg-card p-6">
                <p className="text-sm text-muted-foreground">{tx({ id: "Kasus selesai", en: "Resolved cases" })}</p>
                <p className="mt-1 text-4xl font-extrabold text-teal-900 dark:text-teal-200" data-testid="stats-resolved">{current?.resolved_cases}</p>
              </div>
              <div className="rounded-2xl border bg-card p-6">
                <p className="text-sm text-muted-foreground">{tx({ id: "Tingkat penyelesaian", en: "Resolution rate" })}</p>
                <p className="mt-1 text-4xl font-extrabold text-orange-600" data-testid="stats-rate">{rate}%</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border bg-card p-6" data-testid="stats-category-chart">
                <h2 className="font-bold">{tx({ id: "Kasus per kategori", en: "Cases by category" })}</h2>
                <div className="mt-4 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={60} outerRadius={110} paddingAngle={2}>
                        {byCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-3xl border bg-card p-6" data-testid="stats-kecamatan-chart">
                <h2 className="font-bold">{tx({ id: "Kasus per kecamatan", en: "Cases by district" })}</h2>
                <div className="mt-4 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byKecamatan}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E1D8" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" name={tx({ id: "Kasus", en: "Cases" })} fill="#EA580C" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border bg-card p-6" data-testid="stats-trend-chart">
              <h2 className="font-bold">{tx({ id: "Tren tahunan", en: "Yearly trend" })}</h2>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E1D8" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="total" name={tx({ id: "Total kasus", en: "Total cases" })} stroke="#0F3F3B" strokeWidth={3} />
                    <Line type="monotone" dataKey="resolved" name={tx({ id: "Selesai", en: "Resolved" })} stroke="#EA580C" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
