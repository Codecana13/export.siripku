import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Languages,
  Plus,
} from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import TranslationWorklist, {
  type TranslationItem,
  type TranslationKind,
} from './TranslationWorklist';

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  language: string;
  status: string;
  published_at: string | null;
  created_at: string;
};

type TranslationModel = {
  enPublished: ArticleRow[];
  zhPublished: ArticleRow[];
  enNonPublished: number;
  zhNonPublished: number;
  paired: number;
  queue: TranslationItem[];
};

const KIND_ORDER: Record<TranslationKind, number> = {
  missing: 0,
  in_progress: 1,
  orphan: 2,
};

async function fetchArticles(): Promise<ArticleRow[]> {
  const supabase = await createServerSupabaseClient();
  const rows: ArticleRow[] = [];
  const PAGE_SIZE = 1000;

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('articles')
      .select('id, title, slug, language, status, published_at, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(error.message);

    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  return rows;
}

function buildTranslationModel(rows: ArticleRow[]): TranslationModel {
  const enBySlug = new Map<string, ArticleRow>();
  const zhBySlug = new Map<string, ArticleRow>();

  for (const row of rows) {
    if (row.language === 'en') enBySlug.set(row.slug, row);
    if (row.language === 'zh') zhBySlug.set(row.slug, row);
  }

  const queue: TranslationItem[] = [];
  const englishWithAnyChineseTwin = new Set<string>();

  for (const zh of zhBySlug.values()) {
    const enSlug = zh.slug.endsWith('-zh') ? zh.slug.slice(0, -3) : null;
    const en = enSlug ? enBySlug.get(enSlug) : undefined;

    if (!en) {
      queue.push({
        key: `orphan:${zh.id}`,
        title: zh.title,
        slug: zh.slug,
        language: 'zh',
        status: zh.status,
        publishedAt: zh.published_at,
        createdAt: zh.created_at,
        kind: 'orphan',
        sourceSlug: null,
        targetSlug: zh.slug,
        editHref: `/admin/articles/${zh.id}/edit`,
        viewHref: zh.status === 'published' ? `/zh/blog/${zh.slug}` : null,
      });
      continue;
    }

    englishWithAnyChineseTwin.add(en.slug);

    if (zh.status === 'published') continue;

    queue.push({
      key: `draft:${zh.id}`,
      title: zh.title,
      slug: zh.slug,
      language: 'zh',
      status: zh.status,
      publishedAt: zh.published_at,
      createdAt: zh.created_at,
      kind: 'in_progress',
      sourceSlug: en.slug,
      targetSlug: zh.slug,
      editHref: `/admin/articles/${zh.id}/edit`,
      viewHref: null,
    });
  }

  for (const en of enBySlug.values()) {
    if (en.status !== 'published') continue;
    if (englishWithAnyChineseTwin.has(en.slug)) continue;

    queue.push({
      key: `missing:${en.id}`,
      title: en.title,
      slug: en.slug,
      language: 'en',
      status: en.status,
      publishedAt: en.published_at,
      createdAt: en.created_at,
      kind: 'missing',
      sourceSlug: en.slug,
      targetSlug: `${en.slug}-zh`,
      editHref: `/admin/articles/${en.id}/edit`,
      viewHref: `/blog/${en.slug}`,
    });
  }

  const enPublished = [...enBySlug.values()].filter((row) => row.status === 'published');
  const zhPublished = [...zhBySlug.values()].filter((row) => row.status === 'published');
  const paired = enPublished.filter((en) => zhBySlug.get(`${en.slug}-zh`)?.status === 'published').length;

  queue.sort((a, b) => {
    const kindDifference = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
    if (kindDifference !== 0) return kindDifference;

    const aTime = new Date(a.publishedAt ?? a.createdAt).getTime();
    const bTime = new Date(b.publishedAt ?? b.createdAt).getTime();
    return bTime - aTime;
  });

  return {
    enPublished,
    zhPublished,
    enNonPublished: rows.filter((row) => row.language === 'en' && row.status !== 'published').length,
    zhNonPublished: rows.filter((row) => row.language === 'zh' && row.status !== 'published').length,
    paired,
    queue,
  };
}

function SummaryCard({
  label,
  value,
  note,
  icon: Icon,
  gradient,
}: {
  label: string;
  value: number;
  note: string;
  icon: typeof FileText;
  gradient: string;
}) {
  return (
    <div className="admin-card p-5 group">
      <div className="flex items-start justify-between">
        <div>
          <p
            className="text-xs font-medium mb-1"
            style={{ color: 'var(--admin-text-muted)' }}
          >
            {label}
          </p>
          <p className="text-3xl font-bold" style={{ color: 'var(--admin-text)' }}>
            {value}
          </p>
          <p className="text-xs mt-2" style={{ color: 'var(--admin-text-muted)' }}>
            {note}
          </p>
        </div>
        <div
          className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all`}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="p-3 rounded-xl" style={{ background: 'var(--admin-input-bg)' }}>
      <p className="text-[10px] mb-1" style={{ color: 'var(--admin-text-muted)' }}>
        {label}
      </p>
      <p className="text-lg font-bold" style={{ color: 'var(--admin-text)' }}>
        {value}
      </p>
    </div>
  );
}

function LanguageCard({
  name,
  code,
  flag,
  published,
  nonPublished,
  paired,
  coverage,
  coverageLabel,
  blogPath,
}: {
  name: string;
  code: string;
  flag: string;
  published: number;
  nonPublished: number;
  paired: number;
  coverage: number;
  coverageLabel: string;
  blogPath: string;
}) {
  const rounded = Math.round(coverage);

  return (
    <div className="admin-card p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{flag}</span>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--admin-text)' }}>
              {name}
            </h2>
            <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>
              {code.toUpperCase()}
            </p>
          </div>
        </div>
        <span className="status-badge status-published">Live</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-5">
        <MiniStat label="Published" value={published} />
        <MiniStat label="Non-published" value={nonPublished} />
        <MiniStat label="Paired" value={paired} />
        <MiniStat label="Coverage" value={`${rounded}%`} />
      </div>

      <div className="mt-4">
        <div className="flex justify-between gap-3 text-xs mb-1">
          <span style={{ color: 'var(--admin-text-muted)' }}>{coverageLabel}</span>
          <span style={{ color: 'var(--admin-text)' }}>{rounded}%</span>
        </div>
        <div className="w-full h-2 rounded-full" style={{ background: 'var(--admin-border)' }}>
          <div
            className={`h-full rounded-full transition-all ${
              rounded === 100
                ? 'bg-emerald-400'
                : rounded >= 50
                  ? 'bg-cyan-400'
                  : 'bg-amber-400'
            }`}
            style={{ width: `${rounded}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-white/5 mt-auto">
        <Link
          href={blogPath}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-btn admin-btn-secondary text-xs py-2 flex-1 justify-center flex items-center gap-1.5"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View blog
        </Link>
        <Link
          href="/admin/articles"
          className="admin-btn admin-btn-secondary text-xs py-2 flex-1 justify-center"
        >
          Manage
        </Link>
      </div>
    </div>
  );
}

export default async function LanguagesPage() {
  let rows: ArticleRow[] = [];
  let loadError: string | null = null;

  try {
    rows = await fetchArticles();
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Failed to load articles.';
  }

  const model = loadError ? null : buildTranslationModel(rows);
  const missing = model?.queue.filter((item) => item.kind === 'missing').length ?? 0;
  const inProgress = model?.queue.filter((item) => item.kind === 'in_progress').length ?? 0;
  const orphans = model?.queue.filter((item) => item.kind === 'orphan').length ?? 0;

  const enPublished = model?.enPublished.length ?? 0;
  const zhPublished = model?.zhPublished.length ?? 0;
  const enCoverage = enPublished > 0 && model ? (model.paired / enPublished) * 100 : 0;
  const zhCoverage = zhPublished > 0 && model ? (model.paired / zhPublished) * 100 : 0;

  const header = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>
          Multi-language SEO
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
          Real content data from Supabase. English and Chinese are the active publication
          languages; Chinese versions use the <code className="text-cyan-400">&lt;slug&gt;-zh</code>{' '}
          convention.
        </p>
      </div>
      <Link href="/admin/articles" className="admin-btn admin-btn-primary shrink-0">
        <FileText className="w-4 h-4" />
        Manage articles
      </Link>
    </div>
  );

  if (loadError) {
    return (
      <div className="space-y-6 admin-fade-in">
        {header}
        <div className="admin-card p-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--admin-text)' }}>
              Unable to load articles
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
              {loadError}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!model) return null;

  return (
    <div className="space-y-6 admin-fade-in">
      {header}

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard
          label="English published"
          value={enPublished}
          note="Source language"
          icon={FileText}
          gradient="from-cyan-500 to-blue-500"
        />
        <SummaryCard
          label="Chinese published"
          value={zhPublished}
          note="Translated language"
          icon={Languages}
          gradient="from-emerald-500 to-teal-500"
        />
        <SummaryCard
          label="Paired articles"
          value={model.paired}
          note="Published EN + ZH pairs"
          icon={CheckCircle2}
          gradient="from-amber-500 to-orange-500"
        />
        <SummaryCard
          label="Missing translations"
          value={missing}
          note="English articles without a published Chinese twin"
          icon={AlertCircle}
          gradient="from-purple-500 to-pink-500"
        />
      </div>

      {/* Language overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LanguageCard
          name="English"
          code="en"
          flag="🇺🇸"
          published={enPublished}
          nonPublished={model.enNonPublished}
          paired={model.paired}
          coverage={enCoverage}
          coverageLabel="English articles with a published Chinese version"
          blogPath="/blog"
        />
        <LanguageCard
          name="Chinese (Simplified)"
          code="zh"
          flag="🇨🇳"
          published={zhPublished}
          nonPublished={model.zhNonPublished}
          paired={model.paired}
          coverage={zhCoverage}
          coverageLabel="Chinese articles with an English source"
          blogPath="/zh/blog"
        />
      </div>

      {/* Data quality notice */}
      {orphans > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <p style={{ color: 'var(--admin-text-secondary)' }}>
            <strong className="text-red-300">
              {orphans} Chinese article{orphans === 1 ? '' : 's'} ha{orphans === 1 ? 's' : 've'} no
              English source.
            </strong>{' '}
            They are listed in the worklist under “No source”. Review them before treating the
            Chinese catalog as complete.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <p style={{ color: 'var(--admin-text-secondary)' }}>
            Every published Chinese article has an English source.
          </p>
        </div>
      )}

      {/* Worklist */}
      <div className="admin-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>
              Translation worklist
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
              {missing} missing · {inProgress} in progress · {orphans} without source
            </p>
          </div>
          <Link href="/admin/articles/new" className="admin-btn admin-btn-primary text-xs py-2 shrink-0">
            <Plus className="w-3.5 h-3.5" />
            New article
          </Link>
        </div>

        <TranslationWorklist items={model.queue} />
      </div>

      <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>
        Pairing rule: a Chinese translation must be published with the English slug plus{' '}
        <code className="text-cyan-400">-zh</code>. Chinese rows without an English twin are flagged
        as “No source”. Indonesian is not a published language on this site yet.
      </p>
    </div>
  );
}