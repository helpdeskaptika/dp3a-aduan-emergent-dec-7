import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import StatusBadge from "@/components/site/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, apiGet } from "@/lib/api";
import type { ComplaintPublic } from "@/lib/types";
import { CATEGORY_LABELS, STATUSES, STATUS_LABELS, formatDate, formatDateTime, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STAGES = ["Baru", "Diverifikasi", "Dalam Proses", "Selesai"];

export default function Track() {
  const { tx, lang } = useLang();
  const [params, setParams] = useSearchParams();
  const ticket = (params.get("tiket") ?? "").trim().toUpperCase();
  const [input, setInput] = useState(ticket);

  const q = useQuery({
    queryKey: ["track", ticket],
    queryFn: () => apiGet<ComplaintPublic>(`/complaints/track/${encodeURIComponent(ticket)}`),
    enabled: ticket.length > 0,
    retry: false,
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = input.trim().toUpperCase();
    if (value) setParams({ tiket: value });
  };

  const data = q.isError ? null : q.data;
  const notFound = q.isError && q.error instanceof ApiError && q.error.status === 404;
  const throttled = q.isError && q.error instanceof ApiError && q.error.status === 429;
  const stageIdx = data ? STAGES.indexOf(data.status) : -1;

  return (
    <div data-testid="track-page">
      <PageHeader
        testId="track-header"
        overline={tx({ id: "Lacak Kasus", en: "Track Case" })}
        title={tx({ id: "Pantau perkembangan laporan Anda", en: "Follow the progress of your report" })}
        subtitle={tx({ id: "Masukkan nomor tiket yang Anda terima setelah mengirim pengaduan (contoh: DPU-2026-K7QM2-XH4PA). Riwayat kronologi tidak ditampilkan di sini demi kerahasiaan korban.", en: "Enter the ticket number you received after submitting your report (e.g. DPU-2026-K7QM2-XH4PA). The chronology is never shown here, to protect survivors' privacy." })}
      >
        <form onSubmit={onSubmit} className="mt-8 flex max-w-xl gap-2" data-testid="track-form">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="DPU-2026-XXXXX-XXXXX"
            maxLength={40}
            className="h-12 border-teal-700 bg-white/95 font-mono text-base text-slate-900 dark:bg-[#132321] dark:text-white"
            data-testid="track-ticket-input"
          />
          <Button type="submit" className="h-12 bg-orange-600 px-6 text-white hover:bg-orange-700" data-testid="track-submit-button">
            <Search className="size-4" /> {tx({ id: "Lacak", en: "Track" })}
          </Button>
        </form>
      </PageHeader>

      <section className="mx-auto max-w-4xl px-4 py-12">
        {!ticket && (
          <p className="text-center text-muted-foreground" data-testid="track-empty">
            {tx({ id: "Belum ada nomor tiket yang dicari.", en: "No ticket number searched yet." })}
          </p>
        )}
        {ticket && q.isLoading && <p className="text-center text-muted-foreground" data-testid="track-loading">{tx({ id: "Mencari…", en: "Searching…" })}</p>}
        {ticket && q.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" data-testid="track-not-found">
            {notFound
              ? tx({ id: `Nomor tiket ${ticket} tidak ditemukan. Periksa kembali penulisannya.`, en: `Ticket ${ticket} was not found. Please check the spelling.` })
              : throttled
                ? tx({ id: "Terlalu banyak percobaan pelacakan. Silakan coba lagi dalam 10 menit.", en: "Too many tracking attempts. Please try again in 10 minutes." })
                : tx({ id: "Layanan sedang tidak dapat dihubungi. Coba lagi nanti.", en: "The service is currently unreachable. Please try again later." })}
          </div>
        )}

        {data && (
          <div className="animate-fade-up space-y-6" data-testid="track-result">
            <div className="rounded-3xl border bg-card p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">{tx({ id: "Nomor Tiket", en: "Ticket Number" })}</p>
                  <p className="font-mono text-2xl font-extrabold text-teal-900 dark:text-teal-200" data-testid="track-result-ticket">{data.ticket_number}</p>
                </div>
                <StatusBadge status={data.status} className="px-3 py-1 text-sm" />
              </div>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">{tx({ id: "Kategori", en: "Category" })}</dt>
                  <dd className="font-semibold" data-testid="track-result-category">{tx(CATEGORY_LABELS[data.category] ?? { id: data.category, en: data.category })}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{tx({ id: "Kecamatan", en: "District" })}</dt>
                  <dd className="font-semibold">{data.kecamatan}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{tx({ id: "Dilaporkan", en: "Reported" })}</dt>
                  <dd className="font-semibold">{formatDate(data.created_at, lang)}</dd>
                </div>
              </dl>

              {/* Stage progress */}
              {data.status !== "Ditolak" && (
                <div className="mt-8 grid grid-cols-4 gap-2" data-testid="track-progress">
                  {STAGES.map((s, i) => (
                    <div key={s}>
                      <div className={cn("h-2 rounded-full", i <= stageIdx ? "bg-orange-500" : "bg-muted")} />
                      <p className={cn("mt-2 text-xs font-semibold", i <= stageIdx ? "text-orange-700 dark:text-orange-300" : "text-muted-foreground")}>
                        {tx(STATUS_LABELS[s])}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {data.officer_notes && (
                <div className="mt-8 rounded-2xl bg-teal-50 p-5 dark:bg-teal-950/40" data-testid="track-officer-notes">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                    {tx({ id: "Tanggapan Petugas", en: "Officer Response" })}
                  </p>
                  <p className="mt-2 leading-relaxed">{data.officer_notes}</p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border bg-card p-6 md:p-8">
              <h2 className="font-bold">{tx({ id: "Riwayat Penanganan", en: "Handling History" })}</h2>
              <ol className="mt-5 space-y-5 border-l-2 border-orange-200 pl-6 dark:border-teal-800" data-testid="track-history">
                {[...data.history_logs].reverse().map((log, i) => (
                  <li key={`${log.timestamp}-${i}`} className="relative">
                    <span className="absolute -left-[31px] top-1 size-3.5 rounded-full border-2 border-white bg-orange-500 dark:border-[#132321]" />
                    <div className="flex flex-wrap items-center gap-2">
                      {STATUSES.includes(log.status) && <StatusBadge status={log.status} />}
                      <span className="text-xs text-muted-foreground">{formatDateTime(log.timestamp, lang)} · {log.updated_by}</span>
                    </div>
                    {log.note && <p className="mt-1.5 text-sm leading-relaxed">{log.note}</p>}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
