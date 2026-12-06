import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { ArrowRight, Tag, Calendar } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { absoluteUrl } from '@/lib/site';

const categoryData: Record<string, { name: string; description: string }> = {
  'export-guides': { name: 'Export Guides', description: 'Comprehensive guides for importing ornamental fish from Indonesia.' },
  'species': { name: 'Species', description: 'Detailed information about ornamental fish species available for export.' },
  'industry': { name: 'Industry News', description: 'Latest news and trends in the ornamental fish export industry.' },
  'care': { name: 'Fish Care', description: 'Expert fish care advice for importers and wholesalers.' },
};

function formatDate(date: string | null) {
  return date ? new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }) : '';
}

function excerpt(article: { meta_description: string | null; content_text: string | null }) {
  return article.meta_description || article.content_text?.slice(0, 150) || '';
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const cat = categoryData[category];
  const title = cat ? `${cat.name} — Siripku Export Blog` : 'Category';
  const description = cat?.description || 'Browse articles by category.';
  const url = absoluteUrl(`/category/${category}`);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
    },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = categoryData[category] || { name: category, description: '' };
  const supabase = await createServerSupabaseClient();
  const { data: articles } = await supabase
    .from('articles')
    .select('slug, title, meta_description, content_text, published_at, created_at')
    .eq('status', 'published')
    .eq('category', category)
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-4">
              <Tag className="w-3 h-3 inline mr-1" />{cat.name}
            </span>
            <h1 className="text-4xl font-bold mb-4">{cat.name}</h1>
            <p className="text-slate-400 max-w-xl mx-auto">{cat.description}</p>
          </div>
          {articles?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((article) => (
                <Link key={article.slug} href={`/blog/${article.slug}`} className="group">
                  <article className="glass-card rounded-2xl p-6 h-full hover:border-cyan-500/30 transition-all flex flex-col">
                    <h3 className="text-lg font-semibold mb-2 group-hover:text-cyan-400 transition-colors">{article.title}</h3>
                    <p className="text-sm text-slate-400 mb-4 flex-1">{excerpt(article)}</p>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(article.published_at || article.created_at)}</span>
                      <span className="text-cyan-400 flex items-center gap-1">Read <ArrowRight className="w-3 h-3" /></span>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-center text-slate-400">No published articles in this category yet.</p>
          )}
        </div>
      </div>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
