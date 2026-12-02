'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Search, Tag, X } from 'lucide-react';
import BlogCard from '@/components/blog/BlogCard';
import type { BlogListItem } from '@/lib/blog/catalog';

interface BlogCatalogProps {
  featured: BlogListItem | null;
  articles: BlogListItem[];
  categories: string[];
  page: number;
  totalPages: number;
  total: number;
  initialQuery?: string;
  initialCategory?: string;
}

function buildBlogHref(params: {
  page?: number;
  q?: string;
  category?: string;
}): string {
  const sp = new URLSearchParams();
  if (params.q && params.q.trim()) sp.set('q', params.q.trim());
  if (params.category && params.category.trim()) {
    sp.set('category', params.category.trim());
  }
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `/blog?${qs}` : '/blog';
}

function getPageItems(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([
    1,
    totalPages,
    current - 1,
    current,
    current + 1,
  ]);
  const valid = Array.from(pages)
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);

  const items: Array<number | 'ellipsis'> = [];
  for (let i = 0; i < valid.length; i++) {
    if (i > 0 && valid[i] - valid[i - 1] > 1) {
      items.push('ellipsis');
    }
    items.push(valid[i]);
  }
  return items;
}

export default function BlogCatalog({
  featured,
  articles,
  categories,
  page,
  totalPages,
  total,
  initialQuery = '',
  initialCategory = '',
}: BlogCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    const trimmed = query.trim();
    const initialTrimmed = initialQuery.trim();
    if (trimmed === initialTrimmed) return;

    const timer = setTimeout(() => {
      router.push(
        buildBlogHref({
          q: trimmed,
          category: initialCategory,
          page: 1,
        })
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [query, initialQuery, initialCategory, router]);

  const trimmedInitialQuery = initialQuery.trim();
  const trimmedCategory = initialCategory.trim();
  const isFiltered = Boolean(trimmedInitialQuery || trimmedCategory);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      buildBlogHref({
        q: query.trim(),
        category: trimmedCategory,
        page: 1,
      })
    );
  };

  const pageItems = getPageItems(page, totalPages);

  return (
    <div className="mx-auto max-w-7xl">
      {/* Search & Category Filter Bar */}
      <div className="mb-10 space-y-4">
        <form
          action="/blog"
          method="get"
          onSubmit={handleSubmit}
          className="relative"
          role="search"
        >
          {trimmedCategory && (
            <input type="hidden" name="category" value={trimmedCategory} />
          )}
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyan-400/80"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search export guides by species, water care, or topic..."
            aria-label="Search blog articles"
            className="w-full rounded-2xl border border-cyan-400/20 bg-slate-900/70 py-3.5 pl-12 pr-12 text-sm text-white placeholder-slate-400 shadow-lg shadow-slate-950/40 backdrop-blur-md transition focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                router.push(buildBlogHref({ category: trimmedCategory, page: 1 }));
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {categories.length > 0 && (
          <nav
            aria-label="Filter articles by category"
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              href={buildBlogHref({ q: trimmedInitialQuery, page: 1 })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                !trimmedCategory
                  ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-cyan-400/30 hover:text-white'
              }`}
            >
              All topics
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={buildBlogHref({
                  q: trimmedInitialQuery,
                  category: cat,
                  page: 1,
                })}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  trimmedCategory === cat
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-cyan-400/30 hover:text-white'
                }`}
              >
                {cat}
              </Link>
            ))}
          </nav>
        )}

        {isFiltered && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-slate-400">
            <span>
              {total === 0
                ? 'No matching articles found'
                : `${total} matching ${total === 1 ? 'article' : 'articles'}${
                    trimmedInitialQuery ? ` for "${trimmedInitialQuery}"` : ''
                  }${trimmedCategory ? ` in ${trimmedCategory}` : ''}`}
            </span>
            <Link
              href="/blog"
              className="text-xs font-medium text-cyan-300 hover:underline"
            >
              Reset filters
            </Link>
          </div>
        )}
      </div>

      {/* Featured Guide (only page 1 when unfiltered) */}
      {featured && <BlogCard article={featured} variant="featured" priority />}

      {/* Grid Results */}
      {articles.length > 0 ? (
        <div className={featured ? 'mt-20' : 'mt-6'}>
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-cyan-100/10 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                {isFiltered
                  ? 'Filtered guides'
                  : page > 1
                    ? `Archive · Page ${page}`
                    : 'Latest articles'}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">
                {isFiltered ? 'Matching export guides' : 'Explore more guides'}
              </h2>
            </div>
            <span className="hidden text-sm text-slate-500 sm:block">
              Page {page} of {totalPages} · {total}{' '}
              {total === 1 ? 'article' : 'articles'}
            </span>
          </div>

          <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
            {articles.map((article, idx) => (
              <BlogCard
                key={article.id}
                article={article}
                priority={!featured && page === 1 && idx < 3}
              />
            ))}
          </div>

          {/* SEO-Friendly Crawlable Link Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-cyan-100/10 pt-8"
            >
              <span className="text-sm text-slate-400">
                Page <strong className="text-white">{page}</strong> of{' '}
                <strong className="text-white">{totalPages}</strong> ({total} articles)
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {page > 1 ? (
                  <Link
                    href={buildBlogHref({
                      page: page - 1,
                      q: trimmedInitialQuery,
                      category: trimmedCategory,
                    })}
                    rel="prev"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Link>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl border border-slate-800/50 bg-slate-900/30 px-3 py-2 text-xs font-medium text-slate-600">
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </span>
                )}

                {pageItems.map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`el-${idx}`} className="px-2 text-xs text-slate-500">
                      …
                    </span>
                  ) : (
                    <Link
                      key={item}
                      href={buildBlogHref({
                        page: item,
                        q: trimmedInitialQuery,
                        category: trimmedCategory,
                      })}
                      aria-current={item === page ? 'page' : undefined}
                      className={`min-w-9 rounded-xl border px-3 py-2 text-center text-xs font-semibold transition ${
                        item === page
                          ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                      }`}
                    >
                      {item}
                    </Link>
                  )
                )}

                {page < totalPages ? (
                  <Link
                    href={buildBlogHref({
                      page: page + 1,
                      q: trimmedInitialQuery,
                      category: trimmedCategory,
                    })}
                    rel="next"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-200"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl border border-slate-800/50 bg-slate-900/30 px-3 py-2 text-xs font-medium text-slate-600">
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </div>
            </nav>
          )}
        </div>
      ) : (
        !featured && (
          <div className="blog-empty">
            <Tag className="h-6 w-6 text-cyan-300" />
            <h2>
              {isFiltered
                ? 'No matching articles found'
                : 'No published articles yet'}
            </h2>
            <p>
              {isFiltered
                ? 'Try a different keyword or reset the active filters.'
                : 'Published export guides will appear here.'}
            </p>
            {isFiltered && (
              <Link
                href="/blog"
                className="mt-4 inline-flex items-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
              >
                Show all articles
              </Link>
            )}
          </div>
        )
      )}
    </div>
  );
}
