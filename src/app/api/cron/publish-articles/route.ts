import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { revalidateAfterArticleChange } from '@/lib/seo/revalidate';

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

interface PublishedDueRow {
  id: string;
  slug: string;
  published_at: string;
}

async function publishDueArticles() {
  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase.rpc('publish_due_siripku_articles');

  if (error) {
    throw new Error(error.message);
  }

  const published = (data || []) as PublishedDueRow[];
  for (const row of published) {
    if (row.slug) {
      revalidateAfterArticleChange({ slug: row.slug });
    }
  }

  return {
    publishedCount: published.length,
    published,
  };
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await publishDueArticles();
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
