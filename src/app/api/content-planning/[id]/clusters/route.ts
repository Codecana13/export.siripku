import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const clusterSchema = z.object({
  rank: z.number().int().min(1).max(10),
  title: z.string().trim().min(5).max(300),
  primaryKeyword: z.string().trim().max(200).optional(),
  searchIntent: z.string().trim().max(100).optional(),
});

const bridgeResponseSchema = z.object({ clusters: z.array(clusterSchema).length(10) });

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  const bridgeUrl = process.env.CONTENT_RESEARCH_BRIDGE_URL;
  if (!bridgeUrl) return NextResponse.json({ error: 'Research bridge is not configured' }, { status: 503 });

  try {
    const supabase = await createServerSupabaseClient();
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const { data: selected, error: selectedError } = await supabase.from('topic_recommendations').select('*').eq('project_id', id).eq('status', 'selected').single();
    if (selectedError || !selected) return NextResponse.json({ error: 'Select a main topic before generating clusters' }, { status: 409 });
    const { data: existing } = await supabase.from('cluster_topics').select('id').eq('recommendation_id', selected.id).limit(1);
    if (existing && existing.length > 0) return NextResponse.json({ error: 'Cluster titles already exist for this topic' }, { status: 409 });

    const response = await fetch(bridgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.CONTENT_RESEARCH_BRIDGE_TOKEN ? { Authorization: 'Bearer ' + process.env.CONTENT_RESEARCH_BRIDGE_TOKEN } : {}) },
      body: JSON.stringify({ project, selectedTopic: selected, searchProvider: 'chrome_browser', mode: 'cluster_titles' }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error('Research bridge returned ' + response.status);
    const parsed = bridgeResponseSchema.safeParse(await response.json());
    if (!parsed.success) return NextResponse.json({ error: 'Research bridge returned an invalid cluster result' }, { status: 502 });

    const { data: clusters, error: insertError } = await supabase.from('cluster_topics').insert(parsed.data.clusters.map((cluster) => ({
      project_id: id, recommendation_id: selected.id, rank: cluster.rank, title: cluster.title,
      primary_keyword: cluster.primaryKeyword || null, search_intent: cluster.searchIntent || null, status: 'planned',
    }))).select('*').order('rank');
    if (insertError) throw insertError;
    await supabase.from('content_projects').update({ status: 'outline_pending' }).eq('id', id);
    return NextResponse.json({ projectId: id, clusters: clusters ?? [] });
  } catch (error) {
    console.error('Cluster generation failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to generate clusters' }, { status: 502 });
  }
}
