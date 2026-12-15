import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { apiGet } from "@/lib/api";
import type { NewsArticle } from "@/lib/types";
import { NEWS_CATEGORY_LABELS, formatDate, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function News() {
  const { tx, lang } = useLang();
  const [category, setCategory] = useState("");
  const q = useQuery({
    queryKey: ["news", category || "all"],
    queryFn: () => apiGet<NewsArticle[]>(category ? `/news?category=${encodeURIComponent(category)}` : "/news"),
    retry: false,
  });
  const articles = !q.isError && q.data ? q.data : [];

  return (
    <div data-testid="news-page">
      <PageHeader
        testId="news-header"
        overline={tx({ id: "Berita & Edukasi", en: "News & Education" })}
        title={tx({ id: "Kabar, kegiatan, dan edukasi perlindungan", en: "News, activities, and protection education" })}
      />
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="flex flex-wrap gap-2" data-testid="news-category-filter">
          {["", ...Object.keys(NEWS_CATEGORY_LABELS)].map((c) => (
            <button
              key={c || "all"}
              type="button"
              onClick={() => setCategory(c)}
              data-testid={`news-filter-${c ? c.toLowerCase() : "all"}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                category === c ? "border-orange-600 bg-orange-600 text-white" : "hover:bg-muted",
              )}
            >
              {c ? tx(NEWS_CATEGORY_LABELS[c]) : tx({ id: "Semua", en: "All" })}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.length === 0 && (
            <p className="text-muted-foreground" data-testid="news-empty">
              {q.isLoading ? tx({ id: "Memuat…", en: "Loading…" }) : tx({ id: "Belum ada artikel.", en: "No articles yet." })}
            </p>
          )}
          {articles.map((a) => (
            <Link
              key={a.id}
              to={`/berita/${a.slug}`}
              data-testid={`news-card-${a.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg"
            >
              <img src={a.image_url} alt="" className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-orange-600">
                  {tx(NEWS_CATEGORY_LABELS[a.category] ?? { id: a.category, en: a.category })} · {formatDate(a.created_at, lang)}
                </p>
                <h2 className="mt-2 font-bold leading-snug group-hover:text-teal-800 dark:group-hover:text-teal-300">
                  {lang === "id" ? a.title_id : a.title_en}
                </h2>
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{lang === "id" ? a.summary_id : a.summary_en}</p>
                <p className="mt-auto flex items-center gap-1 pt-4 text-xs text-muted-foreground">
                  <Clock className="size-3.5" /> {a.read_time_minutes} {tx({ id: "menit baca", en: "min read" })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
