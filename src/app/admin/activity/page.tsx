import { AlertCircle, Clock, FileText, MessageSquare } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';

type ActivityItem = {
  key: string;
  type: 'article' | 'inquiry';
  title: string;
  meta: string;
  timestamp: string;
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="space-y-6 admin-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>
          Activity Logs
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
          Recent articles and inquiries from Supabase.
        </p>
      </div>
      <div className="admin-card p-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--admin-text)' }}>
            Unable to load activity
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function ActivityPage() {
  let supabase: Awaited<ReturnType<typeof createServerSupabaseClient>> | null = null;

  try {
    supabase = await createServerSupabaseClient();
  } catch (error) {
    return (
      <ErrorState message={error instanceof Error ? error.message : 'Supabase is not configured.'} />
    );
  }

  if (!supabase) return null;

  const [articlesResult, inquiriesResult] = await Promise.allSettled([
    supabase
      .from('articles')
      .select('id,title,status,language,created_at,updated_at')
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('inquiries')
      .select('id,name,company,status,created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const articles = articlesResult.status === 'fulfilled' ? articlesResult.value.data ?? [] : [];
  const inquiries =
    inquiriesResult.status === 'fulfilled' ? inquiriesResult.value.data ?? [] : [];
  const articlesError =
    articlesResult.status === 'fulfilled' ? articlesResult.value.error?.message : null;
  const inquiriesError =
    inquiriesResult.status === 'fulfilled' ? inquiriesResult.value.error?.message : null;

  const items: ActivityItem[] = [
    ...articles.map((article) => ({
      key: `article-${article.id}`,
      type: 'article' as const,
      title: article.title,
      meta: `${article.status}${article.language ? ` · ${article.language}` : ''}`,
      timestamp: article.updated_at ?? article.created_at,
    })),
    ...inquiries.map((inquiry) => ({
      key: `inquiry-${inquiry.id}`,
      type: 'inquiry' as const,
      title: inquiry.company ? `${inquiry.name} at ${inquiry.company}` : inquiry.name,
      meta: inquiry.status,
      timestamp: inquiry.created_at,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const visibleItems = items.slice(0, 8);

  if (articlesError && articles.length === 0) {
    return <ErrorState message={articlesError} />;
  }

  return (
    <div className="space-y-6 admin-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>
          Activity Logs
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
          Recent articles and inquiries from Supabase.
        </p>
      </div>

      {inquiriesError && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p style={{ color: 'var(--admin-text-secondary)' }}>
            Inquiry data is unavailable ({inquiriesError}). Showing article activity only.
          </p>
        </div>
      )}

      <div className="admin-card p-6">
        {visibleItems.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 gap-3 text-center"
            style={{ color: 'var(--admin-text-muted)' }}
          >
            <FileText className="w-10 h-10 opacity-50" />
            <p className="text-sm">No recent activity found.</p>
          </div>
        ) : (
          <div className="relative">
            <div
              className="absolute left-[19px] top-0 bottom-0 w-px"
              style={{ background: 'var(--admin-border)' }}
            />
            <div className="space-y-6">
              {visibleItems.map((item) => {
                const isArticle = item.type === 'article';
                const Icon = isArticle ? FileText : MessageSquare;
                return (
                  <div key={item.key} className="flex gap-4 relative">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 z-10 shadow-lg ${
                        isArticle
                          ? 'bg-gradient-to-br from-cyan-500 to-blue-500'
                          : 'bg-gradient-to-br from-emerald-500 to-teal-500'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 pb-2">
                      <p
                        className="text-sm leading-snug"
                        style={{ color: 'var(--admin-text-secondary)' }}
                      >
                        <span className="font-semibold" style={{ color: 'var(--admin-text)' }}>
                          {isArticle ? 'Article' : 'Inquiry'}
                        </span>{' '}
                        — {item.title}
                      </p>
                      <p
                        className="text-xs mt-1 flex items-center gap-1"
                        style={{ color: 'var(--admin-text-muted)' }}
                      >
                        <Clock className="w-3 h-3" /> {item.meta} · {formatDate(item.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>
        This feed is derived from the latest articles and inquiries. Detailed audit logs for admin
        actions are not enabled.
      </p>
    </div>
  );
}