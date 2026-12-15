import { useState } from "react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import SiteLogo from "@/components/site/SiteLogo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { apiErrorMessage, apiGet, apiPost, apiPut, apiUpload } from "@/lib/api";
import { SERVICE_ICONS, serviceIcon } from "@/lib/content";
import type { BilingualText, SiteContent, SiteContentInput, UploadOut } from "@/lib/types";

function BilingualField({
  label,
  value,
  onChange,
  multiline = false,
  testId,
}: {
  label: string;
  value: BilingualText;
  onChange: (v: BilingualText) => void;
  multiline?: boolean;
  testId: string;
}) {
  const Field = multiline ? Textarea : Input;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>{label} (Indonesia)</Label>
        <Field value={value.id} maxLength={2000} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, id: e.target.value })} data-testid={`${testId}-id-input`} />
      </div>
      <div className="space-y-1.5">
        <Label>{label} (English)</Label>
        <Field value={value.en} maxLength={2000} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, en: e.target.value })} data-testid={`${testId}-en-input`} />
      </div>
    </div>
  );
}

function RowShell({ children, onRemove, testId }: { children: React.ReactNode; onRemove: () => void; testId: string }) {
  return (
    <div className="flex gap-3 rounded-xl border p-3">
      <div className="flex-1 space-y-3">{children}</div>
      <Button variant="ghost" size="icon" aria-label="Hapus baris" onClick={onRemove} data-testid={testId}>
        <Trash2 className="size-4 text-red-600" />
      </Button>
    </div>
  );
}

const strip = (c: SiteContent): SiteContentInput => ({ hero: c.hero, about: c.about, services: c.services, contact: c.contact, branding: c.branding });

export default function ContentPanel() {
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<SiteContentInput | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploading, setUploading] = useState(false);

  const q = useQuery({ queryKey: ["content"], queryFn: () => apiGet<SiteContent>("/content"), retry: false });
  if (q.data && draft === null) setDraft(strip(q.data));

  const onSaved = (data: SiteContent, message: string) => {
    qc.setQueryData(["content"], data);
    setDraft(strip(data));
    toast.success(message);
  };

  const save = useMutation({
    mutationFn: async (body: SiteContentInput) => apiPut<SiteContent>("/content", body, await getToken()),
    onSuccess: (data) => onSaved(data, "Konten halaman disimpan dan langsung tampil di situs"),
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal menyimpan konten")),
  });
  const reset = useMutation({
    mutationFn: async () => apiPost<SiteContent>("/content/reset", undefined, await getToken()),
    onSuccess: (data) => {
      setConfirmReset(false);
      onSaved(data, "Konten dikembalikan ke bawaan");
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal mengembalikan konten")),
  });

  if (!draft) return <p className="text-muted-foreground" data-testid="content-loading">{q.isError ? "Gagal memuat konten." : "Memuat konten…"}</p>;

  const set = (next: Partial<SiteContentInput>) => setDraft({ ...draft, ...next });

  const onLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran logo maksimal 5 MB");
      return;
    }
    setUploading(true);
    try {
      const out = await apiUpload<UploadOut>("/uploads", file, await getToken());
      setDraft((d) => (d ? { ...d, branding: { ...d.branding, logo_url: out.url } } : d));
      toast.success("Logo diunggah — klik Simpan Konten untuk menerapkan");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Gagal mengunggah logo"));
    } finally {
      setUploading(false);
    }
  };
  const about = draft.about;

  return (
    <div className="space-y-4" data-testid="admin-content-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Ubah teks halaman publik. Perubahan tampil setelah disimpan.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setConfirmReset(true)} data-testid="content-reset-button">
            <RotateCcw className="size-4" /> Kembalikan bawaan
          </Button>
          <Button onClick={() => save.mutate(draft)} disabled={save.isPending} className="bg-orange-600 text-white hover:bg-orange-700" data-testid="content-save-button">
            <Save className="size-4" /> {save.isPending ? "Menyimpan…" : "Simpan Konten"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="branding">
        <TabsList className="flex-wrap">
          <TabsTrigger value="branding" data-testid="content-tab-branding">Logo & Identitas</TabsTrigger>
          <TabsTrigger value="hero" data-testid="content-tab-hero">Beranda</TabsTrigger>
          <TabsTrigger value="about" data-testid="content-tab-about">Profil</TabsTrigger>
          <TabsTrigger value="services" data-testid="content-tab-services">Layanan</TabsTrigger>
          <TabsTrigger value="contact" data-testid="content-tab-contact">Kontak</TabsTrigger>
        </TabsList>

        <TabsContent value="branding" className="mt-4 space-y-5 rounded-2xl border bg-card p-5">
          <div className="space-y-2">
            <Label>Logo instansi</Label>
            <div className="flex flex-wrap items-center gap-4">
              <SiteLogo logoUrl={draft.branding.logo_url} className="size-20" testId="content-logo-preview" />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
                <ImagePlus className="size-4" /> {uploading ? "Mengunggah…" : "Unggah logo"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onLogo} disabled={uploading} data-testid="content-logo-input" />
              </label>
              {draft.branding.logo_url && (
                <Button variant="ghost" size="sm" onClick={() => set({ branding: { ...draft.branding, logo_url: "" } })} data-testid="content-logo-remove-button">
                  Pakai logo bawaan
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">PNG berlatar transparan disarankan, bentuk persegi, maks. 5 MB. Tampil di header dan footer setelah Simpan Konten.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="content-brand-name">Nama instansi (header & footer)</Label>
            <Input id="content-brand-name" maxLength={80} value={draft.branding.name} onChange={(e) => set({ branding: { ...draft.branding, name: e.target.value } })} data-testid="content-brand-name-input" />
          </div>
          <BilingualField label="Subjudul di bawah nama" value={draft.branding.tagline} onChange={(v) => set({ branding: { ...draft.branding, tagline: v } })} testId="content-brand-tagline" />
        </TabsContent>

        <TabsContent value="hero" className="mt-4 space-y-4 rounded-2xl border bg-card p-5">
          <BilingualField label="Judul utama" value={draft.hero.title} onChange={(v) => set({ hero: { ...draft.hero, title: v } })} testId="content-hero-title" />
          <BilingualField label="Deskripsi utama" multiline value={draft.hero.subtitle} onChange={(v) => set({ hero: { ...draft.hero, subtitle: v } })} testId="content-hero-subtitle" />
        </TabsContent>

        <TabsContent value="about" className="mt-4 space-y-6 rounded-2xl border bg-card p-5">
          <BilingualField label="Visi" multiline value={about.vision} onChange={(v) => set({ about: { ...about, vision: v } })} testId="content-vision" />

          {([
            ["missions", "Misi"],
            ["structure", "Struktur organisasi"],
          ] as const).map(([key, label]) => (
            <div key={key} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{label}</h3>
                <Button variant="outline" size="sm" onClick={() => set({ about: { ...about, [key]: [...about[key], { id: "", en: "" }] } })} data-testid={`content-${key}-add-button`}>
                  <Plus className="size-4" /> Tambah
                </Button>
              </div>
              {about[key].map((item, i) => (
                <RowShell key={i} testId={`content-${key}-remove-${i}`} onRemove={() => set({ about: { ...about, [key]: about[key].filter((_, j) => j !== i) } })}>
                  <BilingualField label={`${label} ${i + 1}`} value={item} onChange={(v) => set({ about: { ...about, [key]: about[key].map((x, j) => (j === i ? v : x)) } })} testId={`content-${key}-${i}`} />
                </RowShell>
              ))}
            </div>
          ))}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Dasar hukum</h3>
              <Button variant="outline" size="sm" onClick={() => set({ about: { ...about, legal: [...about.legal, ""] } })} data-testid="content-legal-add-button">
                <Plus className="size-4" /> Tambah
              </Button>
            </div>
            {about.legal.map((item, i) => (
              <RowShell key={i} testId={`content-legal-remove-${i}`} onRemove={() => set({ about: { ...about, legal: about.legal.filter((_, j) => j !== i) } })}>
                <Input value={item} maxLength={300} onChange={(e) => set({ about: { ...about, legal: about.legal.map((x, j) => (j === i ? e.target.value : x)) } })} data-testid={`content-legal-${i}-input`} />
              </RowShell>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="services" className="mt-4 space-y-3 rounded-2xl border bg-card p-5">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => set({ services: [...draft.services, { icon: "heart-handshake", title: { id: "", en: "" }, desc: { id: "", en: "" } }] })} data-testid="content-services-add-button">
              <Plus className="size-4" /> Tambah layanan
            </Button>
          </div>
          {draft.services.map((s, i) => {
            const update = (patch: Partial<typeof s>) => set({ services: draft.services.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <RowShell key={i} testId={`content-service-remove-${i}`} onRemove={() => set({ services: draft.services.filter((_, j) => j !== i) })}>
                <div className="flex items-center gap-3">
                  <Label>Ikon</Label>
                  <Select value={s.icon} onValueChange={(v: string) => update({ icon: v })}>
                    <SelectTrigger className="w-48" data-testid={`content-service-${i}-icon-select`}>
                      <SelectValue>{(v) => { const Icon = serviceIcon(String(v)); return <span className="flex items-center gap-2"><Icon className="size-4" />{String(v)}</span>; }}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SERVICE_ICONS).map(([name, Icon]) => (
                        <SelectItem key={name} value={name}><span className="flex items-center gap-2"><Icon className="size-4" />{name}</span></SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <BilingualField label="Nama layanan" value={s.title} onChange={(v) => update({ title: v })} testId={`content-service-${i}-title`} />
                <BilingualField label="Deskripsi" multiline value={s.desc} onChange={(v) => update({ desc: v })} testId={`content-service-${i}-desc`} />
              </RowShell>
            );
          })}
        </TabsContent>

        <TabsContent value="contact" className="mt-4 space-y-4 rounded-2xl border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            {([
              ["sapa", "Hotline (mis. 129)", 30],
              ["wa", "WhatsApp", 40],
              ["email", "Email", 120],
            ] as const).map(([key, label, max]) => (
              <div key={key} className="space-y-1.5">
                <Label>{label}</Label>
                <Input value={draft.contact[key]} maxLength={max} onChange={(e) => set({ contact: { ...draft.contact, [key]: e.target.value } })} data-testid={`content-contact-${key}-input`} />
              </div>
            ))}
          </div>
          <BilingualField label="Alamat" value={draft.contact.address} onChange={(v) => set({ contact: { ...draft.contact, address: v } })} testId="content-contact-address" />
          <BilingualField label="Jam layanan" value={draft.contact.hours} onChange={(v) => set({ contact: { ...draft.contact, hours: v } })} testId="content-contact-hours" />
        </TabsContent>
      </Tabs>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent data-testid="content-reset-dialog">
          <DialogHeader>
            <DialogTitle>Kembalikan konten bawaan?</DialogTitle>
            <DialogDescription>Semua teks beranda, profil, layanan, dan kontak akan diganti dengan versi awal.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>Batal</Button>
            <Button variant="destructive" onClick={() => reset.mutate()} disabled={reset.isPending} data-testid="content-reset-confirm-button">Kembalikan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
