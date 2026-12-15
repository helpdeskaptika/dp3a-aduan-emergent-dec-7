import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { KECAMATAN, useLang } from "@/lib/i18n";
import { useSiteContent, waLink } from "@/lib/content";

export default function Contact() {
  const { tx } = useLang();
  const { contact: CONTACTS } = useSiteContent();
  const cards = [
    { icon: Phone, title: `SAPA ${CONTACTS.sapa}`, value: tx({ id: "Hotline nasional 24 jam", en: "24-hour national hotline" }), href: `tel:${CONTACTS.sapa}`, testId: "contact-sapa" },
    { icon: MessageCircle, title: "WhatsApp", value: CONTACTS.wa, href: waLink(CONTACTS.wa), testId: "contact-wa" },
    { icon: Mail, title: "Email", value: CONTACTS.email, href: `mailto:${CONTACTS.email}`, testId: "contact-email" },
    { icon: Clock, title: tx({ id: "Jam Layanan Kantor", en: "Office Hours" }), value: tx(CONTACTS.hours), href: undefined, testId: "contact-hours" },
  ];

  return (
    <div data-testid="contact-page">
      <PageHeader
        testId="contact-header"
        overline={tx({ id: "Kontak & Lokasi", en: "Contact & Location" })}
        title={tx({ id: "Kami siap mendengar dan membantu", en: "We are ready to listen and help" })}
      />
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const body = (
            <>
              <c.icon className="size-6 text-orange-600" />
              <p className="mt-4 font-bold">{c.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{c.value}</p>
            </>
          );
          return c.href ? (
            <a key={c.testId} href={c.href} target="_blank" rel="noreferrer" className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-lg" data-testid={c.testId}>
              {body}
            </a>
          ) : (
            <div key={c.testId} className="rounded-2xl border bg-card p-6" data-testid={c.testId}>
              {body}
            </div>
          );
        })}
      </section>
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="overflow-hidden rounded-3xl border bg-card" data-testid="contact-map">
          <iframe
            title="Peta DP3A Dompu"
            src="https://www.openstreetmap.org/export/embed.html?bbox=118.42%2C-8.56%2C118.50%2C-8.50&layer=mapnik&marker=-8.535%2C118.463"
            className="h-80 w-full border-0 lg:h-full"
            loading="lazy"
          />
        </div>
        <div className="rounded-3xl bg-teal-900 p-8 text-white">
          <MapPin className="size-7 text-amber-400" />
          <h2 className="mt-4 text-xl font-bold">{tx({ id: "Alamat Kantor", en: "Office Address" })}</h2>
          <p className="mt-2 leading-relaxed text-teal-100" data-testid="contact-address">{tx(CONTACTS.address)}</p>
          <h3 className="mt-8 text-sm font-bold uppercase tracking-wider text-amber-400">
            {tx({ id: "Wilayah Layanan", en: "Service Area" })}
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {KECAMATAN.map((k) => (
              <span key={k} className="rounded-full bg-teal-800 px-3 py-1 text-xs font-semibold">{k}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
