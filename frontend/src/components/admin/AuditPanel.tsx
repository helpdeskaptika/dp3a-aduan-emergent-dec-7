import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileSpreadsheet } from "lucide-react";
import { ROLE_LABELS } from "@/components/admin/UsersPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiDownload, apiErrorMessage, apiGet } from "@/lib/api";
import type { AuditEntry } from "@/lib/types";
import { formatDateTime, useLang } from "@/lib/i18n";

const ACTION_LABELS: Record<string, string> = {
  "complaint.update": "Ubah pengaduan",
  "news.create": "Tambah berita",
  "news.update": "Ubah berita",
  "news.delete": "Hapus berita",
  "content.update": "Ubah konten",
  "content.reset": "Reset konten",
  "stats.upsert": "Simpan statistik",
  "stats.delete": "Hapus statistik",
  "user.role_change": "Ubah peran",
  "upload.create": "Unggah foto",
  "report.export": "Unduh laporan",
};

export default function AuditPanel() {
  const { lang } = useLang();
  const { getToken } = useAuth();
  const q = useQuery({
    queryKey: ["audit"],
    queryFn: async () => apiGet<AuditEntry[]>("/audit?limit=300", await getToken()),
    retry: false,
  });
  const rows = !q.isError && q.data ? q.data : [];

  const exportCsv = async () => {
    try {
      await apiDownload("/reports/audit.csv?sep=semicolon&header=true", await getToken(), "log-aktivitas.csv");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Gagal mengunduh log"));
    }
  };

  return (
    <div className="space-y-3" data-testid="admin-audit-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">300 aktivitas terakhir. Unduh CSV untuk periode tertentu di menu Laporan CSV.</p>
        <Button variant="outline" onClick={() => void exportCsv()} data-testid="audit-export-button">
          <FileSpreadsheet className="size-4" /> Unduh semua (CSV)
        </Button>
      </div>
      <div className="rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Waktu</TableHead>
              <TableHead>Pengguna</TableHead>
              <TableHead>Aksi</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Keterangan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground" data-testid="audit-empty">{q.isLoading ? "Memuat…" : "Belum ada aktivitas."}</TableCell></TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id} data-testid={`audit-row-${r.id}`}>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(r.ts, lang)}</TableCell>
                <TableCell className="text-sm">
                  {r.email ?? r.user_id}
                  <Badge variant="outline" className="ml-2">{ROLE_LABELS[r.role] ?? r.role}</Badge>
                </TableCell>
                <TableCell className="text-sm font-medium">{ACTION_LABELS[r.action] ?? r.action}</TableCell>
                <TableCell className="font-mono text-xs">{r.target_id}</TableCell>
                <TableCell className="max-w-xs truncate text-sm text-muted-foreground" title={r.summary}>{r.summary}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
