import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { NewsArticle } from "@/lib/types";
import { NEWS_CATEGORY_LABELS, formatDate, useLang } from "@/lib/i18n";

export default function NewsDetail() {
  const { slug = "" } = useParams();
  const { tx, lang } = useLang();
  const q = useQuery({
    queryKey: ["news-detail", slug],
    queryFn: () => apiGet<NewsArticle>(`/news/${encodeURIComponent(slug)}`),
    retry: false,
  });
  const a = q.isError ? null : q.data;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12" data-testid="news-detail-page">
      <Link to="/berita" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300" data-testid="news-detail-back-link">
        <ArrowLeft className="size-4" /> {tx({ id: "Kembali ke Berita", en: "Back to News" })}
      </Link>
      {q.isLoading && <p className="mt-8 text-muted-foreground">{tx({ id: "Memuat…", en: "Loading…" })}</p>}
      {q.isError && (
        <p className="mt-8 text-muted-foreground" data-testid="news-detail-not-found">
          {tx({ id: "Artikel tidak ditemukan.", en: "Article not found." })}
        </p>
      )}
      {a && (
        <div className="animate-fade-up">
          <p className="mt-8 text-sm font-semibold text-orange-600">
            {tx(NEWS_CATEGORY_LABELS[a.category] ?? { id: a.category, en: a.category })} · {formatDate(a.created_at, lang)} · {a.author}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl" data-testid="news-detail-title">
            {lang === "id" ? a.title_id : a.title_en}
          </h1>
          <img src={a.image_url} alt="" className="mt-8 h-72 w-full rounded-3xl object-cover md:h-96" />
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-slate-700 dark:text-slate-300" data-testid="news-detail-content">
            {(lang === "id" ? a.content_id : a.content_en).split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
