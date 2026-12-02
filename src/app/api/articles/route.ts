import { createServerSupabaseClient } from '@/lib/supabase/server';
import { revalidateAfterArticleChange } from '@/lib/seo/revalidate';
import { NextResponse } from 'next/server';

const LIST_COLUMNS =
  'id, title, slug, status, category, language, is_featured, created_at, scheduled_date';

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const search = (searchParams.get('search') || '').trim();
    const status = (searchParams.get('status') || 'all').trim();

    if (pageParam !== null || limitParam !== null || search || (status && status !== 'all')) {
      const page = Math.max(1, Number.parseInt(pageParam || '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(limitParam || '20', 10) || 20));
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      const buildFilteredQuery = (selectOpts?: { count?: 'exact'; head?: boolean }) => {
        let query = supabase
          .from('articles')
          .select(LIST_COLUMNS, selectOpts || { count: 'exact' })
          .order('created_at', { ascending: false });

        if (status && status !== 'all') {
          query = query.eq('status', status);
        }

        if (search) {
          const clean = search.replace(/[,()%_\\]/g, ' ').trim();
          if (clean) {
            query = query.or(
              `title.ilike.%${clean}%,slug.ilike.%${clean}%,category.ilike.%${clean}%`
            );
          }
        }

        return query;
      };

      let currentPage = page;
      let { data: articles, error, count } = await buildFilteredQuery().range(from, to);

      if (error && error.code === 'PGRST103') {
        const { count: exactCount, error: countError } = await buildFilteredQuery({
          count: 'exact',
          head: true,
        });
        if (countError) {
          return NextResponse.json({ error: countError.message }, { status: 500 });
        }
        const total = exactCount ?? 0;
        if (total === 0) {
          return NextResponse.json({
            articles: [],
            total: 0,
            page: 1,
            limit,
            totalPages: 1,
          });
        }
        const totalPages = Math.max(1, Math.ceil(total / limit));
        currentPage = Math.min(currentPage, totalPages);
        const clampedFrom = (currentPage - 1) * limit;
        const clampedTo = clampedFrom + limit - 1;
        const retry = await buildFilteredQuery().range(clampedFrom, clampedTo);
        articles = retry.data;
        error = retry.error;
        count = retry.count;
      }

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const total = count ?? 0;
      return NextResponse.json({
        articles: articles || [],
        total,
        page: currentPage,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    const { data: articles, error } = await supabase
      .from('articles')
      .select(LIST_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ articles: articles || [] });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const body = await request.json();

    const { data, error } = await supabase
      .from('articles')
      .insert({
        id: body.id,
        title: body.title,
        slug: body.slug,
        content_html: body.contentHtml,
        content_text: body.contentText,
        seo_title: body.seoTitle,
        meta_description: body.metaDescription,
        focus_keyword: body.focusKeyword,
        schema_markup: body.schemaMarkup,
        canonical_url: body.canonicalUrl,
        og_image: body.ogImage,
        category: body.category,
        tags: body.tags,
        language: body.language,
        status: body.status || 'draft',
        is_featured: body.isFeatured || false,
        scheduled_date: body.scheduledDate || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateAfterArticleChange({ slug: data.slug });

    return NextResponse.json({ article: data });
  } catch (error) {
    console.error('Error creating article:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
