import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const evidenceSchema = z.object({
  sourceUrl: z.string().url(),
  sourceTitle: z.string().trim().max(300).optional(),
  reason: z.string().trim().max(1000).optional(),
});

const researchSchema = z.object({
  query: z.string().trim().min(2).max(300),
  sourceUrl: z.string().url(),
  sourceTitle: z.string().trim().max(300).optional(),
  observedPosition: z.number().int().positive().max(100).optional(),
  pageType: z.string().trim().max(100).optional(),
  contentGaps: z.array(z.string().trim().max(500)).max(30).default([]),
  sourceSnapshot: z.record(z.string(), z.unknown()).default({}),
});

const recommendationSchema = z.object({
  rank: z.number().int().min(1).max(5),
  topic: z.string().trim().min(5).max(300),
  primaryKeyword: z.string().trim().min(2).max(200),
  searchIntent: z.string().trim().min(2).max(100),
  businessValue: z.string().trim().max(1000).optional(),
  informationGap: z.string().trim().max(1000).optional(),
  evidence: z.array(evidenceSchema).max(20).default([]),
});

const bridgeResponseSchema = z.object({
  research: z.array(researchSchema).min(1).max(100),
  recommendations: z.array(recommendationSchema).length(5),
});

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });

  const bridgeUrl = process.env.CONTENT_RESEARCH_BRIDGE_URL;
  if (!bridgeUrl) return NextResponse.json({ error: 'Research bridge is not configured' }, { status: 503 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const { data: project, error: projectError } = await supabase.from('content_projects')
      .select('id, keyword, product, target_area, language, audience, business_goal, internal_experience')
      .eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });

    await supabase.from('content_projects').update({ status: 'researching' }).eq('id', id);
    let response: Response;
    try {
      response = await fetch(bridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(process.env.CONTENT_RESEARCH_BRIDGE_TOKEN ? { Authorization: 'Bearer ' + process.env.CONTENT_RESEARCH_BRIDGE_TOKEN } : {}) },
        body: JSON.stringify({ project, searchProvider: 'chrome_browser', searchMode: 'web_results' }),
        signal: AbortSignal.timeout(120_000),
      });
    } catch (bridgeError) {
      await supabase.from('content_projects').update({ status: 'input_submitted' }).eq('id', id);
      throw bridgeError;
    }
    if (!response.ok) {
      const bridgeMessage = await response.text().catch(() => '');
      await supabase.from('content_projects').update({ status: 'input_submitted' }).eq('id', id);
      throw new Error('Research bridge returned ' + response.status + (bridgeMessage ? ': ' + bridgeMessage.slice(0, 500) : ''));
    }

    const parsed = bridgeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      await supabase.from('content_projects').update({ status: 'input_submitted' }).eq('id', id);
      return NextResponse.json({ error: 'Research bridge returned an invalid result' }, { status: 502 });
    }

    const { error: researchError } = await supabase.from('serp_research').insert(parsed.data.research.map((item) => ({
      project_id: id, query: item.query, target_area: project.target_area, language: project.language,
      source_url: item.sourceUrl, source_title: item.sourceTitle || null, observed_position: item.observedPosition || null,
      page_type: item.pageType || null, content_gaps: item.contentGaps, source_snapshot: item.sourceSnapshot,
    })));
    if (researchError) throw new Error('Failed to save research: ' + researchError.message);

    const { error: recommendationError } = await supabase.from('topic_recommendations').insert(parsed.data.recommendations.map((item) => ({
      project_id: id, rank: item.rank, topic: item.topic, primary_keyword: item.primaryKeyword,
      search_intent: item.searchIntent, business_value: item.businessValue || null,
      information_gap: item.informationGap || null, evidence: item.evidence,
    })));
    if (recommendationError) throw new Error('Failed to save recommendations: ' + recommendationError.message);

    await supabase.from('content_projects').update({ status: 'recommendations_ready' }).eq('id', id);
    return NextResponse.json({ projectId: id, recommendations: parsed.data.recommendations });
  } catch (error) {
    console.error('Content research failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Research failed' }, { status: 502 });
  }
}
