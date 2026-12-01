import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

const callbackSchema = z.object({
  jobId: z.string().uuid(), projectId: z.string().uuid(),
  stage: z.enum(['validation', 'research', 'recommendations', 'clusters', 'outline', 'draft', 'review', 'revision']),
  status: z.enum(['running', 'completed', 'failed', 'skipped']),
  output: z.record(z.string(), z.unknown()).default({}), input: z.record(z.string(), z.unknown()).default({}),
  error: z.string().trim().max(4000).optional(),
});
const projectStatus: Record<string, string> = { validation: 'running', research: 'researching', recommendations: 'recommendations_ready', clusters: 'clusters_ready', outline: 'outline_ready', draft: 'draft_ready', review: 'awaiting_approval', revision: 'revision_required' };
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const array = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : [];
const text = (value: unknown) => typeof value === 'string' ? value : '';
const number = (value: unknown) => typeof value === 'number' && Number.isInteger(value) ? value : null;

async function materialize(supabase: ReturnType<typeof createServiceSupabaseClient>, payload: z.infer<typeof callbackSchema>) {
  if (payload.status !== 'completed') return;
  const output = payload.output;
  if (payload.stage === 'research') {
    const research = array(output.research);
    const recommendations = array(output.recommendations);
    if (research.length) {
      const { error } = await supabase.from('serp_research').insert(research.map((item) => ({
        project_id: payload.projectId, query: text(item.query), target_area: text(item.targetArea), language: text(item.language) || 'en',
        source_url: text(item.sourceUrl), source_title: text(item.sourceTitle) || null, observed_position: number(item.observedPosition),
        page_type: text(item.pageType) || null, content_gaps: Array.isArray(item.contentGaps) ? item.contentGaps : [], source_snapshot: item.sourceSnapshot && typeof item.sourceSnapshot === 'object' ? item.sourceSnapshot : {},
      })));
      if (error) throw error;
    }
    if (recommendations.length) {
      const { error } = await supabase.from('topic_recommendations').upsert(recommendations.map((item, index) => ({
        project_id: payload.projectId, rank: number(item.rank) ?? index + 1, topic: text(item.topic), primary_keyword: text(item.primaryKeyword),
        search_intent: text(item.searchIntent) || 'informational', business_value: text(item.businessValue) || null,
        information_gap: text(item.informationGap) || null, evidence: Array.isArray(item.evidence) ? item.evidence : [],
      })), { onConflict: 'project_id,rank' });
      if (error) throw error;
    }
  }
  if (payload.stage === 'clusters') {
    const recommendationId = text(output.recommendationId) || text(payload.input.recommendationId);
    const clusters = array(output.clusters);
    if (recommendationId && clusters.length) {
      const { error } = await supabase.from('cluster_topics').upsert(clusters.map((item, index) => ({
        project_id: payload.projectId, recommendation_id: recommendationId, rank: number(item.rank) ?? index + 1,
        title: text(item.title), primary_keyword: text(item.primaryKeyword) || null, search_intent: text(item.searchIntent) || null,
      })), { onConflict: 'recommendation_id,rank' });
      if (error) throw error;
    }
  }
  if (payload.stage === 'outline') {
    const outline = record(output.outline);
    if (text(outline.title)) {
      const { error } = await supabase.from('article_outlines').insert({
        project_id: payload.projectId, recommendation_id: text(outline.recommendationId) || null, cluster_id: text(outline.clusterId) || null,
        title: text(outline.title), outline, status: 'draft',
      });
      if (error) throw error;
    }
  }
  if (payload.stage === 'draft' || payload.stage === 'revision') {
    const draft = record(output.draft);
    const outlineId = text(draft.outlineId) || text(payload.input.outlineId);
    const contentMarkdown = text(draft.contentMarkdown);
    if (outlineId && text(draft.title) && contentMarkdown) {
      const { data, error } = await supabase.from('article_drafts').insert({
        project_id: payload.projectId, outline_id: outlineId, title: text(draft.title), content_markdown: contentMarkdown,
        character_count: contentMarkdown.length, status: payload.stage === 'revision' ? 'quality_review' : 'quality_review', quality_report: record(draft.qualityReport),
      }).select('id').single();
      if (error) throw error;
      const sections = array(draft.sections);
      if (data?.id && sections.length) {
        const { error: sectionError } = await supabase.from('article_draft_sections').insert(sections.map((section, index) => ({
          draft_id: data.id, section_index: number(section.sectionIndex) ?? index, heading: text(section.heading) || 'Section ' + (index + 1),
          content_markdown: text(section.contentMarkdown), character_count: text(section.contentMarkdown).length,
        })));
        if (sectionError) throw sectionError;
      }
    }
  }
}

export async function POST(request: Request) {
  const callbackToken = process.env.OPENCLAW_CONTENT_CALLBACK_TOKEN;
  if (!callbackToken || request.headers.get('authorization') !== 'Bearer ' + callbackToken) return NextResponse.json({ error: 'Unauthorized callback' }, { status: 401 });
  const parsed = callbackSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid callback payload' }, { status: 400 });
  try {
    const supabase = createServiceSupabaseClient(); const payload = parsed.data;
    const { data: job, error: jobError } = await supabase.from('content_generation_jobs').select('id, project_id').eq('id', payload.jobId).eq('project_id', payload.projectId).single();
    if (jobError || !job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    const now = new Date().toISOString();
    const { error: stepError } = await supabase.from('content_generation_steps').upsert({ job_id: payload.jobId, project_id: payload.projectId, stage: payload.stage, status: payload.status, input_snapshot: payload.input, output_snapshot: payload.output, error_message: payload.error || null, started_at: payload.status === 'running' ? now : undefined, completed_at: ['completed', 'failed', 'skipped'].includes(payload.status) ? now : null }, { onConflict: 'job_id,stage' });
    if (stepError) throw stepError;
    await materialize(supabase, payload);
    const jobStatus = payload.status === 'failed' ? 'failed' : payload.status === 'completed' && payload.stage === 'review' ? 'completed' : payload.status === 'completed' && payload.stage === 'recommendations' ? 'paused' : 'running';
    const { error: updateJobError } = await supabase.from('content_generation_jobs').update({ status: jobStatus, current_stage: payload.stage, last_error: payload.error || null, heartbeat_at: now, completed_at: jobStatus === 'completed' || jobStatus === 'failed' ? now : null }).eq('id', payload.jobId);
    if (updateJobError) throw updateJobError;
    if (payload.status === 'completed' && projectStatus[payload.stage]) { const { error } = await supabase.from('content_projects').update({ status: projectStatus[payload.stage] }).eq('id', payload.projectId); if (error) throw error; }
    return NextResponse.json({ accepted: true, jobStatus });
  } catch (error) { console.error('OpenClaw callback failed:', error); return NextResponse.json({ error: 'Unable to persist OpenClaw callback' }, { status: 500 }); }
}
