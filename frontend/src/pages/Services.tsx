import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { useLang } from "@/lib/i18n";
import { serviceIcon, useSiteContent } from "@/lib/content";

const IMG =
  "https://images.unsplash.com/photo-1573497491208-6b1acb260507?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

export default function Services() {
  const { tx } = useLang();
  const { services, contact } = useSiteContent();
  return (
    <div data-testid="services-page">
      <PageHeader
        testId="services-header"
        overline={tx({ id: "Layanan", en: "Services" })}
        title={tx({ id: "Layanan UPTD PPA Kabupaten Dompu", en: "UPTD PPA Services in Dompu Regency" })}
        subtitle={tx({
          id: "Seluruh layanan gratis, rahasia, dan dapat diakses oleh perempuan dan anak di delapan kecamatan.",
          en: "All services are free, confidential, and available to women and children across all eight districts.",
        })}
      />
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-16 md:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => {
          const Icon = serviceIcon(s.icon);
          return (
            <article key={`${s.title.id}-${i}`} className="rounded-2xl border bg-card p-7 transition-shadow hover:shadow-lg" data-testid={`service-card-${i}`}>
              <span className="flex size-12 items-center justify-center rounded-xl bg-teal-900 text-amber-400">
                <Icon className="size-6" />
              </span>
              <h2 className="mt-5 text-lg font-bold">{tx(s.title)}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{tx(s.desc)}</p>
            </article>
          );
        })}
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="grid overflow-hidden rounded-3xl bg-[#FFF7ED] md:grid-cols-2 dark:bg-[#132321]">
          <img src={IMG} alt="" className="h-64 w-full object-cover md:h-full" />
          <div className="p-8 md:p-12">
            <h2 className="text-2xl font-bold text-orange-950 dark:text-orange-100">
              {tx({ id: "Butuh bantuan sekarang?", en: "Need help right now?" })}
            </h2>
            <p className="mt-3 leading-relaxed text-orange-900/80 dark:text-slate-300">
              {tx({
                id: `Hubungi SAPA ${contact.sapa} atau kirim pengaduan daring. Jam layanan kantor: ${contact.hours.id}.`,
                en: `Call SAPA ${contact.sapa} or file an online report. Office hours: ${contact.hours.en}.`,
              })}
            </p>
            <Link
              to="/pengaduan"
              data-testid="services-report-button"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-bold text-white transition-colors hover:bg-orange-700"
            >
              {tx({ id: "Buat Pengaduan", en: "Submit a Report" })} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
