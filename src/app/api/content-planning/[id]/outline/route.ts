import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const requestSchema = z.object({ clusterId: z.string().uuid().optional() });
const sectionSchema = z.object({
  h2: z.string().trim().min(2).max(200),
  purpose: z.string().trim().max(1000),
  keyPoints: z.array(z.string().trim().max(500)).max(20),
  evidenceNeeded: z.array(z.string().trim().max(500)).max(20),
  wordTarget: z.number().int().positive().max(5000),
});
const outlineSchema = z.object({
  title: z.string().trim().min(5).max(300),
  seoTitle: z.string().trim().max(70),
  metaTitle: z.string().trim().max(70),
  metaDescription: z.string().trim().max(180),
  h1: z.string().trim().min(5).max(300),
  targetKeyword: z.string().trim().min(2).max(200),
  searchIntent: z.string().trim().max(120),
  snippetAnswer: z.string().trim().max(1000),
  eeatPlan: z.array(z.string().trim().max(500)).max(20),
  sections: z.array(sectionSchema).min(2).max(30),
  faq: z.array(z.object({ question: z.string().trim().max(300), answerFocus: z.string().trim().max(800) })).max(15),
  internalLinkOpportunities: z.array(z.object({ anchor: z.string().trim().max(200), target: z.string().trim().max(300) })).max(30),
});

const bridgeResponseSchema = z.object({ outline: outlineSchema });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  const parsedRequest = requestSchema.safeParse(await request.json());
  if (!parsedRequest.success) return NextResponse.json({ error: 'Invalid outline request' }, { status: 400 });
  const bridgeUrl = process.env.CONTENT_RESEARCH_BRIDGE_URL;
  if (!bridgeUrl) return NextResponse.json({ error: 'Research bridge is not configured' }, { status: 503 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const { data: selected, error: selectedError } = await supabase.from('topic_recommendations').select('*').eq('project_id', id).eq('status', 'selected').single();
    if (selectedError || !selected) return NextResponse.json({ error: 'Select a main topic before generating an outline' }, { status: 409 });

    let cluster = null;
    if (parsedRequest.data.clusterId) {
      const { data, error } = await supabase.from('cluster_topics').select('*').eq('id', parsedRequest.data.clusterId).eq('project_id', id).eq('recommendation_id', selected.id).single();
      if (error || !data) return NextResponse.json({ error: 'Cluster not found for the selected topic' }, { status: 404 });
      cluster = data;
    }
    const existingQuery = supabase.from('article_outlines').select('id').eq('project_id', id).eq('recommendation_id', selected.id);
    const { data: existing } = cluster ? await existingQuery.eq('cluster_id', cluster.id).limit(1) : await existingQuery.is('cluster_id', null).limit(1);
    if (existing && existing.length > 0) return NextResponse.json({ error: 'An outline already exists for this article' }, { status: 409 });

    const response = await fetch(bridgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.CONTENT_RESEARCH_BRIDGE_TOKEN ? { Authorization: 'Bearer ' + process.env.CONTENT_RESEARCH_BRIDGE_TOKEN } : {}) },
      body: JSON.stringify({ project, selectedTopic: selected, cluster, searchProvider: 'chrome_browser', mode: 'article_outline' }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error('Research bridge returned ' + response.status);
    const bridgeResult = bridgeResponseSchema.safeParse(await response.json());
    if (!bridgeResult.success) return NextResponse.json({ error: 'Research bridge returned an invalid outline' }, { status: 502 });

    const { data: outline, error: insertError } = await supabase.from('article_outlines').insert({
      project_id: id, recommendation_id: selected.id, cluster_id: cluster?.id ?? null,
      title: bridgeResult.data.outline.title, outline: bridgeResult.data.outline, created_by: (await supabase.auth.getUser()).data.user?.id ?? null,
    }).select('*').single();
    if (insertError) throw insertError;
    if (cluster) await supabase.from('cluster_topics').update({ status: 'outlined' }).eq('id', cluster.id);
    return NextResponse.json({ outline }, { status: 201 });
  } catch (error) {
    console.error('Outline generation failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to generate outline' }, { status: 502 });
  }
}
