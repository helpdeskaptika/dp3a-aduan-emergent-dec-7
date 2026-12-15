import { useState } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileSpreadsheet, History, PieChart, Table2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ALL, FilterSelect } from "@/components/admin/ComplaintsPanel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiDownload, apiErrorMessage, apiGet } from "@/lib/api";
import type { ReportColumnsResponse } from "@/lib/types";
import { CATEGORIES, CATEGORY_LABELS, KECAMATAN, STATUSES, STATUS_LABELS, useLang } from "@/lib/i18n";

function ReportCard({
  icon: Icon,
  title,
  desc,
  children,
  onDownload,
  testId,
  busy,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  children?: React.ReactNode;
  onDownload: () => void;
  testId: string;
  busy: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5" data-testid={`${testId}-card`}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/40">
          <Icon className="size-5" />
        </span>
        <div className="flex-1">
          <h3 className="font-bold">{title}</h3>
          <p className="text-sm text-muted-foreground">{desc}</p>
        </div>
        <Button onClick={onDownload} disabled={busy} className="bg-orange-600 text-white hover:bg-orange-700" data-testid={`${testId}-download-button`}>
          <FileSpreadsheet className="size-4" /> Unduh CSV
        </Button>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export default function ReportsPanel({ canAudit }: { canAudit: boolean }) {
  const { tx } = useLang();
  const { getToken } = useAuth();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [sep, setSep] = useState<"semicolon" | "comma">("semicolon");
  const [withHeader, setWithHeader] = useState(true);
  const [status, setStatus] = useState(ALL);
  const [category, setCategory] = useState(ALL);
  const [kecamatan, setKecamatan] = useState(ALL);
  const [columns, setColumns] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  const colsQ = useQuery({
    queryKey: ["report-columns"],
    queryFn: async () => apiGet<ReportColumnsResponse>("/reports/columns", await getToken()),
    retry: false,
  });
  // Render-time init once the default column set arrives.
  if (colsQ.data && columns === null) setColumns(colsQ.data.default);

  const common = () => {
    const p = new URLSearchParams({ sep, header: String(withHeader) });
    if (start) p.set("start", start);
    if (end) p.set("end", end);
    return p;
  };

  const download = async (path: string, params: URLSearchParams, name: string) => {
    setBusy(true);
    try {
      await apiDownload(`${path}?${params.toString()}`, await getToken(), name);
      toast.success("Laporan diunduh");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Gagal mengunduh laporan"));
    } finally {
      setBusy(false);
    }
  };

  const downloadComplaints = () => {
    const p = common();
    if (status !== ALL) p.set("status", status);
    if (category !== ALL) p.set("category", category);
    if (kecamatan !== ALL) p.set("kecamatan", kecamatan);
    if (!columns || columns.length === 0) {
      toast.error("Pilih minimal satu kolom");
      return;
    }
    p.set("columns", columns.join(","));
    void download("/reports/complaints.csv", p, "laporan-pengaduan.csv");
  };

  const toggleColumn = (key: string, on: boolean) => {
    const order = colsQ.data?.columns.map((c) => c.key) ?? [];
    setColumns((prev) => {
      const next = new Set(prev ?? []);
      if (on) next.add(key);
      else next.delete(key);
      return order.filter((k) => next.has(k));
    });
  };

  return (
    <div className="space-y-5" data-testid="admin-reports-panel">
      <div className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="report-start">Dari tanggal</Label>
          <Input id="report-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} data-testid="report-start-input" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="report-end">Sampai tanggal</Label>
          <Input id="report-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} data-testid="report-end-input" />
        </div>
        <div className="space-y-1.5">
          <Label>Pemisah kolom</Label>
          <FilterSelect
            testId="report-separator-select"
            value={sep}
            onChange={(v) => setSep(v === "comma" ? "comma" : "semicolon")}
            placeholder="Titik koma ( ; ) — Excel Indonesia"
            options={[{ value: "comma", label: "Koma ( , )" }]}
            allValue="semicolon"
          />
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <Checkbox checked={withHeader} onCheckedChange={(c: boolean) => setWithHeader(c === true)} data-testid="report-header-checkbox" />
          Sertakan kop laporan (nama dinas, periode, tanggal cetak)
        </label>
        <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">
          Kosongkan tanggal untuk semua periode. Waktu mengikuti WITA. Kolom dan urutan dapat disesuaikan dengan format laporan dinas.
        </p>
      </div>

      <ReportCard icon={Table2} title="Data Pengaduan" desc="Daftar pengaduan per baris dengan filter dan pilihan kolom." onDownload={downloadComplaints} testId="report-complaints" busy={busy}>
        <div className="flex flex-wrap gap-3">
          <FilterSelect testId="report-filter-status" value={status} onChange={setStatus} placeholder="Semua status" options={STATUSES.map((s) => ({ value: s, label: tx(STATUS_LABELS[s]) }))} />
          <FilterSelect testId="report-filter-category" value={category} onChange={setCategory} placeholder="Semua kategori" options={CATEGORIES.map((c) => ({ value: c, label: tx(CATEGORY_LABELS[c]) }))} />
          <FilterSelect testId="report-filter-kecamatan" value={kecamatan} onChange={setKecamatan} placeholder="Semua kecamatan" options={KECAMATAN.map((k) => ({ value: k, label: k }))} />
        </div>
        <p className="mt-4 text-sm font-semibold">Kolom laporan</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="report-columns">
          {colsQ.data?.columns.map((c) => (
            <label key={c.key} className="flex items-center gap-2 text-sm">
              <Checkbox checked={columns?.includes(c.key) ?? false} onCheckedChange={(v: boolean) => toggleColumn(c.key, v === true)} data-testid={`report-column-${c.key}`} />
              {c.label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Kolom identitas pelapor dan kronologi bersifat rahasia — sertakan hanya bila diperlukan.</p>
      </ReportCard>

      <ReportCard icon={PieChart} title="Rekap Jumlah" desc="Jumlah dan persentase pengaduan per kategori, kecamatan, dan status pada periode terpilih." onDownload={() => void download("/reports/summary.csv", common(), "rekap-pengaduan.csv")} testId="report-summary" busy={busy} />

      <ReportCard icon={FileSpreadsheet} title="Statistik Kasus per Tahun" desc="Angka resmi per tahun (manual atau otomatis) beserta rincian kategori dan kecamatan." onDownload={() => void download("/reports/stats.csv", common(), "statistik-kasus.csv")} testId="report-stats" busy={busy} />

      {canAudit && (
        <ReportCard icon={History} title="Log Aktivitas Petugas" desc="Siapa mengubah apa dan kapan, pada periode terpilih." onDownload={() => void download("/reports/audit.csv", common(), "log-aktivitas.csv")} testId="report-audit" busy={busy} />
      )}
    </div>
  );
}
