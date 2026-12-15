import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTheme } from "next-themes";
import { Menu, Moon, Phone, Sun, UserRound } from "lucide-react";
import SiteLogo from "@/components/site/SiteLogo";
import { useSiteContent } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NAV, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function navTestId(item: { to: string }): string {
  return `${item.to === "/" ? "beranda" : item.to.slice(1)}`;
}

export default function Header() {
  const { lang, setLang, tx } = useLang();
  const { branding } = useSiteContent();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <header className="sticky top-0 z-50">
      {/* Emergency strip */}
      <div className="bg-teal-950 text-teal-100">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold" data-testid="hotline-strip">
            <Phone className="size-3.5 text-amber-400" />
            {tx({ id: "SAPA 129 — Layanan Pengaduan Perempuan & Anak, 24 Jam, Gratis & Rahasia", en: "SAPA 129 — Women & Children Complaint Service, 24 Hours, Free & Confidential" })}
          </span>
          <div className="flex items-center gap-2">
            <div
              className="flex items-center overflow-hidden rounded-full border border-teal-700/60"
              data-testid="language-toggle"
            >
              {(["id", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  data-testid={`lang-option-${code}`}
                  className={cn(
                    "px-2.5 py-0.5 text-[11px] font-bold uppercase transition-colors",
                    lang === code
                      ? "bg-amber-500 text-teal-950"
                      : "text-teal-200 hover:text-white",
                  )}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={tx({ id: "Ganti tema", en: "Toggle theme" })}
              data-testid="theme-toggle"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="rounded-full p-1.5 text-teal-200 transition-colors hover:bg-teal-900 hover:text-white"
            >
              {mounted && resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-amber-900/10 bg-white/90 backdrop-blur-md dark:border-teal-900/40 dark:bg-[#0B1514]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" data-testid="header-logo" className="shrink-0">
            <span className="flex items-center gap-2.5">
              <SiteLogo logoUrl={branding.logo_url} testId="header-logo-image" />
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-extrabold tracking-tight text-teal-950 dark:text-teal-50">
                  {branding.name}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {tx(branding.tagline)}
                </span>
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" data-testid="header-nav">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                data-testid={`nav-${navTestId(item)}`}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-teal-50 text-teal-900 dark:bg-teal-900/40 dark:text-teal-100"
                      : "text-slate-600 hover:bg-slate-100 hover:text-teal-900 dark:text-slate-300 dark:hover:bg-teal-900/30",
                  )
                }
              >
                {tx(item.label)}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              data-testid="header-admin-link"
              aria-label={tx({ id: "Login Petugas", en: "Officer Login" })}
              className="hidden items-center gap-1.5 rounded-lg p-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-teal-900 sm:inline-flex dark:text-slate-300 dark:hover:bg-teal-900/30"
            >
              <UserRound className="size-5" />
              <span className="hidden xl:inline">{tx({ id: "Login Petugas", en: "Officer Login" })}</span>
            </Link>
            <Link
              to="/pengaduan"
              data-testid="header-cta"
              className="hidden items-center gap-1.5 rounded-full bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-orange-700 sm:inline-flex"
            >
              {tx({ id: "Lapor Pengaduan", en: "Submit Report" })}
            </Link>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Menu"
                    data-testid="mobile-menu-button"
                    className="lg:hidden"
                  />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetTitle>{tx({ id: "Menu Navigasi", en: "Navigation Menu" })}</SheetTitle>
                <nav className="mt-4 flex flex-col gap-1" data-testid="mobile-nav">
                  {NAV.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      onClick={() => setMenuOpen(false)}
                      data-testid={`mobile-nav-${navTestId(item)}`}
                      className={({ isActive }) =>
                        cn(
                          "rounded-lg px-3 py-2 text-sm font-medium",
                          isActive
                            ? "bg-teal-50 text-teal-900 dark:bg-teal-900/40 dark:text-teal-100"
                            : "text-slate-600 dark:text-slate-300",
                        )
                      }
                    >
                      {tx(item.label)}
                    </NavLink>
                  ))}
                  <Link
                    to="/pengaduan"
                    onClick={() => setMenuOpen(false)}
                    data-testid="mobile-cta"
                    className="mt-3 rounded-full bg-orange-600 px-4 py-2 text-center text-sm font-bold text-white"
                  >
                    {tx({ id: "Lapor Pengaduan", en: "Submit Report" })}
                  </Link>
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    data-testid="mobile-admin-link"
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 dark:text-slate-400"
                  >
                    {tx({ id: "Portal Petugas", en: "Officer Portal" })}
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
