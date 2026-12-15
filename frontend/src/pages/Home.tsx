import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Lock, MessageCircle, Phone, Search, ShieldCheck } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { CaseStat, NewsArticle } from "@/lib/types";
import { FLOW_STEPS, NEWS_CATEGORY_LABELS, formatDate, useLang } from "@/lib/i18n";
import { serviceIcon, useSiteContent, waLink } from "@/lib/content";

const HERO_IMG =
  "https://images.unsplash.com/photo-1604881991720-f91add269bed?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

export default function Home() {
  const { tx, lang } = useLang();
  const site = useSiteContent();
  const CONTACTS = site.contact;
  const statsQ = useQuery({ queryKey: ["stats"], queryFn: () => apiGet<CaseStat[]>("/stats"), retry: false });
  const newsQ = useQuery({ queryKey: ["news", "all"], queryFn: () => apiGet<NewsArticle[]>("/news"), retry: false });

  const latest = !statsQ.isError && statsQ.data && statsQ.data.length > 0 ? statsQ.data[statsQ.data.length - 1] : null;
  const rate = latest && latest.total_cases > 0 ? Math.round((latest.resolved_cases / latest.total_cases) * 1000) / 10 : null;
  const news = !newsQ.isError && newsQ.data ? newsQ.data.slice(0, 3) : [];

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#082F2C] text-white">
        <div className="pointer-events-none absolute -left-24 top-10 size-96 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-700 bg-teal-900/60 px-3 py-1 text-xs font-semibold text-teal-100">
              <ShieldCheck className="size-3.5 text-amber-400" />
              {tx({ id: "Layanan Resmi DP3A Kab. Dompu", en: "Official Service of DP3A Dompu Regency" })}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight md:text-[56px]" data-testid="hero-title">
              {tx(site.hero.title)}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-200" data-testid="hero-subtitle">
              {tx(site.hero.subtitle)}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/pengaduan"
                data-testid="hero-report-button"
                className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-bold text-white shadow-lg shadow-orange-900/30 transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-orange-700"
              >
                {tx({ id: "Buat Pengaduan Sekarang", en: "Submit a Report Now" })}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/lacak"
                data-testid="hero-track-button"
                className="inline-flex items-center gap-2 rounded-full border border-teal-600 px-6 py-3 font-semibold text-teal-50 transition-colors hover:bg-teal-900"
              >
                <Search className="size-4" />
                {tx({ id: "Lacak Tiket Laporan", en: "Track Your Ticket" })}
              </Link>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-teal-200">
              <Lock className="size-4 text-amber-400" />
              {tx({ id: "Identitas pelapor dijamin kerahasiaannya.", en: "Reporter identity is kept strictly confidential." })}
            </p>
          </div>

          <div className="animate-fade-up relative [animation-delay:120ms]">
            <img
              src={HERO_IMG}
              alt={tx({ id: "Dua tangan saling menggenggam", en: "Two hands holding each other" })}
              className="h-72 w-full rounded-3xl object-cover shadow-2xl md:h-96"
            />
            <div className="absolute -bottom-6 left-4 right-4 rounded-2xl border border-white/20 bg-white/95 p-5 text-slate-900 shadow-xl backdrop-blur md:left-auto md:right-[-12px] md:w-72 dark:bg-[#132321]/95 dark:text-slate-100" data-testid="hero-emergency-card">
              <p className="text-xs font-bold uppercase tracking-wider text-red-600">
                {tx({ id: "Darurat? Hubungi segera", en: "Emergency? Call now" })}
              </p>
              <a href={`tel:${CONTACTS.sapa}`} className="mt-1 flex items-center gap-2 text-2xl font-extrabold" data-testid="hero-sapa-link">
                <Phone className="size-5 text-red-600" /> SAPA {CONTACTS.sapa}
              </a>
              <a
                href={waLink(CONTACTS.wa)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300"
                data-testid="hero-wa-link"
              >
                <MessageCircle className="size-4" /> WhatsApp {CONTACTS.wa}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK STATS */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="grid gap-4 sm:grid-cols-3" data-testid="home-quick-stats">
          <div className="rounded-2xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">{tx({ id: "Kasus ditangani tahun ini", en: "Cases handled this year" })}</p>
            <p className="mt-1 text-4xl font-extrabold text-teal-900 dark:text-teal-200" data-testid="home-stat-total">
              {latest ? latest.total_cases : "—"}
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">{tx({ id: "Tingkat penyelesaian", en: "Resolution rate" })}</p>
            <p className="mt-1 text-4xl font-extrabold text-orange-600" data-testid="home-stat-rate">
              {rate !== null ? `${rate}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">{tx({ id: "Biaya layanan", en: "Service cost" })}</p>
            <p className="mt-1 text-4xl font-extrabold text-teal-900 dark:text-teal-200">{tx({ id: "Gratis", en: "Free" })}</p>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
              {tx({ id: "Layanan Kami", en: "Our Services" })}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">{tx({ id: "Pendampingan menyeluruh untuk korban", en: "End-to-end support for survivors" })}</h2>
          </div>
          <Link to="/layanan" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300" data-testid="home-services-link">
            {tx({ id: "Semua layanan", en: "All services" })} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {site.services.slice(0, 6).map((s, i) => {
            const Icon = serviceIcon(s.icon);
            return (
            <div
              key={s.title.id}
              data-testid={`home-service-card-${i}`}
              className="group rounded-2xl border bg-card p-6 transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition-colors group-hover:bg-orange-600 group-hover:text-white dark:bg-orange-950/40">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-bold">{tx(s.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tx(s.desc)}</p>
            </div>
          );
          })}
        </div>
      </section>

      {/* FLOW */}
      <section className="bg-[#FFF7ED] py-20 dark:bg-[#132321]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
              {tx({ id: "Alur Pengaduan", en: "Reporting Flow" })}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-orange-950 dark:text-orange-100">
              {tx({ id: "Lima langkah dari laporan hingga pemulihan", en: "Five steps from report to recovery" })}
            </h2>
            <p className="mt-4 leading-relaxed text-orange-900/80 dark:text-slate-300">
              {tx({
                id: "Setiap laporan ditangani petugas UPTD PPA yang terlatih, dengan prinsip kerahasiaan dan kepentingan terbaik korban.",
                en: "Every report is handled by trained UPTD PPA officers under principles of confidentiality and the survivor's best interest.",
              })}
            </p>
          </div>
          <ol className="space-y-4" data-testid="home-flow-steps">
            {FLOW_STEPS.map((step, i) => (
              <li key={step.id} className="flex gap-4 rounded-2xl border border-orange-200/60 bg-white p-5 dark:border-teal-900 dark:bg-[#0B1514]">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-900 text-sm font-bold text-amber-400">{i + 1}</span>
                <p className="leading-relaxed">{tx(step)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* NEWS */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
              {tx({ id: "Berita & Edukasi", en: "News & Education" })}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">{tx({ id: "Kabar terbaru dari DP3A", en: "Latest from DP3A" })}</h2>
          </div>
          <Link to="/berita" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300" data-testid="home-news-link">
            {tx({ id: "Semua berita", en: "All news" })} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {news.length === 0 && (
            <p className="text-sm text-muted-foreground" data-testid="home-news-empty">
              {tx({ id: "Berita belum tersedia.", en: "No news available yet." })}
            </p>
          )}
          {news.map((a) => (
            <Link
              key={a.id}
              to={`/berita/${a.slug}`}
              data-testid={`home-news-card-${a.slug}`}
              className="group overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg"
            >
              <img src={a.image_url} alt="" className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="p-5">
                <p className="text-xs font-semibold text-orange-600">
                  {tx(NEWS_CATEGORY_LABELS[a.category] ?? { id: a.category, en: a.category })} · {formatDate(a.created_at, lang)}
                </p>
                <h3 className="mt-2 font-bold leading-snug group-hover:text-teal-800 dark:group-hover:text-teal-300">
                  {lang === "id" ? a.title_id : a.title_en}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
