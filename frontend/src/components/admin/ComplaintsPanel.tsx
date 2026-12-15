import { useState } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Inbox, Search } from "lucide-react";
import StatusBadge from "@/components/site/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiDownload, apiErrorMessage, apiGet, apiPatch } from "@/lib/api";
import type { Complaint, ComplaintUpdateInput } from "@/lib/types";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  KECAMATAN,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  VICTIM_LABELS,
  formatDate,
  formatDateTime,
  useLang,
} from "@/lib/i18n";

export const ALL = "__all__";

export default function ComplaintsPanel() {
  const { tx, lang } = useLang();
  const { getToken } = useAuth();
  const [status, setStatus] = useState(ALL);
  const [category, setCategory] = useState(ALL);
  const [kecamatan, setKecamatan] = useState(ALL);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Complaint | null>(null);

  const params = new URLSearchParams();
  if (status !== ALL) params.set("status", status);
  if (category !== ALL) params.set("category", category);
  if (kecamatan !== ALL) params.set("kecamatan", kecamatan);
  if (search.trim()) params.set("q", search.trim());
  const qs = params.toString();

  const listQ = useQuery({
    queryKey: ["complaints", qs],
    queryFn: async () => apiGet<Complaint[]>(`/complaints${qs ? `?${qs}` : ""}`, await getToken()),
    retry: false,
  });
  const rows = !listQ.isError && listQ.data ? listQ.data : [];

  const counts = STATUSES.map((s) => ({ s, n: rows.filter((r) => r.status === s).length }));

  const exportCsv = async () => {
    try {
      await apiDownload(`/reports/complaints.csv?${qs}`, await getToken(), "laporan-pengaduan.csv");
    } catch (err) {
      toast.error(apiErrorMessage(err, tx({ id: "Gagal mengunduh CSV", en: "CSV download failed" })));
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-5" data-testid="admin-status-counts">
        {counts.map(({ s, n }) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(status === s ? ALL : s)}
            data-testid={`admin-count-${s.toLowerCase().replace(/[^a-z]+/g, "-")}`}
            className={`rounded-2xl border bg-card p-4 text-left transition-colors hover:border-orange-400 ${status === s ? "border-orange-500 ring-2 ring-orange-200 dark:ring-orange-900" : ""}`}
          >
            <p className="text-xs text-muted-foreground">{tx(STATUS_LABELS[s])}</p>
            <p className="text-2xl font-extrabold">{n}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder={tx({ id: "Cari tiket, nama, kronologi…", en: "Search ticket, name, chronology…" })} value={search} onChange={(e) => setSearch(e.target.value)} data-testid="admin-search-input" />
        </div>
        <FilterSelect testId="admin-filter-status" value={status} onChange={setStatus} placeholder={tx({ id: "Semua status", en: "All statuses" })} options={STATUSES.map((s) => ({ value: s, label: tx(STATUS_LABELS[s]) }))} />
        <FilterSelect testId="admin-filter-category" value={category} onChange={setCategory} placeholder={tx({ id: "Semua kategori", en: "All categories" })} options={CATEGORIES.map((c) => ({ value: c, label: tx(CATEGORY_LABELS[c]) }))} />
        <FilterSelect testId="admin-filter-kecamatan" value={kecamatan} onChange={setKecamatan} placeholder={tx({ id: "Semua kecamatan", en: "All districts" })} options={KECAMATAN.map((k) => ({ value: k, label: k }))} />
        <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0} data-testid="admin-export-button">
          <Download className="size-4" /> CSV
        </Button>
      </div>

      <div className="rounded-2xl border bg-card">
        <Table data-testid="admin-complaints-table">
          <TableHeader>
            <TableRow>
              <TableHead>{tx({ id: "Tiket", en: "Ticket" })}</TableHead>
              <TableHead>{tx({ id: "Tanggal", en: "Date" })}</TableHead>
              <TableHead>{tx({ id: "Kategori", en: "Category" })}</TableHead>
              <TableHead>{tx({ id: "Kecamatan", en: "District" })}</TableHead>
              <TableHead>{tx({ id: "Pelapor", en: "Reporter" })}</TableHead>
              <TableHead>{tx({ id: "Prioritas", en: "Priority" })}</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground" data-testid="admin-complaints-empty">
                  <Inbox className="mx-auto mb-2 size-6" />
                  {listQ.isLoading ? tx({ id: "Memuat…", en: "Loading…" }) : tx({ id: "Tidak ada pengaduan.", en: "No complaints." })}
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelected(r)} data-testid={`admin-complaint-row-${r.ticket_number}`}>
                <TableCell className="font-mono font-semibold">{r.ticket_number}</TableCell>
                <TableCell>{formatDate(r.created_at, lang)}</TableCell>
                <TableCell>{tx(CATEGORY_LABELS[r.category] ?? { id: r.category, en: r.category })}</TableCell>
                <TableCell>{r.kecamatan}</TableCell>
                <TableCell>{r.is_anonymous ? <span className="italic text-muted-foreground">{tx({ id: "Anonim", en: "Anonymous" })}</span> : r.reporter_name}</TableCell>
                <TableCell>{tx(PRIORITY_LABELS[r.priority] ?? { id: r.priority, en: r.priority })}</TableCell>
                <TableCell><StatusBadge status={r.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ComplaintDialog complaint={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export function FilterSelect({
  value,
  onChange,
  options,
  placeholder,
  testId,
  allValue = ALL,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  testId: string;
  allValue?: string;
}) {
  const labels: Record<string, string> = { [allValue]: placeholder, ...Object.fromEntries(options.map((o) => [o.value, o.label])) };
  return (
    <Select value={value} onValueChange={(v: string) => onChange(v || allValue)}>
      <SelectTrigger className="w-44" data-testid={testId}>
        <SelectValue>{(v) => labels[v as string] ?? placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={allValue}>{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ComplaintDialog({ complaint, onClose }: { complaint: Complaint | null; onClose: () => void }) {
  const { tx, lang } = useLang();
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [notes, setNotes] = useState("");
  const [loadedId, setLoadedId] = useState<string | null>(null);

  // Reset local form state whenever a different complaint opens (render-time sync, no effect).
  if (complaint && complaint.id !== loadedId) {
    setLoadedId(complaint.id);
    setStatus(complaint.status);
    setPriority(complaint.priority);
    setNotes(complaint.officer_notes);
  }

  const mutation = useMutation({
    mutationFn: async (body: ComplaintUpdateInput) => apiPatch<Complaint>(`/complaints/${complaint?.id}`, body, await getToken()),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["complaints"] });
      toast.success(tx({ id: "Pengaduan diperbarui", en: "Complaint updated" }));
      setLoadedId(null);
      onClose();
    },
    onError: () => toast.error(tx({ id: "Gagal memperbarui pengaduan", en: "Failed to update complaint" })),
  });

  return (
    <Dialog open={complaint !== null} onOpenChange={(open: boolean) => { if (!open) { setLoadedId(null); onClose(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" data-testid="admin-complaint-dialog">
        {complaint && (
          <>
            <DialogHeader>
              <DialogTitle className="font-mono" data-testid="admin-dialog-ticket">{complaint.ticket_number}</DialogTitle>
              <DialogDescription>
                {tx(CATEGORY_LABELS[complaint.category] ?? { id: complaint.category, en: complaint.category })} · {complaint.kecamatan} · {tx({ id: "Kejadian", en: "Incident" })} {complaint.incident_date}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3 rounded-xl bg-muted p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">{tx({ id: "Pelapor", en: "Reporter" })}</p>
                <p className="font-semibold" data-testid="admin-dialog-reporter">
                  {complaint.is_anonymous ? tx({ id: "Anonim", en: "Anonymous" }) : complaint.reporter_name}
                </p>
                {!complaint.is_anonymous && (
                  <p className="text-xs text-muted-foreground">{[complaint.reporter_phone, complaint.reporter_email].filter(Boolean).join(" · ") || "—"}</p>
                )}
              </div>
              <div>
                <p className="text-muted-foreground">{tx({ id: "Korban", en: "Victim" })}</p>
                <p className="font-semibold">{tx(VICTIM_LABELS[complaint.victim_category] ?? { id: complaint.victim_category, en: complaint.victim_category })}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">{tx({ id: "Kebutuhan", en: "Needs" })}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {complaint.needs_emergency_shelter && <Badge variant="destructive">{tx({ id: "Rumah aman", en: "Shelter" })}</Badge>}
                  {complaint.needs_psychological_aid && <Badge variant="secondary">{tx({ id: "Psikologis", en: "Psychological" })}</Badge>}
                  {complaint.needs_legal_aid && <Badge variant="secondary">{tx({ id: "Hukum", en: "Legal" })}</Badge>}
                  {!complaint.needs_emergency_shelter && !complaint.needs_psychological_aid && !complaint.needs_legal_aid && "—"}
                </div>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold">{tx({ id: "Kronologi", en: "Chronology" })}</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed" data-testid="admin-dialog-chronology">{complaint.chronology}</p>
              {complaint.evidence_links
                .filter((l) => /^https?:\/\//i.test(l))
                .map((l) => (
                  <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-sm text-teal-700 underline dark:text-teal-300" data-testid="admin-dialog-evidence-link">{l}</a>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v: string) => setStatus(v)}>
                  <SelectTrigger className="w-full" data-testid="admin-dialog-status-select">
                    <SelectValue>{(v) => tx(STATUS_LABELS[v as string] ?? { id: String(v), en: String(v) })}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s} data-testid={`admin-dialog-status-option-${s.toLowerCase().replace(/[^a-z]+/g, "-")}`}>{tx(STATUS_LABELS[s])}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{tx({ id: "Prioritas", en: "Priority" })}</Label>
                <Select value={priority} onValueChange={(v: string) => setPriority(v)}>
                  <SelectTrigger className="w-full" data-testid="admin-dialog-priority-select">
                    <SelectValue>{(v) => tx(PRIORITY_LABELS[v as string] ?? { id: String(v), en: String(v) })}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>{tx(PRIORITY_LABELS[p])}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>{tx({ id: "Tanggapan resmi (terlihat oleh pelapor)", en: "Official response (visible to reporter)" })}</Label>
                <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="admin-dialog-notes-input" />
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold">{tx({ id: "Riwayat", en: "History" })}</p>
              <ul className="mt-2 space-y-2 text-xs">
                {complaint.history_logs.map((h, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-muted-foreground">{formatDateTime(h.timestamp, lang)} · {h.updated_by}</span>
                    {h.note && <span>— {h.note}</span>}
                  </li>
                ))}
              </ul>
            </div>

            <DialogFooter>
              <Button
                onClick={() => mutation.mutate({ status, priority, officer_notes: notes })}
                disabled={mutation.isPending}
                className="bg-orange-600 text-white hover:bg-orange-700"
                data-testid="admin-dialog-save-button"
              >
                {mutation.isPending ? tx({ id: "Menyimpan…", en: "Saving…" }) : tx({ id: "Simpan Perubahan", en: "Save Changes" })}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
