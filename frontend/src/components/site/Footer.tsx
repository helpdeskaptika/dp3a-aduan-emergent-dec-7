import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import SiteLogo from "@/components/site/SiteLogo";
import { NAV, useLang } from "@/lib/i18n";
import { useSiteContent } from "@/lib/content";

export default function Footer() {
  const { tx, lang } = useLang();
  const { contact, branding } = useSiteContent();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-teal-950 text-teal-100" data-testid="site-footer">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <SiteLogo logoUrl={branding.logo_url} testId="footer-logo-image" />
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-extrabold text-white">{branding.name}</span>
              <span className="text-[11px] text-teal-300">
                {tx({ id: "Dinas Pemberdayaan Perempuan dan Perlindungan Anak", en: "Women's Empowerment & Child Protection Office" })}
              </span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-teal-200/90">
            {tx(
              {
                id: "Melayani perlindungan perempuan dan anak Kabupaten Dompu dengan menjaga kerahasiaan, keadilan, dan pemulihan bagi setiap korban.",
                en: "Serving the protection of women and children in Dompu Regency with confidentiality, justice, and recovery for every survivor.",
              },
            )}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            {tx({ id: "Tautan Cepat", en: "Quick Links" })}
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-teal-200 transition-colors hover:text-white" data-testid={`footer-link-${item.to === "/" ? "beranda" : item.to.slice(1)}`}>
                  {tx(item.label)}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/panduan-deploy" className="text-teal-200 transition-colors hover:text-white" data-testid="footer-link-panduan-deploy">
                {tx({ id: "Panduan Deploy", en: "Deployment Guide" })}
              </Link>
            </li>
            <li>
              <Link to="/admin" className="text-teal-200 transition-colors hover:text-white" data-testid="footer-link-admin">
                {tx({ id: "Portal Petugas", en: "Officer Portal" })}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            {tx({ id: "Kontak & Lokasi", en: "Contact & Location" })}
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-teal-200">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-amber-400" />
              <span>
                SAPA {contact.sapa} <span className="text-teal-300/70">·</span> {contact.wa}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-amber-400" />
              <span>{contact.email}</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-amber-400" />
              <span>{tx(contact.address)}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-teal-900/60 py-5 text-center text-xs text-teal-300/80" data-testid="footer-copyright">
        © {year} DP3A {tx({ id: "Kabupaten Dompu · Nusa Tenggara Barat", en: "of Dompu Regency · West Nusa Tenggara" })} · {lang.toUpperCase()}
      </div>
    </footer>
  );
}
