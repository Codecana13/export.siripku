-- Content planning foundation for the admin article workflow.

CREATE TABLE IF NOT EXISTS public.content_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword TEXT NOT NULL,
  product TEXT NOT NULL,
  target_area TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  audience TEXT,
  business_goal TEXT,
  internal_experience TEXT,
  status TEXT NOT NULL DEFAULT 'input_submitted'
    CHECK (status IN ('input_submitted', 'researching', 'recommendations_ready', 'topic_selected', 'outline_pending', 'drafting', 'review', 'published', 'paused')),
  selected_recommendation_id UUID,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.serp_research (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  query TEXT NOT NULL, target_area TEXT NOT NULL, language TEXT NOT NULL, source_url TEXT NOT NULL, source_title TEXT,
  observed_position INTEGER, page_type TEXT, content_gaps JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb, researched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.topic_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 5), topic TEXT NOT NULL, primary_keyword TEXT NOT NULL,
  search_intent TEXT NOT NULL, business_value TEXT, information_gap TEXT, evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'selected', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(project_id, rank)
);

CREATE TABLE IF NOT EXISTS public.cluster_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  recommendation_id UUID NOT NULL REFERENCES public.topic_recommendations(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 10), title TEXT NOT NULL, primary_keyword TEXT, search_intent TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'researching', 'outlined', 'drafting', 'review', 'approved', 'published', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(recommendation_id, rank)
);

CREATE INDEX IF NOT EXISTS idx_content_projects_status ON public.content_projects(status);
CREATE INDEX IF NOT EXISTS idx_content_projects_created_at ON public.content_projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_serp_research_project ON public.serp_research(project_id);
CREATE INDEX IF NOT EXISTS idx_topic_recommendations_project ON public.topic_recommendations(project_id);
CREATE INDEX IF NOT EXISTS idx_cluster_topics_project ON public.cluster_topics(project_id);

ALTER TABLE public.content_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.serp_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cluster_topics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users manage content projects" ON public.content_projects;
DROP POLICY IF EXISTS "Authenticated users manage SERP research" ON public.serp_research;
DROP POLICY IF EXISTS "Authenticated users manage topic recommendations" ON public.topic_recommendations;
DROP POLICY IF EXISTS "Authenticated users manage cluster topics" ON public.cluster_topics;

CREATE POLICY "Authenticated users manage content projects" ON public.content_projects
  FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "Authenticated users manage SERP research" ON public.serp_research
  FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));
CREATE POLICY "Authenticated users manage topic recommendations" ON public.topic_recommendations
  FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));
CREATE POLICY "Authenticated users manage cluster topics" ON public.cluster_topics
  FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_content_projects_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS content_projects_updated_at ON public.content_projects;
CREATE TRIGGER content_projects_updated_at BEFORE UPDATE ON public.content_projects FOR EACH ROW EXECUTE FUNCTION public.set_content_projects_updated_at();
