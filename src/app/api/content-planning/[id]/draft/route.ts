import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const requestSchema = z.object({ outlineId: z.string().uuid() });
const sectionSchema = z.object({
  heading: z.string().trim().min(2).max(300),
  contentMarkdown: z.string().trim().min(100).max(100000),
});
const draftSchema = z.object({
  title: z.string().trim().min(5).max(300),
  contentMarkdown: z.string().trim().min(20000).max(250000),
  sections: z.array(sectionSchema).min(2).max(40),
  qualityReport: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  const parsedRequest = requestSchema.safeParse(await request.json());
  if (!parsedRequest.success) return NextResponse.json({ error: 'A valid outline id is required' }, { status: 400 });
  const bridgeUrl = process.env.CONTENT_RESEARCH_BRIDGE_URL;
  if (!bridgeUrl) return NextResponse.json({ error: 'Research bridge is not configured' }, { status: 503 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const { data: outline, error: outlineError } = await supabase.from('article_outlines').select('*').eq('id', parsedRequest.data.outlineId).eq('project_id', id).single();
    if (outlineError || !outline) return NextResponse.json({ error: 'Outline not found for this project' }, { status: 404 });
    const { data: existing } = await supabase.from('article_drafts').select('id, status').eq('outline_id', outline.id).in('status', ['draft', 'quality_review', 'approved']).limit(1);
    if (existing && existing.length > 0) return NextResponse.json({ error: 'A draft already exists for this outline' }, { status: 409 });

    const response = await fetch(bridgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.CONTENT_RESEARCH_BRIDGE_TOKEN ? { Authorization: 'Bearer ' + process.env.CONTENT_RESEARCH_BRIDGE_TOKEN } : {}) },
      body: JSON.stringify({ project, outline, searchProvider: 'chrome_browser', mode: 'article_draft', rules: { minCharacters: 20000, humanExperienceOnlyFromEvidence: true, antiSlop: true, noFabricatedClaims: true } }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error('Research bridge returned ' + response.status);
    const bridgeResult = draftSchema.safeParse(await response.json());
    if (!bridgeResult.success) return NextResponse.json({ error: 'Draft failed validation. It must contain at least 20,000 characters and valid sections.' }, { status: 502 });

    const currentUser = await supabase.auth.getUser();
    const { data: draft, error: draftError } = await supabase.from('article_drafts').insert({
      project_id: id, outline_id: outline.id, title: bridgeResult.data.title,
      content_markdown: bridgeResult.data.contentMarkdown, character_count: bridgeResult.data.contentMarkdown.length,
      quality_report: bridgeResult.data.qualityReport, status: 'quality_review', created_by: currentUser.data.user?.id ?? null,
    }).select('*').single();
    if (draftError || !draft) throw draftError || new Error('Draft was not saved');
    const { error: sectionsError } = await supabase.from('article_draft_sections').insert(bridgeResult.data.sections.map((section, index) => ({
      draft_id: draft.id, section_index: index, heading: section.heading, content_markdown: section.contentMarkdown,
      character_count: section.contentMarkdown.length, status: 'draft',
    })));
    if (sectionsError) throw sectionsError;
    await supabase.from('content_projects').update({ status: 'review' }).eq('id', id);
    return NextResponse.json({ draft }, { status: 201 });
  } catch (error) {
    console.error('Article draft generation failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to generate article draft' }, { status: 502 });
  }
}
