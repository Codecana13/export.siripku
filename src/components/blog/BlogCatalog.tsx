'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Calendar, Search, Tag, X } from 'lucide-react';

export interface BlogListItem {
  id: string;
  title: string;
  slug: string;
  meta_description: string | null;
  content_text: string | null;
  category: string | null;
  og_image: string | null;
  created_at: string | null;
  is_featured: boolean | null;
}

function formatDate(date: string | null) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

function excerpt(article: { meta_description: string | null; content_text: string | null }) {
  const content = article.meta_description || article.content_text || '';
  return content.length > 155 ? `${content.slice(0, 152).trimEnd()}…` : content;
}

export default function BlogCatalog({
  articles,
  initialQuery = '',
}: {
  articles: BlogListItem[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const trimmed = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!trimmed) return articles;
    const terms = trimmed.split(/\s+/).filter(Boolean);
    return articles.filter((a) => {
      const haystack = `${a.title} ${a.category || ''} ${a.meta_description || ''} ${a.content_text || ''}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [articles, trimmed]);

  const featured = !trimmed
    ? articles.find((article) => article.is_featured) ?? articles[0]
    : null;
  const gridArticles = !trimmed
    ? articles.filter((article) => article.id !== featured?.id)
    : filtered;

  return (
    <div className="mx-auto max-w-7xl">
      {/* Search Bar */}
      <form
        action="/blog"
        method="get"
        onSubmit={(e) => e.preventDefault()}
        className="mb-10"
      >
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyan-300/80" />
          <input
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides by species, water care, shipping, or keyword..."
            aria-label="Search blog articles"
            className="w-full rounded-2xl border border-cyan-300/20 bg-slate-900/75 py-3.5 pl-12 pr-12 text-sm text-white placeholder:text-slate-400 outline-none backdrop-blur-md transition-all focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {trimmed && (
          <p className="mt-3 text-sm text-slate-400">
            Found <span className="font-semibold text-cyan-300">{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'article' : 'articles'} matching &ldquo;{query.trim()}&rdquo;
          </p>
        )}
      </form>

      {articles.length === 0 ? (
        <div className="blog-empty">
          <Tag className="h-6 w-6 text-cyan-300" />
          <h2>No published articles yet</h2>
          <p>Published export guides will appear here.</p>
        </div>
      ) : trimmed && gridArticles.length === 0 ? (
        <div className="blog-empty">
          <Search className="h-6 w-6 text-cyan-300" />
          <h2>No matching articles found</h2>
          <p>Try another keyword such as shrimp, Boraras, Nerite, or shipping.</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-2 rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-300/20"
          >
            Reset search
          </button>
        </div>
      ) : (
        <>
          {featured && (
            <Link href={`/blog/${featured.slug}`} className="blog-featured group">
              <div className="blog-featured-media">
                {featured.og_image ? (
                  <img src={featured.og_image} alt="" className="blog-image" />
                ) : (
                  <div className="blog-image-placeholder" />
                )}
              </div>
              <div className="blog-featured-copy">
                <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5">
                    Featured guide
                  </span>
                  <span>{featured.category || 'Export guide'}</span>
                </div>
                <h2 className="mt-6 text-balance text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
                  {featured.title}
                </h2>
                <p className="mt-5 max-w-xl text-pretty leading-7 text-slate-400">
                  {excerpt(featured)}
                </p>
                <div className="mt-8 flex items-center justify-between gap-4 text-sm text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-cyan-400" />
                    {formatDate(featured.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-2 font-medium text-cyan-300 transition-transform duration-300 group-hover:translate-x-1">
                    Read guide <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          )}

          {gridArticles.length > 0 && (
            <div className={featured ? 'mt-20' : ''}>
              <div className="mb-8 flex items-end justify-between gap-4 border-b border-cyan-100/10 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                    {trimmed ? 'Search results' : 'Latest articles'}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">
                    {trimmed ? 'Matching guides' : 'Explore more guides'}
                  </h2>
                </div>
                <span className="hidden text-sm text-slate-500 sm:block">
                  {gridArticles.length} {gridArticles.length === 1 ? 'article' : 'articles'}
                </span>
              </div>
              <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
                {gridArticles.map((article) => (
                  <Link key={article.id} href={`/blog/${article.slug}`} className="blog-card group">
                    <div className="blog-card-media">
                      {article.og_image ? (
                        <img src={article.og_image} alt="" className="blog-image" />
                      ) : (
                        <div className="blog-image-placeholder" />
                      )}
                    </div>
                    <div className="pt-5">
                      <div className="flex items-center justify-between gap-3 text-xs font-medium text-cyan-300">
                        <span className="truncate uppercase tracking-[0.14em]">
                          {article.category || 'Export guide'}
                        </span>
                        <span className="shrink-0 text-slate-500">
                          {formatDate(article.created_at)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.025em] text-slate-100 transition-colors group-hover:text-cyan-200">
                        {article.title}
                      </h3>
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">
                        {excerpt(article)}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
                        Read article{' '}
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
