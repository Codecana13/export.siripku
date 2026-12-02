import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import BlogCatalog from '@/components/blog/BlogCatalog';
import { getBlogCatalog } from '@/lib/blog/catalog';
import { absoluteUrl } from '@/lib/site';

interface BlogPageProps {
  searchParams?: Promise<{ page?: string; q?: string; category?: string }>;
}

export async function generateMetadata({
  searchParams,
}: BlogPageProps): Promise<Metadata> {
  const sp = searchParams ? await searchParams : {};
  const pageNum = Math.max(1, Number(sp?.page) || 1);
  const q = (sp?.q || '').trim();
  const category = (sp?.category || '').trim();

  const hasSearch = Boolean(q);
  const canonicalPath = hasSearch
    ? '/blog'
    : (() => {
        const params = new URLSearchParams();
        if (category) params.set('category', category);
        if (pageNum > 1) params.set('page', String(pageNum));
        const qs = params.toString();
        return qs ? `/blog?${qs}` : '/blog';
      })();

  const baseTitle = 'Blog — Ornamental Fish Export Guides & Industry Insights';
  const title = hasSearch
    ? `Search "${q}" — Siripku Export Blog`
    : category
      ? `${category}${pageNum > 1 ? ` (Page ${pageNum})` : ''} — Siripku Export Blog`
      : pageNum > 1
        ? `Blog (Page ${pageNum}) — Ornamental Fish Export Guides & Industry Insights`
        : baseTitle;

  const description =
    'Expert guides on ornamental fish and dwarf shrimp export from Indonesia. Learn about guppies, discus, bettas, shipping standards, and international trade tips from Siripku Export.';

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(canonicalPath) },
    robots: hasSearch
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(canonicalPath),
      type: 'website',
    },
  };
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const initialQuery = (resolvedSearchParams?.q || '').trim();
  const initialCategory = (resolvedSearchParams?.category || '').trim();
  const requestedPage = Math.max(1, Number(resolvedSearchParams?.page) || 1);

  const catalog = await getBlogCatalog({
    page: requestedPage,
    query: initialQuery,
    category: initialCategory,
  });

  const visibleItems = [
    ...(catalog.featured ? [catalog.featured] : []),
    ...catalog.articles,
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${absoluteUrl('/blog')}#collection`,
        name: 'Siripku Export Knowledge Hub',
        description:
          'Ornamental fish and dwarf shrimp export guides, aquarium care benchmarks, and international trade insights from Indonesia.',
        url: absoluteUrl('/blog'),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: absoluteUrl('/blog'),
          },
        ],
      },
      ...(visibleItems.length > 0
        ? [
            {
              '@type': 'ItemList',
              itemListElement: visibleItems.map((article, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: article.title,
                url: absoluteUrl(`/blog/${article.slug}`),
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <main className="blog-shell min-h-screen text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <div className="blog-ambient" aria-hidden="true" />
      <section className="relative px-4 pb-12 pt-32 sm:px-6 sm:pt-40 lg:pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <div className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
              <span className="h-px w-10 bg-cyan-400/70" />
              Export knowledge hub
            </div>
            <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
              Practical insight for every shipment.
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-8 text-slate-400 sm:text-lg">
              Guides on ornamental fish sourcing, handling, export documentation, and international trade from Indonesia.
            </p>
          </div>
        </div>
      </section>
      <section className="relative px-4 pb-20 sm:px-6 lg:pb-28">
        <BlogCatalog
          key={`${initialQuery}::${initialCategory}`}
          featured={catalog.featured}
          articles={catalog.articles}
          categories={catalog.categories}
          page={catalog.page}
          totalPages={catalog.totalPages}
          total={catalog.total}
          initialQuery={initialQuery}
          initialCategory={initialCategory}
        />
      </section>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
