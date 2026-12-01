import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const requestSchema = z.object({ draftId: z.string().uuid() });
const reviewSchema = z.object({
  decision: z.enum(['approved', 'needs_revision']),
  overallScore: z.number().int().min(0).max(100),
  checks: z.object({
    factsHaveEvidence: z.boolean(),
    noFabricatedExperience: z.boolean(),
    noFabricatedClaims: z.boolean(),
    antiSlopPassed: z.boolean(),
    eeatPlanApplied: z.boolean(),
    searchIntentSatisfied: z.boolean(),
    internalLinksValid: z.boolean(),
  }),
  findings: z.array(z.object({
    severity: z.enum(['high', 'medium', 'low']),
    rule: z.string().trim().max(100),
    message: z.string().trim().max(1000),
    section: z.string().trim().max(300).optional(),
  })).max(100),
  summary: z.string().trim().max(2000),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  const parsedRequest = requestSchema.safeParse(await request.json());
  if (!parsedRequest.success) return NextResponse.json({ error: 'A valid draft id is required' }, { status: 400 });
  const bridgeUrl = process.env.CONTENT_RESEARCH_BRIDGE_URL;
  if (!bridgeUrl) return NextResponse.json({ error: 'Research bridge is not configured' }, { status: 503 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: draft, error: draftError } = await supabase.from('article_drafts').select('*, article_outlines(*)').eq('id', parsedRequest.data.draftId).eq('project_id', id).single();
    if (draftError || !draft) return NextResponse.json({ error: 'Draft not found for this project' }, { status: 404 });
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const { data: sections, error: sectionsError } = await supabase.from('article_draft_sections').select('*').eq('draft_id', draft.id).order('section_index');
    if (sectionsError) throw sectionsError;

    const response = await fetch(bridgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.CONTENT_RESEARCH_BRIDGE_TOKEN ? { Authorization: 'Bearer ' + process.env.CONTENT_RESEARCH_BRIDGE_TOKEN } : {}) },
      body: JSON.stringify({ project, draft, sections: sections ?? [], searchProvider: 'chrome_browser', mode: 'quality_review', rules: { noFabricatedClaims: true, antiSlop: true, eeatRequired: true } }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error('Research bridge returned ' + response.status);
    const parsedReview = reviewSchema.safeParse(await response.json());
    if (!parsedReview.success) return NextResponse.json({ error: 'Quality review returned an invalid result' }, { status: 502 });

    const checks = parsedReview.data.checks;
    const allGatesPassed = Object.values(checks).every(Boolean) && parsedReview.data.decision === 'approved';
    const status = allGatesPassed ? 'approved' : 'needs_revision';
    const { data: updatedDraft, error: updateError } = await supabase.from('article_drafts').update({ quality_report: parsedReview.data, status }).eq('id', draft.id).select('id, title, status, character_count, quality_report, updated_at').single();
    if (updateError) throw updateError;
    return NextResponse.json({ draft: updatedDraft, gatesPassed: allGatesPassed });
  } catch (error) {
    console.error('Article quality review failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to review article draft' }, { status: 502 });
  }
}
