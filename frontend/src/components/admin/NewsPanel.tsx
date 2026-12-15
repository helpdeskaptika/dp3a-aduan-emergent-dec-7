import { useState } from "react";
import type { ChangeEvent } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { FilterSelect } from "@/components/admin/ComplaintsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiDelete, apiErrorMessage, apiGet, apiPost, apiPut, apiUpload } from "@/lib/api";
import type { NewsArticle, NewsInput, UploadOut } from "@/lib/types";
import { NEWS_CATEGORY_LABELS, formatDate, useLang } from "@/lib/i18n";

const EMPTY: NewsInput = {
  title_id: "",
  title_en: "",
  summary_id: "",
  summary_en: "",
  content_id: "",
  content_en: "",
  category: "Edukasi",
  image_url: "",
  author: "Humas DP3A Kab. Dompu",
  read_time_minutes: 3,
};

function toInput(a: NewsArticle): NewsInput {
  const { title_id, title_en, summary_id, summary_en, content_id, content_en, category, image_url, author, read_time_minutes } = a;
  return { title_id, title_en, summary_id, summary_en, content_id, content_en, category, image_url, author, read_time_minutes };
}

export default function NewsPanel() {
  const { tx, lang } = useLang();
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: NewsInput } | null>(null);
  const [deleting, setDeleting] = useState<NewsArticle | null>(null);
  const [uploading, setUploading] = useState(false);

  const newsQ = useQuery({ queryKey: ["news", "all"], queryFn: () => apiGet<NewsArticle[]>("/news"), retry: false });
  const rows = !newsQ.isError && newsQ.data ? newsQ.data : [];

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["news"] });
    void qc.invalidateQueries({ queryKey: ["news-detail"] });
  };

  const save = useMutation({
    mutationFn: async (payload: { id: string | null; form: NewsInput }) => {
      const token = await getToken();
      return payload.id
        ? apiPut<NewsArticle>(`/news/${payload.id}`, payload.form, token)
        : apiPost<NewsArticle>("/news", payload.form, token);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Berita disimpan");
      setEditing(null);
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal menyimpan berita")),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => apiDelete<void>(`/news/${id}`, await getToken()),
    onSuccess: () => {
      invalidate();
      toast.success("Berita dihapus");
      setDeleting(null);
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal menghapus berita")),
  });

  const setField = <K extends keyof NewsInput>(key: K, value: NewsInput[K]) =>
    setEditing((e) => (e ? { ...e, form: { ...e.form, [key]: value } } : e));

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5 MB");
      return;
    }
    setUploading(true);
    try {
      const out = await apiUpload<UploadOut>("/uploads", file, await getToken());
      setField("image_url", out.url);
      toast.success("Foto diunggah");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Gagal mengunggah foto"));
    } finally {
      setUploading(false);
    }
  };

  const form = editing?.form;

  return (
    <div className="space-y-4" data-testid="admin-news-panel">
      <div className="flex justify-end">
        <Button onClick={() => setEditing({ id: null, form: EMPTY })} className="bg-orange-600 text-white hover:bg-orange-700" data-testid="news-add-button">
          <Plus className="size-4" /> Tambah Berita
        </Button>
      </div>
      <div className="rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Foto</TableHead>
              <TableHead>Judul</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground" data-testid="news-admin-empty">
                  {newsQ.isLoading ? "Memuat…" : "Belum ada berita."}
                </TableCell>
              </TableRow>
            )}
            {rows.map((a) => (
              <TableRow key={a.id} data-testid={`news-admin-row-${a.slug}`}>
                <TableCell>
                  {a.image_url ? <img src={a.image_url} alt="" className="h-12 w-16 rounded-md object-cover" /> : <span className="text-xs text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="max-w-md font-medium">{a.title_id}</TableCell>
                <TableCell><Badge variant="outline">{tx(NEWS_CATEGORY_LABELS[a.category] ?? { id: a.category, en: a.category })}</Badge></TableCell>
                <TableCell>{formatDate(a.created_at, lang)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" aria-label="Ubah" onClick={() => setEditing({ id: a.id, form: toInput(a) })} data-testid={`news-edit-button-${a.slug}`}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Hapus" onClick={() => setDeleting(a)} data-testid={`news-delete-button-${a.slug}`}>
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open: boolean) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl" data-testid="news-editor-dialog">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Ubah Berita" : "Tambah Berita"}</DialogTitle>
            <DialogDescription>Kolom bahasa Inggris boleh dikosongkan — akan memakai teks Indonesia.</DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Foto utama</Label>
                <div className="flex flex-wrap items-center gap-3">
                  {form.image_url ? (
                    <img src={form.image_url} alt="" className="h-24 w-36 rounded-lg object-cover" data-testid="news-image-preview" />
                  ) : (
                    <div className="flex h-24 w-36 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">Belum ada foto</div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
                    <ImagePlus className="size-4" /> {uploading ? "Mengunggah…" : "Unggah dari perangkat"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} disabled={uploading} data-testid="news-image-input" />
                  </label>
                  {form.image_url && (
                    <Button variant="ghost" size="sm" onClick={() => setField("image_url", "")} data-testid="news-image-remove-button">Hapus foto</Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">JPG, PNG, atau WEBP, maks. 5 MB.</p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="news-title-id">Judul (Indonesia) *</Label>
                <Input id="news-title-id" maxLength={200} value={form.title_id} onChange={(e) => setField("title_id", e.target.value)} data-testid="news-title-id-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="news-title-en">Judul (English)</Label>
                <Input id="news-title-en" maxLength={200} value={form.title_en} onChange={(e) => setField("title_en", e.target.value)} data-testid="news-title-en-input" />
              </div>
              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <FilterSelect
                  testId="news-category-select"
                  value={form.category}
                  onChange={(v) => setField("category", v)}
                  placeholder={tx(NEWS_CATEGORY_LABELS.Edukasi)}
                  allValue="Edukasi"
                  options={Object.keys(NEWS_CATEGORY_LABELS).filter((c) => c !== "Edukasi").map((c) => ({ value: c, label: tx(NEWS_CATEGORY_LABELS[c]) }))}
                />
              </div>
              <div className="grid grid-cols-[1fr_6rem] gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="news-author">Penulis</Label>
                  <Input id="news-author" maxLength={120} value={form.author} onChange={(e) => setField("author", e.target.value)} data-testid="news-author-input" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="news-read">Menit baca</Label>
                  <Input id="news-read" type="number" min={1} max={60} value={form.read_time_minutes} onChange={(e) => setField("read_time_minutes", Math.max(1, Math.min(60, Number(e.target.value) || 1)))} data-testid="news-read-input" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="news-summary-id">Ringkasan (Indonesia) *</Label>
                <Textarea id="news-summary-id" rows={3} maxLength={600} value={form.summary_id} onChange={(e) => setField("summary_id", e.target.value)} data-testid="news-summary-id-input" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="news-summary-en">Ringkasan (English)</Label>
                <Textarea id="news-summary-en" rows={3} maxLength={600} value={form.summary_en} onChange={(e) => setField("summary_en", e.target.value)} data-testid="news-summary-en-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="news-content-id">Isi berita (Indonesia) * — pisahkan paragraf dengan baris kosong</Label>
                <Textarea id="news-content-id" rows={8} maxLength={30000} value={form.content_id} onChange={(e) => setField("content_id", e.target.value)} data-testid="news-content-id-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="news-content-en">Isi berita (English)</Label>
                <Textarea id="news-content-en" rows={5} maxLength={30000} value={form.content_en} onChange={(e) => setField("content_en", e.target.value)} data-testid="news-content-en-input" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} data-testid="news-cancel-button">Batal</Button>
            <Button onClick={() => editing && save.mutate(editing)} disabled={save.isPending || uploading} className="bg-orange-600 text-white hover:bg-orange-700" data-testid="news-save-button">
              {save.isPending ? "Menyimpan…" : "Simpan Berita"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open: boolean) => { if (!open) setDeleting(null); }}>
        <DialogContent data-testid="news-delete-dialog">
          <DialogHeader>
            <DialogTitle>Hapus berita?</DialogTitle>
            <DialogDescription>"{deleting?.title_id}" tidak akan tampil lagi di situs. Catatan tetap tersimpan di log aktivitas.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Batal</Button>
            <Button variant="destructive" onClick={() => deleting && remove.mutate(deleting.id)} disabled={remove.isPending} data-testid="news-delete-confirm-button">
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
