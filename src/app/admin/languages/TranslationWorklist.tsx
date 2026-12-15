'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, Pencil, Search } from 'lucide-react';
import Link from 'next/link';

export type TranslationKind = 'missing' | 'in_progress' | 'orphan';

export type TranslationItem = {
  key: string;
  title: string;
  slug: string;
  language: 'en' | 'zh';
  status: string;
  publishedAt: string | null;
  createdAt: string;
  kind: TranslationKind;
  sourceSlug: string | null;
  targetSlug: string | null;
  editHref: string;
  viewHref: string | null;
};

const FILTERS = [
  { id: 'all', label: 'All items' },
  { id: 'missing', label: 'Missing' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'orphan', label: 'No source' },
] as const;

type Filter = (typeof FILTERS)[number]['id'];

const KIND_STYLES: Record<TranslationKind, { badge: string; label: string }> = {
  missing: {
    badge: 'bg-amber-500/12 text-amber-400 border-amber-500/20',
    label: 'Not translated',
  },
  in_progress: {
    badge: 'bg-blue-500/12 text-blue-400 border-blue-500/20',
    label: 'Draft translation',
  },
  orphan: {
    badge: 'bg-red-500/12 text-red-400 border-red-500/20',
    label: 'No English source',
  },
};

const PAGE_SIZE = 20;

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function TranslationWorklist({ items }: { items: TranslationItem[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setPage(1);
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const counts = useMemo(
    () => ({
      all: items.length,
      missing: items.filter((item) => item.kind === 'missing').length,
      in_progress: items.filter((item) => item.kind === 'in_progress').length,
      orphan: items.filter((item) => item.kind === 'orphan').length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.kind !== filter) return false;
      if (!query) return true;
      return [item.title, item.slug, item.sourceSlug ?? '', item.targetSlug ?? ''].some(
        (value) => value.toLowerCase().includes(query)
      );
    });
  }, [items, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
            style={{ color: 'var(--admin-text-muted)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search title, slug, or language pair..."
            aria-label="Search translation queue"
            className="admin-input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => changeFilter(item.id)}
              aria-pressed={filter === item.id}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all border ${
                filter === item.id
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                  : 'hover:bg-white/5 border-transparent'
              }`}
              style={filter !== item.id ? { color: 'var(--admin-text-muted)' } : undefined}
            >
              {item.label}
              <span className="ml-1.5 opacity-70">({counts[item.id]})</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-12 gap-3 text-center"
          style={{ color: 'var(--admin-text-muted)' }}
        >
          {items.length === 0 ? (
            <CheckCircle2 className="w-10 h-10 text-emerald-400/60" />
          ) : (
            <Search className="w-10 h-10 opacity-50" />
          )}
          <p className="text-sm">
            {items.length === 0
              ? 'The translation queue is empty.'
              : 'No items match the current filter or search.'}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[880px]">
              <thead>
                <tr style={{ background: 'var(--admin-input-bg)' }}>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: 'var(--admin-text-secondary)' }}
                  >
                    Content
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: 'var(--admin-text-secondary)' }}
                  >
                    Pair
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: 'var(--admin-text-secondary)' }}
                  >
                    Status
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: 'var(--admin-text-secondary)' }}
                  >
                    Published
                  </th>
                  <th
                    className="px-4 py-3 text-center font-medium"
                    style={{ color: 'var(--admin-text-secondary)' }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item) => {
                  const style = KIND_STYLES[item.kind];
                  return (
                    <tr
                      key={item.key}
                      className="align-top transition-colors hover:bg-white/3"
                      style={{ borderBottom: '1px solid var(--admin-border)' }}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p
                              className="font-medium break-words"
                              style={{ color: 'var(--admin-text)' }}
                            >
                              {item.title}
                            </p>
                            <p
                              className="text-xs mt-0.5"
                              style={{ color: 'var(--admin-text-muted)' }}
                            >
                              /{item.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: 'var(--admin-text-muted)' }}>
                        {item.kind === 'orphan' ? (
                          <span className="text-red-400">Chinese only</span>
                        ) : (
                          <span>English → Chinese</span>
                        )}
                        <div className="mt-1">
                          {item.sourceSlug && item.targetSlug
                            ? `${item.sourceSlug} → ${item.targetSlug}`
                            : `/${item.slug}`}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`status-badge border ${style.badge}`}>{style.label}</span>
                        <p
                          className="text-[10px] mt-1"
                          style={{ color: 'var(--admin-text-muted)' }}
                        >
                          {item.status}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: 'var(--admin-text-muted)' }}>
                        {formatDate(item.publishedAt ?? item.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {item.viewHref && (
                            <Link
                              href={item.viewHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                              title="View public page"
                            >
                              <ExternalLink
                                className="w-4 h-4"
                                style={{ color: 'var(--admin-text-muted)' }}
                              />
                            </Link>
                          )}
                          <Link
                            href={item.editHref}
                            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                            title="Edit in admin"
                          >
                            <Pencil
                              className="w-4 h-4"
                              style={{ color: 'var(--admin-text-muted)' }}
                            />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 text-xs border-t border-white/5"
            style={{ color: 'var(--admin-text-muted)' }}
          >
            <span>
              Showing{' '}
              <strong style={{ color: 'var(--admin-text)' }}>{start + 1}</strong>-
              <strong style={{ color: 'var(--admin-text)' }}>
                {Math.min(start + PAGE_SIZE, filtered.length)}
              </strong>{' '}
              of{' '}
              <strong style={{ color: 'var(--admin-text)' }}>{filtered.length}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-transparent hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                style={{ color: 'var(--admin-text)' }}
              >
                Prev
              </button>
              <span className="px-2">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-transparent hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                style={{ color: 'var(--admin-text)' }}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}