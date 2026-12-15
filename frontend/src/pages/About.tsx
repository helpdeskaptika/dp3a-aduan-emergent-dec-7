import { BookOpen, Eye, Landmark, Target } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { useLang } from "@/lib/i18n";
import { useSiteContent } from "@/lib/content";

export default function About() {
  const { tx } = useLang();
  const { about } = useSiteContent();
  return (
    <div data-testid="about-page">
      <PageHeader
        testId="about-header"
        overline={tx({ id: "Tentang Kami", en: "About Us" })}
        title={tx({
          id: "Dinas Pemberdayaan Perempuan dan Perlindungan Anak Kabupaten Dompu",
          en: "Women's Empowerment and Child Protection Office of Dompu Regency",
        })}
        subtitle={tx({
          id: "Perangkat daerah yang bertugas melaksanakan urusan pemerintahan di bidang pemberdayaan perempuan dan perlindungan anak di Kabupaten Dompu, Nusa Tenggara Barat.",
          en: "The regional agency responsible for women's empowerment and child protection affairs in Dompu Regency, West Nusa Tenggara.",
        })}
      />

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-3xl bg-teal-900 p-8 text-white" data-testid="about-vision">
          <Eye className="size-7 text-amber-400" />
          <h2 className="mt-4 text-sm font-bold uppercase tracking-[0.18em] text-amber-400">{tx({ id: "Visi", en: "Vision" })}</h2>
          <p className="mt-3 text-2xl font-bold leading-snug">{tx(about.vision)}</p>
        </div>
        <div className="rounded-3xl border bg-card p-8" data-testid="about-mission">
          <Target className="size-7 text-orange-600" />
          <h2 className="mt-4 text-sm font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">{tx({ id: "Misi", en: "Mission" })}</h2>
          <ol className="mt-4 space-y-3">
            {about.missions.map((m, i) => (
              <li key={`${m.id}-${i}`} className="flex gap-3">
                <span className="font-bold text-orange-600">{String(i + 1).padStart(2, "0")}</span>
                <span className="leading-relaxed">{tx(m)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 md:grid-cols-2">
        <div className="rounded-3xl border bg-card p-8" data-testid="about-structure">
          <Landmark className="size-7 text-teal-700 dark:text-teal-300" />
          <h2 className="mt-4 text-xl font-bold">{tx({ id: "Struktur Organisasi", en: "Organisational Structure" })}</h2>
          <ul className="mt-4 divide-y">
            {about.structure.map((s, i) => (
              <li key={`${s.id}-${i}`} className="py-3 text-sm font-medium">{tx(s)}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border bg-card p-8" data-testid="about-legal">
          <BookOpen className="size-7 text-teal-700 dark:text-teal-300" />
          <h2 className="mt-4 text-xl font-bold">{tx({ id: "Dasar Hukum", en: "Legal Basis" })}</h2>
          <ul className="mt-4 space-y-3">
            {about.legal.map((l, i) => (
              <li key={`${l}-${i}`} className="rounded-xl bg-muted px-4 py-3 text-sm">{l}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
