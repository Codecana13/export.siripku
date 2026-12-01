import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export async function GET(request: Request) {
  const token = process.env.OPENCLAW_CONTENT_CALLBACK_TOKEN;
  if (!token || request.headers.get('authorization') !== 'Bearer ' + token) return NextResponse.json({ error: 'Unauthorized worker' }, { status: 401 });
  try {
    const supabase = createServiceSupabaseClient();
    const { data: queued, error: findError } = await supabase.from('content_generation_jobs').select('*').eq('status', 'queued').order('created_at').limit(1).maybeSingle();
    if (findError) throw findError;
    if (!queued) return NextResponse.json({ job: null });
    const now = new Date().toISOString();
    const { data: job, error: claimError } = await supabase.from('content_generation_jobs').update({ status: 'running', current_stage: queued.current_stage || 'validation', attempt_count: (queued.attempt_count || 0) + 1, started_at: queued.started_at || now, heartbeat_at: now }).eq('id', queued.id).eq('status', 'queued').select('*').single();
    if (claimError || !job) return NextResponse.json({ job: null, retry: true });
    const [{ data: project, error: projectError }, { data: steps, error: stepsError }] = await Promise.all([
      supabase.from('content_projects').select('*').eq('id', job.project_id).single(),
      supabase.from('content_generation_steps').select('*').eq('job_id', job.id).order('created_at'),
    ]);
    if (projectError || stepsError) throw projectError || stepsError;
    return NextResponse.json({ job, project, steps: steps ?? [] });
  } catch (error) {
    console.error('OpenClaw job claim failed:', error);
    return NextResponse.json({ error: 'Unable to claim OpenClaw job' }, { status: 500 });
  }
}
