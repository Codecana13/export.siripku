import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { getBlogCatalog } from '@/lib/blog/catalog';
import { buildArticleDates } from '@/lib/blog/presentation';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

const TITLE = '印尼观赏鱼批发指南 | Siripku';
const DESCRIPTION =
  '印尼观赏鱼批发与进口指南:供应商评估、FOB与CIF报价、充氧打包、DOA条款与采购流程,面向中文进口商与批发商。';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: absoluteUrl('/zh/blog'),
    languages: {
      en: absoluteUrl('/blog'),
      'zh-Hans': absoluteUrl('/zh/blog'),
    },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: absoluteUrl('/zh/blog'),
    type: 'website',
    locale: 'zh_CN',
  },
};

function formatDate(value: string | null) {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export default async function ZhBlogPage() {
  const catalog = await getBlogCatalog({ language: 'zh', limit: 24 });
  const items = catalog.featured ? [catalog.featured, ...catalog.articles] : catalog.articles;

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <Navbar />
      <div className="px-4 pb-20 pt-32 sm:px-6 sm:pt-40">
        <div className="mx-auto max-w-5xl">
          <div className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
            <span className="h-px w-10 bg-cyan-400/70" />
            Siripku Export · 中文
          </div>
          <h1 className="text-balance text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
            印尼观赏鱼批发与采购指南
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-base leading-8 text-slate-400">
            面向中文进口商、批发商与观赏鱼店主:供应商评估清单、进口流程、报价术语、充氧打包与到货死亡(DOA)条款。
            内容会随实际出货条件更新。
          </p>

          <div className="mt-12 flex flex-col gap-6">
            {items.map((item) => (
              <Link
                key={item.id}
                href={`/zh/blog/${item.slug}`}
                className="glass-card group rounded-2xl p-6 transition-colors hover:border-cyan-500/40"
              >
                <h2 className="text-xl font-bold text-slate-100 group-hover:text-cyan-300 sm:text-2xl">
                  {item.title}
                </h2>
                {item.meta_description && (
                  <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-400">{item.meta_description}</p>
                )}
                <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
                  {item.category && <span className="text-cyan-400/80">{item.category}</span>}
                  <time>{formatDate(buildArticleDates({
                    created_at: item.created_at,
                    published_at: item.published_at,
                    updated_at: null,
                  }).publishedAt)}</time>
                </div>
              </Link>
            ))}
            {items.length === 0 && (
              <p className="text-sm text-slate-500">内容正在发布中,请稍后查看,或直接联系我们获取报价单。</p>
            )}
          </div>

          <div className="mt-14 glass-card rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-bold">获取报价单</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-slate-400">
              把品系、规格、数量与目的机场发给我们,按 FOB 或 CIF 分别报价。
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="https://wa.me/6289652456206" className="btn-primary" rel="noopener noreferrer" target="_blank">
                WhatsApp 询价
              </a>
              <Link href="/#inquiry" className="btn-secondary">
                填写询价表
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
