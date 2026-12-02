import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import BlogCatalog, { type BlogListItem } from '@/components/blog/BlogCatalog';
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

export default async function BlogPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialQuery = resolvedSearchParams?.q || '';
  let articles: BlogListItem[] = [];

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
      <section className="relative px-4 pb-20 sm:px-6 lg:pb-28">
        <BlogCatalog articles={articles} initialQuery={initialQuery} />
      </section>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
