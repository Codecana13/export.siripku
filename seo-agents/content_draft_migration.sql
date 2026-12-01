-- Reviewable article drafts. These are not public articles.

CREATE TABLE IF NOT EXISTS public.article_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.content_projects(id) ON DELETE CASCADE,
  outline_id UUID NOT NULL REFERENCES public.article_outlines(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  character_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'quality_review', 'needs_revision', 'approved', 'published', 'archived')),
  quality_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.article_draft_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES public.article_drafts(id) ON DELETE CASCADE,
  section_index INTEGER NOT NULL CHECK (section_index >= 0),
  heading TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  character_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'reviewed', 'needs_revision', 'approved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(draft_id, section_index)
);

CREATE INDEX IF NOT EXISTS idx_article_drafts_project ON public.article_drafts(project_id);
CREATE INDEX IF NOT EXISTS idx_article_drafts_outline ON public.article_drafts(outline_id);
CREATE INDEX IF NOT EXISTS idx_article_drafts_status ON public.article_drafts(status);
CREATE INDEX IF NOT EXISTS idx_article_draft_sections_draft ON public.article_draft_sections(draft_id);

ALTER TABLE public.article_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_draft_sections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users manage article drafts" ON public.article_drafts;
DROP POLICY IF EXISTS "Authenticated users manage draft sections" ON public.article_draft_sections;
CREATE POLICY "Authenticated users manage article drafts" ON public.article_drafts
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.content_projects p WHERE p.id = project_id AND p.created_by = auth.uid()));
CREATE POLICY "Authenticated users manage draft sections" ON public.article_draft_sections
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.article_drafts d JOIN public.content_projects p ON p.id = d.project_id WHERE d.id = draft_id AND p.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.article_drafts d JOIN public.content_projects p ON p.id = d.project_id WHERE d.id = draft_id AND p.created_by = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_article_drafts_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS article_drafts_updated_at ON public.article_drafts;
CREATE TRIGGER article_drafts_updated_at BEFORE UPDATE ON public.article_drafts FOR EACH ROW EXECUTE FUNCTION public.set_article_drafts_updated_at();

CREATE OR REPLACE FUNCTION public.set_article_draft_sections_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS article_draft_sections_updated_at ON public.article_draft_sections;
CREATE TRIGGER article_draft_sections_updated_at BEFORE UPDATE ON public.article_draft_sections FOR EACH ROW EXECUTE FUNCTION public.set_article_draft_sections_updated_at();
