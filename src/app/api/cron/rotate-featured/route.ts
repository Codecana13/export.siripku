import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

async function isAuthorized(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: isCmsUser } = await supabase.rpc('is_cms_user');
    return Boolean(isCmsUser);
  } catch {
    return false;
  }
}

async function rotateFeaturedArticle() {
  const supabase = createServiceSupabaseClient();

  const { data: published, error: fetchError } = await supabase
    .from('articles')
    .select('id, title, slug, is_featured, published_at, created_at')
    .eq('status', 'published')
    .order('published_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!published || published.length === 0) {
    return { rotated: false, reason: 'No published articles found', totalPublished: 0 };
  }

  const currentIndex = published.findIndex((a) => Boolean(a.is_featured));
  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % published.length : 0;
  const previous = currentIndex >= 0 ? published[currentIndex] : null;
  const next = published[nextIndex];

  if (previous && previous.id === next.id && published.length === 1) {
    return {
      rotated: false,
      reason: 'Only one published article exists',
      featured: { id: next.id, title: next.title, slug: next.slug },
      totalPublished: 1,
    };
  }

  const { error: clearError } = await supabase
    .from('articles')
    .update({ is_featured: false })
    .eq('is_featured', true)
    .neq('id', next.id);

  if (clearError) {
    throw new Error(clearError.message);
  }

  const { error: setError } = await supabase
    .from('articles')
    .update({ is_featured: true })
    .eq('id', next.id);

  if (setError) {
    throw new Error(setError.message);
  }

  revalidateTag('blog-articles', { expire: 0 });
  revalidatePath('/blog');
  revalidatePath(`/blog/${next.slug}`);

  return {
    rotated: true,
    previous: previous ? { id: previous.id, title: previous.title, slug: previous.slug } : null,
    featured: { id: next.id, title: next.title, slug: next.slug },
    totalPublished: published.length,
  };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await rotateFeaturedArticle();
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
