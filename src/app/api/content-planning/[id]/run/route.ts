import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const stages = ['validation', 'research', 'recommendations', 'clusters', 'outline', 'draft', 'review', 'revision'] as const;

async function projectId(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await projectId(context);
  if (!id) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { data: project, error: projectError } = await supabase.from('content_projects').select('id, created_by, status').eq('id', id).eq('created_by', userData.user.id).single();
    if (projectError || !project) return NextResponse.json({ error: 'Content project not found' }, { status: 404 });
    const { data: activeJob, error: activeJobError } = await supabase.from('content_generation_jobs').select('*').eq('project_id', id).eq('requested_by', userData.user.id).in('status', ['queued', 'running', 'paused']).maybeSingle();
    if (activeJobError) throw activeJobError;
    if (activeJob) {
      if (activeJob.status === 'paused') {
        const { data: resumed, error: resumeError } = await supabase.from('content_generation_jobs').update({ status: 'queued', last_error: null, heartbeat_at: new Date().toISOString() }).eq('id', activeJob.id).select('*').single();
        if (resumeError) throw resumeError;
        await supabase.from('content_projects').update({ status: 'queued' }).eq('id', id);
        return NextResponse.json({ job: resumed, resumed: true, stages });
      }
      return NextResponse.json({ error: 'This project already has an active OpenClaw job' }, { status: 409 });
    }
    const { data: job, error: jobError } = await supabase.from('content_generation_jobs').insert({ project_id: id, requested_by: userData.user.id, status: 'queued', current_stage: 'validation' }).select('*').single();
    if (jobError || !job) throw jobError;
    const { error: stepsError } = await supabase.from('content_generation_steps').insert(stages.map((stage) => ({ job_id: job.id, project_id: id, stage, status: 'pending' })));
    if (stepsError) throw stepsError;
    const { error: updateError } = await supabase.from('content_projects').update({ status: 'queued' }).eq('id', id);
    if (updateError) throw updateError;
    return NextResponse.json({ job, stages }, { status: 201 });
  } catch (error) {
    console.error('OpenClaw job creation failed:', error);
    return NextResponse.json({ error: 'Unable to queue OpenClaw content job' }, { status: 500 });
  }
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const id = await projectId(context);
  if (!id) return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  try {
    const supabase = await createServerSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { data: job, error: jobError } = await supabase.from('content_generation_jobs').select('*').eq('project_id', id).eq('requested_by', userData.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (jobError) throw jobError;
    if (!job) return NextResponse.json({ job: null, steps: [] });
    const { data: steps, error: stepsError } = await supabase.from('content_generation_steps').select('*').eq('job_id', job.id).order('created_at');
    if (stepsError) throw stepsError;
    return NextResponse.json({ job, steps: steps ?? [] });
  } catch (error) {
    console.error('OpenClaw job status failed:', error);
    return NextResponse.json({ error: 'Unable to load OpenClaw job' }, { status: 500 });
  }
}
