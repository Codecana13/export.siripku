import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { Calendar, Clock, MessageCircle } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { absoluteUrl, getSiteUrl, normalizeSiteDomain } from '@/lib/site';
import { getAuthorProfile } from '@/lib/blog/authors';
import {
  buildArticleDates,
  extractArticleImageUrls,
  extractFaqs,
  normalizeArticleImages,
  shouldRenderArticleHero,
} from '@/lib/blog/presentation';

export const dynamic = 'force-dynamic';

async function getZhArticle(slug: string) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .eq('language', 'zh')
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getZhArticle(slug);
  if (!article) return { title: { absolute: '文章不存在 | Siripku' } };

  const canonicalUrl = article.canonical_url
    ? normalizeSiteDomain(article.canonical_url)
    : absoluteUrl(`/zh/blog/${slug}`);
  const title = article.seo_title || article.title || '文章';
  const metaTitle = title.includes('|') ? { absolute: title } : title;
  const description = article.meta_description || '';

  // Translations are stored as `<en-slug>-zh`; declare the pair when the English original exists.
  const enSlug = slug.endsWith('-zh') ? slug.slice(0, -3) : null;
  const { data: enTwin } = enSlug
    ? await (await createServerSupabaseClient())
        .from('articles')
        .select('slug')
        .eq('slug', enSlug)
        .eq('status', 'published')
        .eq('language', 'en')
        .maybeSingle()
    : { data: null };

  return {
    title: metaTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
      ...(enTwin && enSlug
        ? {
            languages: {
              en: absoluteUrl(`/blog/${enSlug}`),
              'zh-Hans': absoluteUrl(`/zh/blog/${slug}`),
              'x-default': absoluteUrl(`/blog/${enSlug}`),
            },
          }
        : {}),
    },
    openGraph: {
      title: metaTitle,
      description,
      url: canonicalUrl,
      type: 'article',
      locale: 'zh_CN',
      ...(article.og_image ? { images: [{ url: article.og_image, alt: article.title || '文章配图' }] } : {}),
    },
  };
}

export default async function ZhArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getZhArticle(slug);
  if (!article) notFound();

  const supabase = await createServerSupabaseClient();
  const { data: moreArticles } = await supabase
    .from('articles')
    .select('title, slug, published_at, created_at')
    .eq('status', 'published')
    .eq('language', 'zh')
    .neq('id', article.id)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(4);

  const canonicalUrl = article.canonical_url
    ? normalizeSiteDomain(article.canonical_url)
    : absoluteUrl(`/zh/blog/${slug}`);
  const siteUrl = getSiteUrl();
  const articleTitle = article.title || '文章';
  const htmlContent = normalizeArticleImages(
    article.content_html || article.content_text || '<p>内容暂缺。</p>',
    articleTitle
  );
  const showHeroImage = shouldRenderArticleHero(article.og_image ?? null, htmlContent);
  const articleImages = extractArticleImageUrls(article.og_image, htmlContent);
  const faqs = extractFaqs(htmlContent);
  const dates = buildArticleDates({
    created_at: article.created_at ?? null,
    published_at: article.published_at ?? null,
    updated_at: article.updated_at ?? null,
  });
  const author = getAuthorProfile(article.author_slug);

  const jsonLdGraph: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      '@id': `${canonicalUrl}#article`,
      headline: articleTitle,
      description: article.meta_description || '',
      inLanguage: 'zh-Hans',
      image: articleImages.length > 0 ? articleImages : [absoluteUrl('/images/og-cover.jpg')],
      author: { '@type': 'Person', name: author.name },
      publisher: {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Siripku Export',
        url: siteUrl,
        logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png'), width: 707, height: 707 },
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      ...(dates.publishedAt ? { datePublished: dates.publishedAt } : {}),
      ...(dates.modifiedAt ? { dateModified: dates.modifiedAt } : {}),
      url: canonicalUrl,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: '中文指南', item: absoluteUrl('/zh/blog') },
        { '@type': 'ListItem', position: 3, name: articleTitle, item: canonicalUrl },
      ],
    },
  ];

  if (faqs.length > 0) {
    jsonLdGraph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    });
  }

  const formatDate = (value: string | null) => {
    if (!value) return '';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  };

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph }) }}
      />

      <div className="px-4 pb-20 pt-28">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <nav className="mb-8 flex items-center gap-2 text-sm text-slate-500">
              <Link href="/" className="transition-colors hover:text-cyan-400">首页</Link>
              <span>/</span>
              <Link href="/zh/blog" className="transition-colors hover:text-cyan-400">中文指南</Link>
              <span>/</span>
              <span className="max-w-xs truncate text-slate-400">{articleTitle}</span>
            </nav>

            <header className="mb-10">
              {article.category && (
                <div className="mb-4 text-sm font-medium text-cyan-400">{article.category}</div>
              )}
              <h1 className="mb-6 text-3xl font-bold leading-tight md:text-4xl lg:text-5xl">{articleTitle}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                <span>{author.name}</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <time dateTime={dates.publishedAt || undefined}>{formatDate(dates.publishedAt)}</time>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />约 5 分钟
                </span>
              </div>
            </header>

            {showHeroImage && article.og_image && (
              <div className="mb-10 overflow-hidden rounded-2xl border border-cyan-500/20">
                <img src={article.og_image} alt={articleTitle} width={1200} height={675} className="h-auto w-full" />
              </div>
            )}

            <div
              className="article-content prose prose-invert prose-cyan max-w-none prose-lg prose-headings:font-bold prose-h2:mt-10 prose-h2:mb-4 prose-h2:text-2xl prose-h3:text-xl prose-p:leading-relaxed prose-p:text-slate-300 prose-li:text-slate-300 prose-a:text-cyan-400"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            <div className="glass-card mt-12 rounded-2xl p-8 text-center">
              <h2 className="mb-3 text-2xl font-bold">获取报价单</h2>
              <p className="mx-auto mb-6 max-w-lg text-slate-400">
                把品系、规格、数量与目的机场发给我们,按 FOB 或 CIF 分别报价,并附包装方式与 DOA 条款。
              </p>
              <div className="flex flex-col justify-center gap-3 sm:flex-row">
                <a
                  href="https://wa.me/6289652456206"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <MessageCircle className="h-5 w-5" /> WhatsApp 询价
                </a>
                <Link href="/#inquiry" className="btn-secondary">填写询价表</Link>
              </div>
            </div>
          </article>

          <aside className="lg:col-span-4">
            <div className="sticky top-28">
              <div className="mb-6 flex items-center gap-2 border-b border-cyan-500/20 pb-4">
                <div className="h-2 w-2 rounded-full bg-cyan-400" />
                <h2 className="text-lg font-bold text-slate-100">更多指南</h2>
              </div>
              <div className="flex flex-col gap-5">
                {(moreArticles || []).map((item) => (
                  <Link key={item.slug} href={`/zh/blog/${item.slug}`} className="group block">
                    <h3 className="mb-1 line-clamp-2 text-sm font-semibold text-slate-200 transition-colors group-hover:text-cyan-400">
                      {item.title}
                    </h3>
                    <div className="text-[11px] text-slate-500">
                      {formatDate(buildArticleDates({
                        created_at: item.created_at,
                        published_at: item.published_at,
                        updated_at: null,
                      }).publishedAt)}
                    </div>
                  </Link>
                ))}
                {(!moreArticles || moreArticles.length === 0) && (
                  <p className="text-sm italic text-slate-500">暂无其他文章。</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
