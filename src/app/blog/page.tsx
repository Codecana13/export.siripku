import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { ArrowUpRight, Calendar, Tag } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog — Ornamental Fish Export Guides & Industry Insights',
  description: 'Expert guides on ornamental fish export from Indonesia. Learn about guppies, discus, bettas, shipping standards, and international trade tips from Siripku Export.',
  alternates: { canonical: absoluteUrl('/blog') },
  openGraph: { title: 'Blog — Ornamental Fish Export Guides & Industry Insights', description: 'Expert guides on ornamental fish export from Indonesia.', url: absoluteUrl('/blog'), type: 'website' },
};

function formatDate(date: string | null) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date));
}

function excerpt(article: { meta_description: string | null; content_text: string | null }) {
  const content = article.meta_description || article.content_text || '';
  return content.length > 155 ? `${content.slice(0, 152).trimEnd()}…` : content;
}

export default async function BlogPage() {
  let articles: Array<{
    id: string;
    title: string;
    slug: string;
    meta_description: string | null;
    content_text: string | null;
    category: string | null;
    og_image: string | null;
    created_at: string | null;
    is_featured: boolean | null;
  }> = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from('articles')
        .select('id, title, slug, meta_description, content_text, category, og_image, created_at, is_featured')
        .eq('status', 'published')
        .order('created_at', { ascending: false });
      articles = data ?? [];
    } catch (error) {
      console.error('Failed to load published blog articles:', error);
    }
  }


  const featured = articles.find((article) => article.is_featured) ?? articles[0];
  const rest = articles.filter((article) => article.id !== featured?.id);

  return (
    <main className="blog-shell min-h-screen text-white">
      <Navbar />
      <div className="blog-ambient" aria-hidden="true" />
      <section className="relative px-4 pb-12 pt-32 sm:px-6 sm:pt-40 lg:pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <div className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300"><span className="h-px w-10 bg-cyan-400/70" />Export knowledge hub</div>
            <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">Practical insight for every shipment.</h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-8 text-slate-400 sm:text-lg">Guides on ornamental fish sourcing, handling, export documentation, and international trade from Indonesia.</p>
          </div>
        </div>
      </section>
      <section className="relative px-4 pb-20 sm:px-6 lg:pb-28"><div className="mx-auto max-w-7xl">
        {featured ? (
          <Link href={`/blog/${featured.slug}`} className="blog-featured group">
            <div className="blog-featured-media">{featured.og_image ? <img src={featured.og_image} alt="" className="blog-image" /> : <div className="blog-image-placeholder" />}</div>
            <div className="blog-featured-copy">
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300"><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5">Featured guide</span><span>{featured.category || 'Export guide'}</span></div>
              <h2 className="mt-6 text-balance text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">{featured.title}</h2>
              <p className="mt-5 max-w-xl text-pretty leading-7 text-slate-400">{excerpt(featured)}</p>
              <div className="mt-8 flex items-center justify-between gap-4 text-sm text-slate-400"><span className="inline-flex items-center gap-2"><Calendar className="h-4 w-4 text-cyan-400" />{formatDate(featured.created_at)}</span><span className="inline-flex items-center gap-2 font-medium text-cyan-300 transition-transform duration-300 group-hover:translate-x-1">Read guide <ArrowUpRight className="h-4 w-4" /></span></div>
            </div>
          </Link>
        ) : <div className="blog-empty"><Tag className="h-6 w-6 text-cyan-300" /><h2>No published articles yet</h2><p>Published export guides will appear here.</p></div>}
        {rest.length > 0 && <div className="mt-20">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-cyan-100/10 pb-5"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Latest articles</p><h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">Explore more guides</h2></div><span className="hidden text-sm text-slate-500 sm:block">{rest.length} published articles</span></div>
          <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">{rest.map((article) => <Link key={article.id} href={`/blog/${article.slug}`} className="blog-card group"><div className="blog-card-media">{article.og_image ? <img src={article.og_image} alt="" className="blog-image" /> : <div className="blog-image-placeholder" />}</div><div className="pt-5"><div className="flex items-center justify-between gap-3 text-xs font-medium text-cyan-300"><span className="truncate uppercase tracking-[0.14em]">{article.category || 'Export guide'}</span><span className="shrink-0 text-slate-500">{formatDate(article.created_at)}</span></div><h3 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.025em] text-slate-100 transition-colors group-hover:text-cyan-200">{article.title}</h3><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">{excerpt(article)}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300">Read article <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" /></span></div></Link>)}</div>
        </div>}
      </div></section>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
