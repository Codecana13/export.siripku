-- Durable OpenClaw content-planning jobs and checkpoints.
-- Run after content_planning_migration.sql. This migration does not expose service-role access.

ALTER TABLE public.content_projects DROP CONSTRAINT IF EXISTS content_projects_status_check;
ALTER TABLE public.content_projects ADD CONSTRAINT content_projects_status_check CHECK (status IN (
  'input_submitted', 'queued', 'running', 'researching', 'recommendations_ready',
  'topic_selected', 'clusters_ready', 'outline_pending', 'outline_ready', 'drafting',
  'draft_ready', 'review', 'reviewing', 'revision_required', 'awaiting_approval',
  'published', 'completed', 'paused', 'failed', 'cancelled'
));

CREATE TABLE IF NOT EXISTS public.content_generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'paused', 'completed', 'failed', 'cancelled')),
  current_stage TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error TEXT,
  heartbeat_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.content_generation_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.content_generation_jobs(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('validation', 'research', 'recommendations', 'clusters', 'outline', 'draft', 'review', 'revision')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  input_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, stage)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_content_job
  ON public.content_generation_jobs(project_id)
  WHERE status IN ('queued', 'running', 'paused');
CREATE INDEX IF NOT EXISTS idx_content_generation_jobs_status
  ON public.content_generation_jobs(status, created_at);
CREATE INDEX IF NOT EXISTS idx_content_generation_steps_job
  ON public.content_generation_steps(job_id, created_at);

ALTER TABLE public.content_generation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_generation_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users manage content generation jobs" ON public.content_generation_jobs;
DROP POLICY IF EXISTS "Authenticated users manage content generation steps" ON public.content_generation_steps;
CREATE POLICY "Authenticated users manage content generation jobs" ON public.content_generation_jobs
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));
CREATE POLICY "Authenticated users manage content generation steps" ON public.content_generation_steps
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_content_generation_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS content_generation_jobs_updated_at ON public.content_generation_jobs;
CREATE TRIGGER content_generation_jobs_updated_at BEFORE UPDATE ON public.content_generation_jobs FOR EACH ROW EXECUTE FUNCTION public.set_content_generation_updated_at();
DROP TRIGGER IF EXISTS content_generation_steps_updated_at ON public.content_generation_steps;
CREATE TRIGGER content_generation_steps_updated_at BEFORE UPDATE ON public.content_generation_steps FOR EACH ROW EXECUTE FUNCTION public.set_content_generation_updated_at();
