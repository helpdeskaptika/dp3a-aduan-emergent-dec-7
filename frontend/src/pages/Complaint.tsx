import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Copy, EyeOff, Lock, UserRound } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError, apiPost } from "@/lib/api";
import type { ComplaintCreateInput, ComplaintPublic } from "@/lib/types";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  KECAMATAN,
  VICTIM_CATEGORIES,
  VICTIM_LABELS,
  useLang,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FormState {
  is_anonymous: boolean;
  reporter_name: string;
  reporter_phone: string;
  reporter_email: string;
  victim_category: string;
  category: string;
  kecamatan: string;
  incident_date: string;
  chronology: string;
  evidence_link: string;
  needs_emergency_shelter: boolean;
  needs_psychological_aid: boolean;
  needs_legal_aid: boolean;
}

const EMPTY: FormState = {
  is_anonymous: false,
  reporter_name: "",
  reporter_phone: "",
  reporter_email: "",
  victim_category: "Perempuan Dewasa",
  category: "",
  kecamatan: "",
  incident_date: "",
  chronology: "",
  evidence_link: "",
  needs_emergency_shelter: false,
  needs_psychological_aid: false,
  needs_legal_aid: false,
};

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.body && typeof err.body === "object" && "detail" in err.body) {
    const detail = (err.body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string };
      if (first.msg) return first.msg.replace(/^Value error, /, "");
    }
  }
  return fallback;
}

export default function Complaint() {
  const { tx } = useLang();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [result, setResult] = useState<ComplaintPublic | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const mutation = useMutation({
    mutationFn: (payload: ComplaintCreateInput) => apiPost<ComplaintPublic>("/complaints", payload),
    onSuccess: (data) => {
      setResult(data);
      setForm(EMPTY);
      toast.success(tx({ id: "Pengaduan berhasil dikirim", en: "Report submitted successfully" }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (err) => {
      toast.error(errorMessage(err, tx({ id: "Gagal mengirim pengaduan. Coba lagi.", en: "Failed to submit report. Please try again." })));
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.category || !form.kecamatan || !form.incident_date) {
      toast.error(tx({ id: "Lengkapi kategori, kecamatan, dan tanggal kejadian.", en: "Please complete category, district, and incident date." }));
      return;
    }
    if (!form.is_anonymous && !form.reporter_name.trim()) {
      toast.error(tx({ id: "Nama pelapor wajib diisi, atau pilih mode anonim.", en: "Reporter name is required, or choose anonymous mode." }));
      return;
    }
    if (form.chronology.trim().length < 20) {
      toast.error(tx({ id: "Kronologi minimal 20 karakter.", en: "Chronology must be at least 20 characters." }));
      return;
    }
    mutation.mutate({
      is_anonymous: form.is_anonymous,
      reporter_name: form.is_anonymous ? null : form.reporter_name.trim(),
      reporter_phone: form.is_anonymous ? null : form.reporter_phone.trim() || null,
      reporter_email: form.is_anonymous ? null : form.reporter_email.trim() || null,
      victim_category: form.victim_category,
      category: form.category,
      kecamatan: form.kecamatan,
      incident_date: form.incident_date,
      chronology: form.chronology.trim(),
      evidence_links: form.evidence_link.trim() ? [form.evidence_link.trim()] : [],
      needs_emergency_shelter: form.needs_emergency_shelter,
      needs_psychological_aid: form.needs_psychological_aid,
      needs_legal_aid: form.needs_legal_aid,
    });
  };

  const copyTicket = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.ticket_number);
      toast.success(tx({ id: "Nomor tiket disalin", en: "Ticket number copied" }));
    } catch {
      toast.error(tx({ id: "Gagal menyalin, catat secara manual.", en: "Copy failed, please note it manually." }));
    }
  };

  return (
    <div data-testid="complaint-page">
      <PageHeader
        testId="complaint-header"
        overline={tx({ id: "Lapor Pengaduan", en: "Submit Report" })}
        title={tx({ id: "Formulir Pengaduan Kekerasan Perempuan & Anak", en: "Women & Children Violence Report Form" })}
        subtitle={tx({
          id: "Laporan Anda akan diverifikasi petugas UPTD PPA maksimal 1x24 jam. Dalam keadaan darurat, segera hubungi SAPA 129.",
          en: "Your report will be verified by UPTD PPA officers within 24 hours. In an emergency, call SAPA 129 immediately.",
        })}
      />

      <section className="mx-auto max-w-4xl px-4 py-12">
        {result && (
          <div className="animate-fade-up mb-10 rounded-3xl border-2 border-emerald-300 bg-emerald-50 p-8 dark:border-emerald-800 dark:bg-emerald-950/40" data-testid="complaint-success">
            <CheckCircle2 className="size-9 text-emerald-600" />
            <h2 className="mt-3 text-2xl font-bold text-emerald-900 dark:text-emerald-200">
              {tx({ id: "Pengaduan Anda telah diterima", en: "Your report has been received" })}
            </h2>
            <p className="mt-2 text-emerald-900/80 dark:text-emerald-200/80">
              {tx({ id: "Simpan nomor tiket berikut untuk melacak perkembangan laporan Anda:", en: "Keep the ticket number below to track the progress of your report:" })}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-xl bg-white px-5 py-3 font-mono text-2xl font-extrabold tracking-wider text-teal-900 shadow-sm dark:bg-[#0B1514] dark:text-teal-200" data-testid="complaint-ticket-number">
                {result.ticket_number}
              </span>
              <Button variant="outline" onClick={copyTicket} data-testid="complaint-copy-ticket-button">
                <Copy className="size-4" /> {tx({ id: "Salin", en: "Copy" })}
              </Button>
              <Link to={`/lacak?tiket=${result.ticket_number}`} className={buttonVariants()} data-testid="complaint-track-link">
                {tx({ id: "Lacak Sekarang", en: "Track Now" })}
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-8 rounded-3xl border bg-card p-6 shadow-sm md:p-10" data-testid="complaint-form">
          {/* Mode */}
          <div>
            <Label className="text-base font-bold">{tx({ id: "1. Mode Pelaporan", en: "1. Reporting Mode" })}</Label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                { anon: false, icon: UserRound, title: { id: "Beridentitas", en: "Identified" }, desc: { id: "Petugas dapat menghubungi Anda untuk tindak lanjut.", en: "Officers can contact you for follow-up." } },
                { anon: true, icon: EyeOff, title: { id: "Anonim", en: "Anonymous" }, desc: { id: "Identitas tidak disimpan. Pantau lewat nomor tiket.", en: "No identity stored. Follow up via ticket number." } },
              ].map((opt) => (
                <button
                  type="button"
                  key={String(opt.anon)}
                  onClick={() => set("is_anonymous", opt.anon)}
                  data-testid={opt.anon ? "complaint-mode-anonymous" : "complaint-mode-identified"}
                  className={cn(
                    "flex gap-3 rounded-2xl border-2 p-4 text-left transition-colors",
                    form.is_anonymous === opt.anon
                      ? "border-orange-500 bg-orange-50 dark:bg-orange-950/30"
                      : "border-border hover:border-orange-300",
                  )}
                >
                  <opt.icon className={cn("mt-0.5 size-5 shrink-0", form.is_anonymous === opt.anon ? "text-orange-600" : "text-muted-foreground")} />
                  <span>
                    <span className="block font-bold">{tx(opt.title)}</span>
                    <span className="block text-sm text-muted-foreground">{tx(opt.desc)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Identity */}
          {!form.is_anonymous && (
            <div className="grid gap-4 sm:grid-cols-3" data-testid="complaint-identity-fields">
              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="reporter_name">{tx({ id: "Nama Pelapor *", en: "Reporter Name *" })}</Label>
                <Input id="reporter_name" maxLength={120} value={form.reporter_name} onChange={(e) => set("reporter_name", e.target.value)} data-testid="complaint-name-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="reporter_phone">{tx({ id: "No. HP / WhatsApp", en: "Phone / WhatsApp" })}</Label>
                <Input id="reporter_phone" maxLength={30} value={form.reporter_phone} onChange={(e) => set("reporter_phone", e.target.value)} data-testid="complaint-phone-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="reporter_email">Email</Label>
                <Input id="reporter_email" type="email" value={form.reporter_email} onChange={(e) => set("reporter_email", e.target.value)} data-testid="complaint-email-input" />
              </div>
            </div>
          )}
          {form.is_anonymous && (
            <p className="flex items-center gap-2 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:bg-teal-950/40 dark:text-teal-200" data-testid="complaint-anonymous-notice">
              <Lock className="size-4" />
              {tx({ id: "Mode anonim aktif — nama dan kontak Anda tidak akan disimpan.", en: "Anonymous mode on — your name and contact will not be stored." })}
            </p>
          )}

          {/* Incident */}
          <div>
            <Label className="text-base font-bold">{tx({ id: "2. Detail Kejadian", en: "2. Incident Details" })}</Label>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{tx({ id: "Kategori Pengaduan *", en: "Report Category *" })}</Label>
                <Select value={form.category} onValueChange={(v: string) => set("category", v)}>
                  <SelectTrigger className="w-full" data-testid="complaint-category-select">
                    <SelectValue>{(v) => (v ? tx(CATEGORY_LABELS[v as string]) : tx({ id: "Pilih kategori", en: "Select category" }))}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} data-testid={`complaint-category-option-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
                        {tx(CATEGORY_LABELS[c])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{tx({ id: "Korban *", en: "Victim *" })}</Label>
                <Select value={form.victim_category} onValueChange={(v: string) => set("victim_category", v)}>
                  <SelectTrigger className="w-full" data-testid="complaint-victim-select">
                    <SelectValue>{(v) => tx(VICTIM_LABELS[v as string] ?? { id: String(v), en: String(v) })}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {VICTIM_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{tx(VICTIM_LABELS[c])}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{tx({ id: "Kecamatan *", en: "District *" })}</Label>
                <Select value={form.kecamatan} onValueChange={(v: string) => set("kecamatan", v)}>
                  <SelectTrigger className="w-full" data-testid="complaint-kecamatan-select">
                    <SelectValue>{(v) => (v ? String(v) : tx({ id: "Pilih kecamatan", en: "Select district" }))}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {KECAMATAN.map((k) => (
                      <SelectItem key={k} value={k} data-testid={`complaint-kecamatan-option-${k.toLowerCase().replace(/[^a-z]+/g, "")}`}>{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="incident_date">{tx({ id: "Tanggal Kejadian *", en: "Incident Date *" })}</Label>
                <Input id="incident_date" type="date" value={form.incident_date} onChange={(e) => set("incident_date", e.target.value)} data-testid="complaint-date-input" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="chronology">{tx({ id: "Kronologi Kejadian * (min. 20 karakter)", en: "Incident Chronology * (min. 20 characters)" })}</Label>
                <Textarea
                  id="chronology"
                  rows={6}
                  maxLength={5000}
                  value={form.chronology}
                  onChange={(e) => set("chronology", e.target.value)}
                  placeholder={tx({ id: "Ceritakan apa yang terjadi, di mana, kapan, dan siapa yang terlibat…", en: "Describe what happened, where, when, and who was involved…" })}
                  data-testid="complaint-chronology-input"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="evidence">{tx({ id: "Tautan Bukti (opsional)", en: "Evidence Link (optional)" })}</Label>
                <Input id="evidence" maxLength={500} placeholder="https://drive.google.com/…" value={form.evidence_link} onChange={(e) => set("evidence_link", e.target.value)} data-testid="complaint-evidence-input" />
              </div>
            </div>
          </div>

          {/* Needs */}
          <div>
            <Label className="text-base font-bold">{tx({ id: "3. Kebutuhan Pendampingan", en: "3. Support Needed" })}</Label>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {([
                ["needs_emergency_shelter", { id: "Rumah aman / shelter", en: "Safe house / shelter" }],
                ["needs_psychological_aid", { id: "Konseling psikologis", en: "Psychological counselling" }],
                ["needs_legal_aid", { id: "Pendampingan hukum", en: "Legal aid" }],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm">
                  <Checkbox checked={form[key]} onCheckedChange={(c: boolean) => set(key, c === true)} data-testid={`complaint-${key.replace(/_/g, "-")}-checkbox`} />
                  {tx(label)}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse items-start justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="size-4" />
              {tx({ id: "Data Anda dilindungi dan hanya dapat diakses petugas berwenang.", en: "Your data is protected and only accessible to authorised officers." })}
            </p>
            <Button type="submit" size="lg" disabled={mutation.isPending} className="bg-orange-600 px-8 text-white hover:bg-orange-700" data-testid="complaint-submit-button">
              {mutation.isPending ? tx({ id: "Mengirim…", en: "Submitting…" }) : tx({ id: "Kirim Pengaduan", en: "Submit Report" })}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
