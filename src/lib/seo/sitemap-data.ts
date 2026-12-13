import type { MetadataRoute } from 'next';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { absoluteUrl } from '@/lib/site';
import { getAllAuthorProfiles } from '@/lib/blog/authors';
import { buildArticleDates } from '@/lib/blog/presentation';
import {
  BLOG_CATEGORY_SLUGS,
  SPECIES_SLUGS,
  STATIC_PUBLIC_PATHS,
} from '@/lib/seo/constants';

function staticEntry(
  path: string,
  options: { changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }
): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(path),
    lastModified: new Date(),
    changeFrequency: options.changeFrequency,
    priority: options.priority,
  };
}

export async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = STATIC_PUBLIC_PATHS.map((path) =>
    staticEntry(path, {
      changeFrequency: path === '/' ? 'weekly' : 'monthly',
      priority: path === '/' ? 1 : path === '/blog' ? 0.9 : 0.5,
    })
  );

  const speciesPages: MetadataRoute.Sitemap = SPECIES_SLUGS.map((slug) =>
    staticEntry(`/species/${slug}`, { changeFrequency: 'weekly', priority: 0.8 })
  );

  const categoryPages: MetadataRoute.Sitemap = BLOG_CATEGORY_SLUGS.map((slug) =>
    staticEntry(`/category/${slug}`, { changeFrequency: 'weekly', priority: 0.6 })
  );

  const authorPages: MetadataRoute.Sitemap = getAllAuthorProfiles().map((author) =>
    staticEntry(`/authors/${author.slug}`, { changeFrequency: 'monthly', priority: 0.4 })
  );

  let articlePages: MetadataRoute.Sitemap = [];
  let zhArticlePages: MetadataRoute.Sitemap = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data: articles } = await supabase
        .from('articles')
        .select('slug, published_at, updated_at, created_at, language')
        .eq('status', 'published')
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

      const toEntry = (article: { created_at: string | null; published_at: string | null; updated_at: string | null }) => {
        const dates = buildArticleDates({
          created_at: article.created_at ?? null,
          published_at: article.published_at ?? null,
          updated_at: article.updated_at ?? null,
        });
        const lastmodSource = dates.modifiedAt || dates.publishedAt;
        return lastmodSource ? new Date(lastmodSource) : new Date();
      };

      articlePages = (articles ?? [])
        .filter((article) => article.slug && (article.language ?? 'en') !== 'zh')
        .map((article) => ({
          url: absoluteUrl(`/blog/${article.slug}`),
          lastModified: toEntry(article),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        }));

      zhArticlePages = (articles ?? [])
        .filter((article) => article.slug && article.language === 'zh')
        .map((article) => ({
          url: absoluteUrl(`/zh/blog/${article.slug}`),
          lastModified: toEntry(article),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        }));
    } catch (error) {
      console.error('Failed to load published articles for sitemap:', error);
    }
  }

  const zhPages: MetadataRoute.Sitemap = [
    staticEntry('/zh/blog', { changeFrequency: 'weekly', priority: 0.8 }),
  ];

  return [
    ...staticPages,
    ...speciesPages,
    ...categoryPages,
    ...authorPages,
    ...articlePages,
    ...zhPages,
    ...zhArticlePages,
  ];
}
