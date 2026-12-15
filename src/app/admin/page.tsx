import {
  FileText, Users, MessageSquare, Eye, ArrowUpRight,
  Plus, BarChart3, Globe, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  created_at: string;
}

interface InquiryRow {
  id: string;
  name: string;
  company: string;
  status: string;
  created_at: string;
}

interface DashboardStats {
  totalArticles: number;
  publishedArticles: number;
  inquiries: number;
  recentArticles: ArticleRow[];
  recentInquiries: InquiryRow[];
}

async function fetchDashboardStats(): Promise<DashboardStats> {
  const defaults: DashboardStats = {
    totalArticles: 0,
    publishedArticles: 0,
    inquiries: 0,
    recentArticles: [],
    recentInquiries: [],
  };

  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return defaults;
  }

  const [
    totalArticlesRes,
    publishedArticlesRes,
    inquiriesRes,
    recentArticlesRes,
    recentInquiriesRes,
  ] = await Promise.allSettled([
    supabase.from('articles').select('id', { count: 'exact', head: true }),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase.from('inquiries').select('id', { count: 'exact', head: true }),
    supabase
      .from('articles')
      .select('id, title, slug, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('inquiries')
      .select('id, name, company, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const totalArticles =
    totalArticlesRes.status === 'fulfilled' && totalArticlesRes.value.count
      ? totalArticlesRes.value.count
      : 0;
  const publishedArticles =
    publishedArticlesRes.status === 'fulfilled' && publishedArticlesRes.value.count
      ? publishedArticlesRes.value.count
      : 0;
  const inquiriesCount =
    inquiriesRes.status === 'fulfilled' && inquiriesRes.value.count
      ? inquiriesRes.value.count
      : 0;
  const recentArticles =
    recentArticlesRes.status === 'fulfilled'
      ? (recentArticlesRes.value.data ?? [])
      : [];
  const recentInquiries =
    recentInquiriesRes.status === 'fulfilled'
      ? (recentInquiriesRes.value.data ?? [])
      : [];

  return {
    totalArticles,
    publishedArticles,
    inquiries: inquiriesCount,
    recentArticles,
    recentInquiries,
  };
}

const quickActions = [
  { label: 'New Article', icon: Plus, href: '/admin/articles/new', color: 'from-cyan-500 to-blue-500' },
  { label: 'AI Assistant', icon: Sparkles, href: '/admin/ai-assistant', color: 'from-purple-500 to-pink-500' },
  { label: 'Analytics', icon: BarChart3, href: '/admin/analytics', color: 'from-emerald-500 to-teal-500' },
  { label: 'Languages', icon: Globe, href: '/admin/languages', color: 'from-amber-500 to-orange-500' },
];

const statusColors: Record<string, string> = {
  published: 'text-emerald-400',
  draft: 'text-amber-400',
  archived: 'text-slate-400',
  new: 'text-blue-400',
  contacted: 'text-amber-400',
  qualified: 'text-emerald-400',
  closed: 'text-slate-400',
};

export default async function AdminDashboard() {
  const {
    totalArticles,
    publishedArticles,
    inquiries,
    recentArticles,
    recentInquiries,
  } = await fetchDashboardStats();

  return (
    <div className="space-y-6 admin-fade-in">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>
            Welcome back, Admin 👋
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
            Data real dari Supabase. Statistik konten export Anda.
          </p>
        </div>
        <Link href="/admin/articles/new" className="admin-btn admin-btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          New Article
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="admin-card p-5 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                Published Articles
              </p>
              <p className="text-3xl font-bold" style={{ color: 'var(--admin-text)' }}>
                {publishedArticles}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs text-emerald-400">real-time from Supabase</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all">
              <FileText className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                Total Inquiries
              </p>
              <p className="text-3xl font-bold" style={{ color: 'var(--admin-text)' }}>
                {inquiries}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs text-emerald-400">real-time from Supabase</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                Recent Articles
              </p>
              <p className="text-3xl font-bold" style={{ color: 'var(--admin-text)' }}>
                {recentArticles.length}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs text-emerald-400">latest 5</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all">
              <Eye className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                Recent Inquiries
              </p>
              <p className="text-3xl font-bold" style={{ color: 'var(--admin-text)' }}>
                {recentInquiries.length}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-xs text-emerald-400">latest 5</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all">
              <Users className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {quickActions.map((action, i) => {
          const Icon = action.icon;
          return (
            <Link
              key={i}
              href={action.href}
              className="admin-card p-4 flex items-center gap-3 group cursor-pointer hover:scale-[1.02] transition-transform"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 transition-opacity`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium" style={{ color: 'var(--admin-text)' }}>
                {action.label}
              </span>
              <ArrowUpRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--admin-text-muted)' }} />
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Articles */}
        <div className="xl:col-span-2 admin-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>
              Recent Articles
            </h2>
            <Link href="/admin/articles" className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1">
              View All <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {recentArticles.length === 0 ? (
            <div className="text-center py-10" style={{ color: 'var(--admin-text-muted)' }}>
              <p>Belum ada artikel. <Link href="/admin/articles/new" className="text-cyan-400 font-medium">Buat artikel baru</Link>.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentArticles.map((article) => (
                <div key={article.id} className="flex items-center gap-4 p-3 rounded-xl transition-colors hover:bg-white/5">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center text-cyan-400 text-sm font-bold shrink-0">
                    #
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--admin-text)' }}>
                      {article.title}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs font-medium ${statusColors[article.status] ?? 'text-slate-400'}`}>
                        {article.status}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px]" style={{ color: 'var(--admin-text-muted)' }}>
                      {new Date(article.created_at).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Inquiries */}
        <div className="admin-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>
              Recent Inquiries
            </h2>
            <Link href="/admin/inquiries" className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1">
              View All <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <div className="text-center py-10" style={{ color: 'var(--admin-text-muted)' }}>
              <p>Belum ada inquiry masuk.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentInquiries.map((inq) => (
                <div key={inq.id} className="flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-white/5">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400/20 to-purple-500/20 flex items-center justify-center text-[10px] font-bold text-cyan-400 shrink-0 mt-0.5">
                    {inq.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm leading-snug" style={{ color: 'var(--admin-text-secondary)' }}>
                      <span className="font-medium" style={{ color: 'var(--admin-text)' }}>{inq.name}</span>
                      {' '}from <span className="font-medium text-cyan-400">{inq.company}</span>
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs font-medium ${statusColors[inq.status] ?? 'text-slate-400'}`}>
                        {inq.status}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--admin-text-muted)' }}>
                        {new Date(inq.created_at).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SEO Health Summary */}
      <div className="admin-card p-6">
        <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--admin-text)' }}>
          SEO Health Overview
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Articles', value: totalArticles, status: 'good' },
            { label: 'Published Articles', value: publishedArticles, status: 'good' },
            { label: 'Total Inquiries', value: inquiries, status: 'good' },
            { label: 'Recent Inquiries', value: recentInquiries.length, status: 'good' },
          ].map((item, i) => (
            <div key={i} className="p-4 rounded-xl" style={{ background: 'var(--admin-input-bg)' }}>
              <p className="text-xs mb-1" style={{ color: 'var(--admin-text-muted)' }}>{item.label}</p>
              <p className="text-xl font-bold text-emerald-400">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
