import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const revisionSchema = z.object({
  contentMarkdown: z.string().trim().min(20000).max(250000),
  title: z.string().trim().min(5).max(300).optional(),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string; draftId: string }> }) {
  const { id, draftId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(draftId)) return NextResponse.json({ error: 'Invalid project or draft id' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: draft, error: draftError } = await supabase.from('article_drafts').select('*').eq('id', draftId).eq('project_id', id).single();
    if (draftError || !draft) return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
    const { data: sections, error: sectionsError } = await supabase.from('article_draft_sections').select('*').eq('draft_id', draftId).order('section_index');
    if (sectionsError) return NextResponse.json({ error: 'Unable to load draft sections' }, { status: 500 });
    return NextResponse.json({ draft, sections: sections ?? [] });
  } catch (error) {
    console.error('Draft detail failed:', error);
    return NextResponse.json({ error: 'Unable to load draft' }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string; draftId: string }> }) {
  const { id, draftId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(draftId)) return NextResponse.json({ error: 'Invalid project or draft id' }, { status: 400 });
  const parsed = revisionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Revision must contain at least 20,000 characters' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: draft, error } = await supabase.from('article_drafts').update({
      content_markdown: parsed.data.contentMarkdown,
      character_count: parsed.data.contentMarkdown.length,
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      status: 'quality_review',
      quality_report: {},
    }).eq('id', draftId).eq('project_id', id).select('id, title, status, character_count, quality_report, updated_at').single();
    if (error || !draft) return NextResponse.json({ error: 'Draft not found or could not be updated' }, { status: 404 });
    return NextResponse.json({ draft });
  } catch (error) {
    console.error('Draft revision failed:', error);
    return NextResponse.json({ error: 'Unable to revise draft' }, { status: 500 });
  }
}
