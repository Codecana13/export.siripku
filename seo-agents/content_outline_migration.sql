-- Outline artifacts for pillar and cluster articles.

CREATE TABLE IF NOT EXISTS public.article_outlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  recommendation_id UUID REFERENCES public.topic_recommendations(id) ON DELETE CASCADE,
  cluster_id UUID REFERENCES public.cluster_topics(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  outline JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'needs_revision', 'archived')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_article_outlines_project ON public.article_outlines(project_id);
CREATE INDEX IF NOT EXISTS idx_article_outlines_cluster ON public.article_outlines(cluster_id);
CREATE INDEX IF NOT EXISTS idx_article_outlines_status ON public.article_outlines(status);

ALTER TABLE public.article_outlines ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users manage article outlines" ON public.article_outlines;
CREATE POLICY "Authenticated users manage article outlines" ON public.article_outlines
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_article_outlines_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS article_outlines_updated_at ON public.article_outlines;
CREATE TRIGGER article_outlines_updated_at BEFORE UPDATE ON public.article_outlines FOR EACH ROW EXECUTE FUNCTION public.set_article_outlines_updated_at();
