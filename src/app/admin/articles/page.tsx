'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Plus, Search, Edit, Trash2,
  Star, ChevronLeft, ChevronRight, FileText, Loader
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  category: string;
  language: string;
  is_featured: boolean;
  created_at: string;
  scheduled_date: string | null;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function buildPageNumbers(current: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
}

export default function ArticlesPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
      status: statusFilter,
    });
    if (debouncedSearch.trim()) {
      params.set('search', debouncedSearch.trim());
    }

    fetch(`/api/articles?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setArticles(data.articles || []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      })
      .catch((error) => {
        console.error('Error fetching articles:', error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, statusFilter, debouncedSearch, reloadTick]);

  const deleteArticle = async (id: string) => {
    if (!confirm('Are you sure you want to delete this article?')) return;

    try {
      const response = await fetch(`/api/articles/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setLoading(true);
        if (articles.length === 1 && page > 1) {
          setPage((p) => p - 1);
        } else {
          setReloadTick((t) => t + 1);
        }
      }
    } catch (error) {
      console.error('Error deleting article:', error);
    }
  };

  const langFlags: Record<string, string> = { en: '🇺🇸', id: '🇮🇩', zh: '🇨🇳' };
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="space-y-6 admin-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>Articles</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
            Manage your SEO-optimized blog articles and export guides ({total} total).
          </p>
        </div>
        <Link href="/admin/articles/new" className="admin-btn admin-btn-primary shrink-0">
          <Plus className="w-4 h-4" /> New Article
        </Link>
      </div>

      {/* Filters */}
      <div className="admin-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--admin-text-muted)' }} />
            <input
              type="text"
              placeholder="Search articles by title, slug, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input pl-10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'published', 'draft', 'scheduled'].map(status => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-all capitalize ${
                  statusFilter === status
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    : 'hover:bg-white/5 border border-transparent'
                }`}
                style={statusFilter !== status ? { color: 'var(--admin-text-muted)' } : undefined}
              >
                {status}
              </button>
            ))}
            <select
              aria-label="Articles per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="admin-input !w-auto py-1.5 px-2.5 text-xs"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size} className="bg-slate-900 text-slate-100">
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Articles Table */}
      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64" style={{ color: 'var(--admin-text-muted)' }}>
            <div className="flex items-center gap-3">
              <Loader className="w-5 h-5 animate-spin" />
              <span className="text-sm">Loading articles...</span>
            </div>
          </div>
        ) : articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3" style={{ color: 'var(--admin-text-muted)' }}>
            <FileText className="w-10 h-10 opacity-50" />
            <span className="text-sm">No articles found</span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: 'var(--admin-input-bg)', borderBottom: '1px solid var(--admin-border)' }}>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Title</th>
                    <th className="px-4 py-3 text-left font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Status</th>
                    <th className="px-4 py-3 text-left font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Category</th>
                    <th className="px-4 py-3 text-left font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Language</th>
                    <th className="px-4 py-3 text-left font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Created</th>
                    <th className="px-4 py-3 text-center font-medium" style={{ color: 'var(--admin-text-secondary)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map(article => (
                    <tr key={article.id} style={{ borderBottom: '1px solid var(--admin-border)' }} className="hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {article.is_featured && (
                            <span title="Featured article">
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                            </span>
                          )}
                          <div>
                            <p className="font-medium" style={{ color: 'var(--admin-text)' }}>{article.title}</p>
                            <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>/{article.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`status-badge ${article.status === 'published' ? 'status-published' : article.status === 'scheduled' ? 'status-scheduled' : 'status-draft'}`}>
                          {article.status}
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ color: 'var(--admin-text-muted)' }}>{article.category || '-'}</td>
                      <td className="px-4 py-3">{langFlags[article.language] || article.language}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--admin-text-muted)' }}>
                        <span className="text-xs">{new Date(article.created_at).toLocaleDateString()}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1 relative">
                          <Link href={`/admin/articles/${article.id}/edit`} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors" title="Edit">
                            <Edit className="w-4 h-4" style={{ color: 'var(--admin-text-muted)' }} />
                          </Link>
                          <button onClick={() => deleteArticle(article.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 text-xs"
              style={{ borderTop: '1px solid var(--admin-border)', color: 'var(--admin-text-muted)' }}
            >
              <span>
                Showing <strong style={{ color: 'var(--admin-text)' }}>{startItem}-{endItem}</strong> of{' '}
                <strong style={{ color: 'var(--admin-text)' }}>{total}</strong> articles
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-transparent hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  style={{ color: 'var(--admin-text)' }}
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                {pageNumbers.map((item, index) =>
                  item === '...' ? (
                    <span key={`ellipsis-${index}`} className="px-2 py-1">...</span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={`min-w-[32px] h-8 px-2 rounded-lg font-medium transition-all ${
                        page === item
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          : 'hover:bg-white/5 border border-transparent'
                      }`}
                      style={page !== item ? { color: 'var(--admin-text-muted)' } : undefined}
                    >
                      {item}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-transparent hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  style={{ color: 'var(--admin-text)' }}
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
