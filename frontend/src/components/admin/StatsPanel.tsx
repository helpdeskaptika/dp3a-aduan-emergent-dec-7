import { useState } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiDelete, apiErrorMessage, apiGet, apiPut } from "@/lib/api";
import type { AutoStats, CaseStat, CaseStatInput } from "@/lib/types";
import { CATEGORIES, CATEGORY_LABELS, KECAMATAN, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const blank = (): CaseStatInput => ({ source: "manual", total_cases: 0, resolved_cases: 0, by_category: {}, by_kecamatan: {} });

function NumberGrid({
  keys,
  label,
  values,
  onChange,
  testPrefix,
}: {
  keys: string[];
  label: (k: string) => string;
  values: Record<string, number>;
  onChange: (v: Record<string, number>) => void;
  testPrefix: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {keys.map((k) => (
        <div key={k} className="flex items-center justify-between gap-3">
          <Label className="text-sm font-normal">{label(k)}</Label>
          <Input
            type="number"
            min={0}
            className="w-24"
            value={values[k] ?? 0}
            onChange={(e) => onChange({ ...values, [k]: Math.max(0, Number(e.target.value) || 0) })}
            data-testid={`${testPrefix}-${k.toLowerCase().replace(/[^a-z]+/g, "-")}`}
          />
        </div>
      ))}
    </div>
  );
}

export default function StatsPanel() {
  const { tx } = useLang();
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ year: number; form: CaseStatInput } | null>(null);
  const [newYear, setNewYear] = useState(String(new Date().getFullYear()));
  const [deleting, setDeleting] = useState<number | null>(null);

  const statsQ = useQuery({ queryKey: ["stats"], queryFn: () => apiGet<CaseStat[]>("/stats"), retry: false });
  const rows = !statsQ.isError && statsQ.data ? [...statsQ.data].reverse() : [];

  const autoQ = useQuery({
    queryKey: ["stats-auto", editing?.year],
    queryFn: async () => apiGet<AutoStats>(`/stats/auto?year=${editing?.year}`, await getToken()),
    enabled: editing !== null,
    retry: false,
  });
  const auto = autoQ.isError ? null : autoQ.data;

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const save = useMutation({
    mutationFn: async (p: { year: number; form: CaseStatInput }) => apiPut<CaseStat>(`/stats/${p.year}`, p.form, await getToken()),
    onSuccess: () => {
      invalidate();
      toast.success("Statistik disimpan");
      setEditing(null);
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal menyimpan statistik")),
  });
  const remove = useMutation({
    mutationFn: async (year: number) => apiDelete<void>(`/stats/${year}`, await getToken()),
    onSuccess: () => {
      invalidate();
      toast.success("Data tahun dihapus");
      setDeleting(null);
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal menghapus")),
  });

  const openYear = (year: number) => {
    const row = statsQ.data?.find((r) => r.year === year);
    setEditing({
      year,
      form: row
        ? { source: row.source, total_cases: row.total_cases, resolved_cases: row.resolved_cases, by_category: row.by_category, by_kecamatan: row.by_kecamatan }
        : blank(),
    });
  };

  const setForm = (patch: Partial<CaseStatInput>) => setEditing((e) => (e ? { ...e, form: { ...e.form, ...patch } } : e));

  const fillFromAuto = () => {
    if (!auto) return;
    setForm({ total_cases: auto.total_cases, resolved_cases: auto.resolved_cases, by_category: auto.by_category, by_kecamatan: auto.by_kecamatan });
    toast.success("Diisi dari data pengaduan — silakan sesuaikan bila perlu");
  };

  const form = editing?.form;

  return (
    <div className="space-y-4" data-testid="admin-stats-panel">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border bg-card p-4">
        <p className="max-w-xl text-sm text-muted-foreground">
          Setiap tahun bisa <b>Manual</b> (angka resmi diketik superadmin) atau <b>Otomatis</b> (dihitung langsung dari pengaduan yang masuk lewat situs). Halaman Statistik publik menampilkan data ini.
        </p>
        <div className="flex items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="stats-new-year">Tahun</Label>
            <Input id="stats-new-year" type="number" min={2000} max={2100} className="w-28" value={newYear} onChange={(e) => setNewYear(e.target.value)} data-testid="stats-new-year-input" />
          </div>
          <Button onClick={() => { const y = Number(newYear); if (y >= 2000 && y <= 2100) openYear(y); else toast.error("Tahun tidak valid"); }} className="bg-orange-600 text-white hover:bg-orange-700" data-testid="stats-add-year-button">
            <Plus className="size-4" /> Tambah / Ubah Tahun
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tahun</TableHead>
              <TableHead>Sumber</TableHead>
              <TableHead>Total kasus</TableHead>
              <TableHead>Selesai</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">Belum ada data statistik.</TableCell></TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.year} data-testid={`stats-row-${r.year}`}>
                <TableCell className="font-bold">{r.year}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn(r.source === "auto" && "border-teal-300 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200")}>
                    {r.source === "auto" ? "Otomatis" : "Manual"}
                  </Badge>
                </TableCell>
                <TableCell>{r.total_cases}</TableCell>
                <TableCell>{r.resolved_cases}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" aria-label="Ubah" onClick={() => openYear(r.year)} data-testid={`stats-edit-button-${r.year}`}><Pencil className="size-4" /></Button>
                  <Button variant="ghost" size="icon" aria-label="Hapus" onClick={() => setDeleting(r.year)} data-testid={`stats-delete-button-${r.year}`}><Trash2 className="size-4 text-red-600" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open: boolean) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl" data-testid="stats-editor-dialog">
          <DialogHeader>
            <DialogTitle>Statistik Tahun {editing?.year}</DialogTitle>
            <DialogDescription>Pilih sumber angka untuk halaman publik.</DialogDescription>
          </DialogHeader>
          {form && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {(["manual", "auto"] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setForm({ source: src })}
                    data-testid={`stats-source-${src}`}
                    className={cn("rounded-xl border-2 p-3 text-left text-sm transition-colors", form.source === src ? "border-orange-500 bg-orange-50 dark:bg-orange-950/30" : "hover:border-orange-300")}
                  >
                    <span className="block font-bold">{src === "manual" ? "Manual" : "Otomatis"}</span>
                    <span className="text-muted-foreground">{src === "manual" ? "Angka resmi diketik sendiri" : "Dihitung dari pengaduan di situs"}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-muted p-3 text-sm" data-testid="stats-auto-preview">
                Data pengaduan di situs tahun ini: <b>{auto?.total_cases ?? "…"}</b> kasus, <b>{auto?.resolved_cases ?? "…"}</b> selesai.
                {form.source === "manual" && (
                  <Button variant="outline" size="sm" className="ml-3" onClick={fillFromAuto} disabled={!auto} data-testid="stats-fill-auto-button">
                    <RefreshCw className="size-4" /> Isi dari data pengaduan
                  </Button>
                )}
              </div>

              {form.source === "manual" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Total kasus</Label>
                      <Input type="number" min={0} value={form.total_cases} onChange={(e) => setForm({ total_cases: Math.max(0, Number(e.target.value) || 0) })} data-testid="stats-total-input" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Kasus selesai</Label>
                      <Input type="number" min={0} value={form.resolved_cases} onChange={(e) => setForm({ resolved_cases: Math.max(0, Number(e.target.value) || 0) })} data-testid="stats-resolved-input" />
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-semibold">Per kategori</p>
                    <NumberGrid keys={CATEGORIES} label={(k) => tx(CATEGORY_LABELS[k])} values={form.by_category} onChange={(v) => setForm({ by_category: v })} testPrefix="stats-category" />
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-semibold">Per kecamatan</p>
                    <NumberGrid keys={KECAMATAN} label={(k) => k} values={form.by_kecamatan} onChange={(v) => setForm({ by_kecamatan: v })} testPrefix="stats-kecamatan" />
                  </div>
                </>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
            <Button onClick={() => editing && save.mutate(editing)} disabled={save.isPending} className="bg-orange-600 text-white hover:bg-orange-700" data-testid="stats-save-button">
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open: boolean) => { if (!open) setDeleting(null); }}>
        <DialogContent data-testid="stats-delete-dialog">
          <DialogHeader>
            <DialogTitle>Hapus statistik tahun {deleting}?</DialogTitle>
            <DialogDescription>Tahun ini tidak akan tampil lagi di halaman Statistik publik. Data pengaduan tidak terhapus.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Batal</Button>
            <Button variant="destructive" onClick={() => deleting !== null && remove.mutate(deleting)} disabled={remove.isPending} data-testid="stats-delete-confirm-button">Hapus</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
