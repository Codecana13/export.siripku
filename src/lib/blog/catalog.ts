import { createClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { getSupabaseConfig } from '@/lib/supabase/env';

export interface BlogListItem {
  id: string;
  title: string;
  slug: string;
  meta_description: string | null;
  category: string | null;
  og_image: string | null;
  published_at: string | null;
  created_at: string | null;
  is_featured: boolean | null;
}

export interface BlogCatalogResult {
  featured: BlogListItem | null;
  articles: BlogListItem[];
  categories: string[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const BLOG_PAGE_SIZE = 12;

const BLOG_CARD_COLUMNS =
  'id, title, slug, meta_description, category, og_image, published_at, created_at, is_featured';

function createPublicBlogClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  return createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function sanitizeSearch(input: string): string {
  return input.replace(/[,()%_\\]/g, ' ').trim();
}

async function fetchBlogCatalogUncached(params: {
  page: number;
  query: string;
  category: string;
  limit: number;
  language: string;
}): Promise<BlogCatalogResult> {
  const supabase = createPublicBlogClient();
  if (!supabase) {
    return {
      featured: null,
      articles: [],
      categories: [],
      total: 0,
      page: 1,
      limit: params.limit,
      totalPages: 1,
    };
  }

  const cleanQuery = sanitizeSearch(params.query);
  const cleanCategory = params.category.trim();
  const language = params.language || 'en';
  const isFiltered = Boolean(cleanQuery || cleanCategory);
  const requestedPage = Math.max(1, params.page);

  // Load distinct categories + featured article in parallel
  const [categoriesRes, featuredRes] = await Promise.all([
    supabase
      .from('articles')
      .select('category')
      .eq('status', 'published')
      .eq('language', language)
      .not('category', 'is', null),
    !isFiltered
      ? supabase
          .from('articles')
          .select(BLOG_CARD_COLUMNS)
          .eq('status', 'published')
          .eq('language', language)
          .order('is_featured', { ascending: false, nullsFirst: false })
          .order('published_at', { ascending: false, nullsFirst: false })
          .order('created_at', { ascending: false })
          .limit(1)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const categories = Array.from(
    new Set(
      (categoriesRes.data || [])
        .map((row) => (row.category || '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const featured: BlogListItem | null =
    !isFiltered && featuredRes.data && featuredRes.data.length > 0
      ? (featuredRes.data[0] as BlogListItem)
      : null;

  const buildListQuery = (selectOpts?: { count?: 'exact'; head?: boolean }) => {
    let q = supabase
      .from('articles')
      .select(BLOG_CARD_COLUMNS, selectOpts || { count: 'exact' })
      .eq('status', 'published')
      .eq('language', language)
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (!isFiltered && featured) {
      q = q.neq('id', featured.id);
    }

    if (cleanCategory) {
      q = q.eq('category', cleanCategory);
    }

    if (cleanQuery) {
      q = q.or(
        `title.ilike.%${cleanQuery}%,category.ilike.%${cleanQuery}%,meta_description.ilike.%${cleanQuery}%`
      );
    }

    return q;
  };

  let currentPage = requestedPage;
  const from = (currentPage - 1) * params.limit;
  const to = from + params.limit - 1;

  let { data, error, count } = await buildListQuery().range(from, to);

  if (error && error.code === 'PGRST103') {
    const { count: exactCount, error: countError } = await buildListQuery({
      count: 'exact',
      head: true,
    });

    if (countError) {
      throw new Error(countError.message);
    }

    const total = exactCount ?? 0;
    if (total === 0) {
      return {
        featured: currentPage === 1 ? featured : null,
        articles: [],
        categories,
        total: 0,
        page: 1,
        limit: params.limit,
        totalPages: 1,
      };
    }

    const totalPages = Math.max(1, Math.ceil(total / params.limit));
    currentPage = Math.min(currentPage, totalPages);
    const clampedFrom = (currentPage - 1) * params.limit;
    const clampedTo = clampedFrom + params.limit - 1;
    const retry = await buildListQuery().range(clampedFrom, clampedTo);
    data = retry.data;
    error = retry.error;
    count = retry.count;
  }

  if (error) {
    throw new Error(error.message);
  }

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));

  return {
    featured: !isFiltered && currentPage === 1 ? featured : null,
    articles: (data || []) as BlogListItem[],
    categories,
    total,
    page: currentPage,
    limit: params.limit,
    totalPages,
  };
}

const getCachedBlogCatalog = unstable_cache(
  async (page: number, query: string, category: string, limit: number, language: string) =>
    fetchBlogCatalogUncached({ page, query, category, limit, language }),
  ['blog-catalog-v2'],
  {
    revalidate: 60,
    tags: ['blog-articles'],
  }
);

export async function getBlogCatalog(options?: {
  page?: number;
  query?: string;
  category?: string;
  limit?: number;
  language?: string;
}): Promise<BlogCatalogResult> {
  const page = Math.max(1, Number(options?.page) || 1);
  const query = (options?.query || '').trim();
  const category = (options?.category || '').trim();
  const limit = options?.limit || BLOG_PAGE_SIZE;
  const language = (options?.language || 'en').trim();

  try {
    return await getCachedBlogCatalog(page, query, category, limit, language);
  } catch (error) {
    console.error('Failed to load cached blog catalog:', error);
    return {
      featured: null,
      articles: [],
      categories: [],
      total: 0,
      page: 1,
      limit,
      totalPages: 1,
    };
  }
}
