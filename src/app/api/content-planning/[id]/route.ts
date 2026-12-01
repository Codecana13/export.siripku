import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const selectionSchema = z.object({ rank: z.number().int().min(1).max(5) });

async function getProjectId(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await getProjectId(context);
  if (!id) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const [{ data: research, error: researchError }, { data: recommendations, error: recommendationsError }, { data: clusters, error: clustersError }, { data: outlines, error: outlinesError }, { data: drafts, error: draftsError }] = await Promise.all([
      supabase.from('serp_research').select('*').eq('project_id', id).order('researched_at', { ascending: false }),
      supabase.from('topic_recommendations').select('*').eq('project_id', id).order('rank'),
      supabase.from('cluster_topics').select('*').eq('project_id', id).order('rank'),
      supabase.from('article_outlines').select('id, title, cluster_id, status, created_at, updated_at').eq('project_id', id).order('created_at', { ascending: false }),
      supabase.from('article_drafts').select('id, title, outline_id, status, character_count, created_at, updated_at').eq('project_id', id).order('created_at', { ascending: false }),
    ]);
    if (researchError || recommendationsError || clustersError || outlinesError || draftsError) return NextResponse.json({ error: 'Unable to load project research' }, { status: 500 });
    return NextResponse.json({ project, research: research ?? [], recommendations: recommendations ?? [], clusters: clusters ?? [], outlines: outlines ?? [], drafts: drafts ?? [] });
  } catch (error) {
    console.error('Content project detail failed:', error);
    return NextResponse.json({ error: 'Unable to load content project' }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await getProjectId(context);
  if (!id) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  const parsed = selectionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'A recommendation rank from 1 to 5 is required' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: recommendation, error: findError } = await supabase.from('topic_recommendations').select('id').eq('project_id', id).eq('rank', parsed.data.rank).single();
    if (findError || !recommendation) return NextResponse.json({ error: 'Recommendation not found' }, { status: 404 });
    const { error: rejectError } = await supabase.from('topic_recommendations').update({ status: 'rejected' }).eq('project_id', id).neq('rank', parsed.data.rank);
    if (rejectError) throw rejectError;
    const { error: selectError } = await supabase.from('topic_recommendations').update({ status: 'selected' }).eq('id', recommendation.id);
    if (selectError) throw selectError;
    const { data: project, error: projectError } = await supabase.from('content_projects').update({ selected_recommendation_id: recommendation.id, status: 'topic_selected' }).eq('id', id).select('*').single();
    if (projectError) throw projectError;
    return NextResponse.json({ project, selectedRecommendationId: recommendation.id });
  } catch (error) {
    console.error('Topic selection failed:', error);
    return NextResponse.json({ error: 'Unable to select topic' }, { status: 500 });
  }
}
