import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { revalidateAfterArticleChange } from '@/lib/seo/revalidate';

const requestSchema = z.object({
  draftId: z.string().uuid(),
  confirmPublish: z.literal(true),
  category: z.string().trim().max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
});

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 240) || 'article';
}

function markdownToSafeHtml(markdown: string) {
  const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return markdown.split(/\r?\n\s*\r?\n/).map((block) => {
    const text = escapeHtml(block.trim());
    if (!text) return '';
    const heading = text.match(/^(#{1,6})\s+(.+)$/);
    if (heading) return '<h' + heading[1].length + '>' + heading[2] + '</h' + heading[1].length + '>';
    return '<p>' + text.replace(/\r?\n/g, '<br>') + '</p>';
  }).filter(Boolean).join('\n');
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });

  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Publishing requires draftId and confirmPublish: true' }, { status: 400 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: userResult } = await supabase.auth.getUser();
    if (!userResult.user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const { data: draft, error: draftError } = await supabase.from('article_drafts').select('*, article_outlines(*)').eq('id', parsed.data.draftId).eq('project_id', id).single();
    if (draftError || !draft) return NextResponse.json({ error: 'Draft not found for this project' }, { status: 404 });
    if (draft.status !== 'approved') return NextResponse.json({ error: 'Only a draft that passed quality review can be published' }, { status: 409 });

    const outline = Array.isArray(draft.article_outlines) ? draft.article_outlines[0] : draft.article_outlines;
    const title = draft.title.trim();
    const baseSlug = slugify(title);
    const { data: slugMatches } = await supabase.from('articles').select('slug').like('slug', baseSlug + '%').limit(100);
    const used = new Set((slugMatches ?? []).map((article) => article.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (used.has(slug)) slug = baseSlug + '-' + suffix++;

    const { data: article, error: articleError } = await supabase.from('articles').insert({
      title,
      slug,
      content_html: markdownToSafeHtml(draft.content_markdown),
      content_text: draft.content_markdown,
      seo_title: outline?.seo_title ?? outline?.seoTitle ?? title,
      meta_description: outline?.meta_description ?? outline?.metaDescription ?? null,
      focus_keyword: outline?.target_keyword ?? outline?.targetKeyword ?? null,
      category: parsed.data.category ?? null,
      tags: parsed.data.tags ?? [],
      language: 'en',
      status: 'published',
      is_featured: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).select('*').single();
    if (articleError || !article) throw articleError || new Error('Published article was not saved');

    const { error: updateError } = await supabase.from('article_drafts').update({ status: 'published' }).eq('id', draft.id).eq('status', 'approved');
    if (updateError) throw updateError;
    await supabase.from('content_projects').update({ status: 'published' }).eq('id', id);
    revalidateAfterArticleChange({ slug });
    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    console.error('Manual article publish failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to publish article' }, { status: 500 });
  }
}
