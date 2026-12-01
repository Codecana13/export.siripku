import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = process.env.OPENCLAW_CONTENT_CALLBACK_TOKEN;
  if (!token || request.headers.get('authorization') !== 'Bearer ' + token) return NextResponse.json({ error: 'Unauthorized worker' }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid job id' }, { status: 400 });
  try {
    const supabase = createServiceSupabaseClient();
    const [{ data: job, error: jobError }, { data: steps, error: stepsError }] = await Promise.all([
      supabase.from('content_generation_jobs').select('*').eq('id', id).single(),
      supabase.from('content_generation_steps').select('*').eq('job_id', id).order('created_at'),
    ]);
    if (jobError || !job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    if (stepsError) throw stepsError;
    const { data: project, error: projectError } = await supabase.from('content_projects').select('*').eq('id', job.project_id).single();
    if (projectError || !project) throw projectError || new Error('Project not found');
    return NextResponse.json({ job, project, steps: steps ?? [] });
  } catch (error) {
    console.error('OpenClaw job detail failed:', error);
    return NextResponse.json({ error: 'Unable to load OpenClaw job' }, { status: 500 });
  }
}
