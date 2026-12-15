import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

export default function NotFound() {
  const { tx } = useLang();
  return (
    <div
      className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background px-4 text-center"
      data-testid="not-found-page"
    >
      <p className="text-6xl font-extrabold text-teal-900 dark:text-teal-100">404</p>
      <p className="text-slate-600 dark:text-slate-300">
        {tx({ id: "Halaman yang Anda cari tidak ditemukan.", en: "The page you are looking for was not found." })}
      </p>
      <Link to="/" className={buttonVariants()} data-testid="not-found-home-link">
        {tx({ id: "Kembali ke Beranda", en: "Back to Home" })}
      </Link>
    </div>
  );
}
