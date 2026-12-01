'use client';

import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, FileText, Loader2, Plus, Search } from 'lucide-react';

type Project = {
  id: string;
  keyword: string;
  product: string;
  target_area: string;
  language: string;
  status: string;
  created_at: string;
};
type Recommendation = {
  rank: number;
  topic: string;
  primaryKeyword: string;
  searchIntent: string;
};
type Cluster = { id: string; rank: number; title: string; primary_keyword: string | null; search_intent: string | null };
type Outline = { id: string; title: string; cluster_id: string | null; status: string };
type Draft = { id: string; title: string; outline_id: string; status: string; character_count: number };

const initialForm = {
  keyword: '', product: '', targetArea: '', language: 'en', audience: '', businessGoal: '', internalExperience: '',
};

export default function AIArticlePlanningPage() {
  const [form, setForm] = useState(initialForm);
  const [projects, setProjects] = useState<Project[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, Recommendation[]>>({});
  const [clusters, setClusters] = useState<Record<string, Cluster[]>>({});
  const [outlines, setOutlines] = useState<Record<string, Outline[]>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [researchingId, setResearchingId] = useState<string | null>(null);
  const [selectingKey, setSelectingKey] = useState<string | null>(null);
  const [clusterGeneratingId, setClusterGeneratingId] = useState<string | null>(null);
  const [outlineGeneratingKey, setOutlineGeneratingKey] = useState<string | null>(null);
  const [draftGeneratingId, setDraftGeneratingId] = useState<string | null>(null);
  const [reviewingDraftId, setReviewingDraftId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadProjects() {
    try {
      const response = await fetch('/api/content-planning');
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load projects');
      const loadedProjects = body.projects ?? [];
      setProjects(loadedProjects);
      const details = await Promise.all(loadedProjects.map(async (project: Project) => {
        const detailResponse = await fetch('/api/content-planning/' + project.id);
        if (!detailResponse.ok) return null;
        return detailResponse.json();
      }));
      const savedRecommendations: Record<string, Recommendation[]> = {};
      const savedClusters: Record<string, Cluster[]> = {};
      const savedOutlines: Record<string, Outline[]> = {};
      const savedDrafts: Record<string, Draft[]> = {};
      details.forEach((detail) => {
        if (!detail) return;
        savedRecommendations[detail.project.id] = detail.recommendations ?? [];
        savedClusters[detail.project.id] = detail.clusters ?? [];
        savedOutlines[detail.project.id] = detail.outlines ?? [];
        savedDrafts[detail.project.id] = detail.drafts ?? [];
      });
      setRecommendations(savedRecommendations);
      setClusters(savedClusters);
      setOutlines(savedOutlines);
      setDrafts(savedDrafts);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load projects');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadProjects(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const active = projects.some((project) => ['queued', 'running', 'researching', 'drafting', 'reviewing'].includes(project.status));
    if (!active) return;
    const timer = window.setInterval(() => { void loadProjects(); }, 5000);
    return () => window.clearInterval(timer);
  }, [projects]);

  async function requestResearch(projectId: string) {
    setResearchingId(projectId);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId + '/run', { method: 'POST' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to queue OpenClaw workflow');
      setProjects((current) => current.map((project) => project.id === projectId ? { ...project, status: 'queued' } : project));
      setMessage('OpenClaw workflow queued. It will save each stage as a checkpoint.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to research project');
    } finally {
      setResearchingId(null);
    }
  }

  async function selectTopic(projectId: string, rank: number) {
    const key = projectId + ':' + rank;
    setSelectingKey(key); setError(null); setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rank }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to select topic');
      const resumeResponse = await fetch('/api/content-planning/' + projectId + '/run', { method: 'POST' });
      const resumeBody = await resumeResponse.json();
      if (!resumeResponse.ok) throw new Error(resumeBody.error || 'Topic selected but workflow could not resume');
      setProjects((current) => current.map((project) => project.id === projectId ? { ...project, status: 'queued' } : project));
      setMessage('Main topic selected. OpenClaw workflow resumed for cluster generation.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to select topic');
    } finally { setSelectingKey(null); }
  }

  async function generateClusters(projectId: string) {
    setClusterGeneratingId(projectId); setError(null); setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId + '/clusters', { method: 'POST' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to generate clusters');
      setClusters((current) => ({ ...current, [projectId]: body.clusters ?? [] }));
      setProjects((current) => current.map((project) => project.id === projectId ? { ...project, status: 'outline_pending' } : project));
      setMessage('Ten cluster titles saved. The next stage is outline generation.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to generate clusters');
    } finally { setClusterGeneratingId(null); }
  }

  async function generateOutline(projectId: string, clusterId?: string) {
    const key = projectId + ':' + (clusterId || 'pillar');
    setOutlineGeneratingKey(key); setError(null); setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId + '/outline', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(clusterId ? { clusterId } : {}) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to generate outline');
      setOutlines((current) => ({ ...current, [projectId]: [...(current[projectId] ?? []), { id: body.outline.id, title: body.outline.title, cluster_id: body.outline.cluster_id, status: body.outline.status }] }));
      setMessage('Article outline saved. Review it before drafting.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to generate outline');
    } finally { setOutlineGeneratingKey(null); }
  }

  async function generateDraft(projectId: string, outlineId: string) {
    setDraftGeneratingId(outlineId); setError(null); setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId + '/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ outlineId }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to generate draft');
      setDrafts((current) => ({ ...current, [projectId]: [...(current[projectId] ?? []), { id: body.draft.id, title: body.draft.title, outline_id: body.draft.outline_id, status: body.draft.status, character_count: body.draft.character_count }] }));
      setMessage('Draft saved for quality review. It is not published.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to generate draft');
    } finally { setDraftGeneratingId(null); }
  }

  async function reviewDraft(projectId: string, draftId: string) {
    setReviewingDraftId(draftId); setError(null); setMessage(null);
    try {
      const response = await fetch('/api/content-planning/' + projectId + '/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draftId }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to review draft');
      setDrafts((current) => ({ ...current, [projectId]: (current[projectId] ?? []).map((draft) => draft.id === draftId ? { ...draft, status: body.draft.status } : draft) }));
      setMessage(body.gatesPassed ? 'Quality review passed. Draft is approved for the next publishing review.' : 'Quality review found issues. Draft needs revision.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to review draft');
    } finally { setReviewingDraftId(null); }
  }

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch('/api/content-planning', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to create project');
      setProjects((current) => [body.project, ...current]);
      setForm(initialForm);
      setMessage('Project saved. Internet research will be the next stage.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create project');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 admin-fade-in pb-20">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">Content planning</p>
        <h1 className="mt-2 text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>Start an article project</h1>
        <p className="mt-2 max-w-3xl text-sm" style={{ color: 'var(--admin-text-muted)' }}>
          Give the agent the keyword, product, target market, and language. This stage only saves the brief. It does not invent search results or draft an article.
        </p>
      </header>

      {message && <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300" role="status">{message}</div>}
      {error && <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300" role="alert">{error}</div>}

      <form onSubmit={submitProject} className="admin-card grid gap-5 p-6 lg:grid-cols-2">
        <Field label="Primary keyword" required><input required minLength={2} maxLength={200} className="admin-input" value={form.keyword} onChange={(event) => setForm({ ...form, keyword: event.target.value })} placeholder="ornamental fish exporter Indonesia" /></Field>
        <Field label="Product or species" required><input required minLength={2} maxLength={200} className="admin-input" value={form.product} onChange={(event) => setForm({ ...form, product: event.target.value })} placeholder="Discus fish" /></Field>
        <Field label="Target country or area" required><input required minLength={2} maxLength={120} className="admin-input" value={form.targetArea} onChange={(event) => setForm({ ...form, targetArea: event.target.value })} placeholder="United States" /></Field>
        <Field label="Article language" required><select required className="admin-input" value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}><option value="en">English</option><option value="id">Indonesian</option><option value="de">German</option><option value="fr">French</option><option value="zh">Chinese</option><option value="ja">Japanese</option><option value="ar">Arabic</option></select></Field>
        <Field label="Target reader"><input maxLength={500} className="admin-input" value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} placeholder="Importers and aquarium wholesalers" /></Field>
        <Field label="Business goal"><input maxLength={500} className="admin-input" value={form.businessGoal} onChange={(event) => setForm({ ...form, businessGoal: event.target.value })} placeholder="Generate wholesale inquiries" /></Field>
        <div className="lg:col-span-2"><Field label="Verified internal experience or evidence"><textarea maxLength={5000} rows={5} className="admin-input resize-y" value={form.internalExperience} onChange={(event) => setForm({ ...form, internalExperience: event.target.value })} placeholder="Add real shipment details, farm experience, buyer questions, or source notes. Leave empty if none are available." /></Field></div>
        <div className="flex items-center justify-between gap-4 lg:col-span-2"><p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>English is selected by default for export-market content.</p><button type="submit" disabled={saving} className="admin-btn admin-btn-primary disabled:cursor-not-allowed disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Save project brief</button></div>
      </form>

      <section className="admin-card overflow-hidden" aria-labelledby="projects-heading">
        <div className="flex items-center gap-3 border-b p-5" style={{ borderColor: 'var(--admin-border)' }}><FileText className="h-5 w-5 text-cyan-400" /><div><h2 id="projects-heading" className="font-semibold" style={{ color: 'var(--admin-text)' }}>Saved projects</h2><p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>Research and recommendations will attach to these records.</p></div></div>
        {loading ? <div className="flex h-32 items-center justify-center gap-2 text-sm" style={{ color: 'var(--admin-text-muted)' }}><Loader2 className="h-4 w-4 animate-spin" />Loading projects</div> : projects.length === 0 ? <div className="flex h-32 items-center justify-center gap-2 text-sm" style={{ color: 'var(--admin-text-muted)' }}><Search className="h-4 w-4" />No project briefs yet</div> : <div className="divide-y" style={{ borderColor: 'var(--admin-border)' }}>{projects.map((project) => <ProjectRow key={project.id} project={project} recommendations={recommendations[project.id] ?? []} clusters={clusters[project.id] ?? []} outlines={outlines[project.id] ?? []} drafts={drafts[project.id] ?? []} researching={researchingId === project.id} selectingKey={selectingKey} clusterGenerating={clusterGeneratingId === project.id} outlineGeneratingKey={outlineGeneratingKey} draftGeneratingId={draftGeneratingId} reviewingDraftId={reviewingDraftId} onResearch={() => void requestResearch(project.id)} onSelect={(rank) => void selectTopic(project.id, rank)} onGenerateClusters={() => void generateClusters(project.id)} onGenerateOutline={(clusterId) => void generateOutline(project.id, clusterId)} onGenerateDraft={(outlineId) => void generateDraft(project.id, outlineId)} onReviewDraft={(draftId) => void reviewDraft(project.id, draftId)} />)}</div>}
      </section>
    </div>
  );
}

function ProjectRow({ project, recommendations, clusters, outlines, drafts, researching, selectingKey, clusterGenerating, outlineGeneratingKey, draftGeneratingId, reviewingDraftId, onResearch, onSelect, onGenerateClusters, onGenerateOutline, onGenerateDraft, onReviewDraft }: { project: Project; recommendations: Recommendation[]; clusters: Cluster[]; outlines: Outline[]; drafts: Draft[]; researching: boolean; selectingKey: string | null; clusterGenerating: boolean; outlineGeneratingKey: string | null; draftGeneratingId: string | null; reviewingDraftId: string | null; onResearch: () => void; onSelect: (rank: number) => void; onGenerateClusters: () => void; onGenerateOutline: (clusterId?: string) => void; onGenerateDraft: (outlineId: string) => void; onReviewDraft: (draftId: string) => void }) {
  return <div className="p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate font-medium" style={{ color: 'var(--admin-text)' }}>{project.keyword}</p><p className="mt-1 text-xs" style={{ color: 'var(--admin-text-muted)' }}>{project.product} · {project.target_area} · {project.language.toUpperCase()}</p></div><div className="flex items-center gap-2"><span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1 text-xs text-cyan-300"><CheckCircle2 className="h-3.5 w-3.5" />{project.status.replaceAll('_', ' ')}</span>{project.status === 'input_submitted' && <button type="button" onClick={onResearch} disabled={researching} className="admin-btn admin-btn-secondary px-3 py-1.5 text-xs disabled:opacity-60">{researching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}Run with OpenClaw</button>}</div></div>{project.status === 'topic_selected' && <button type="button" onClick={onGenerateClusters} disabled={clusterGenerating} className="admin-btn admin-btn-primary mt-4 px-3 py-1.5 text-xs disabled:opacity-60">{clusterGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Generate 10 cluster titles</button>}{clusters.length > 0 && <div className="mt-4 grid gap-2 lg:grid-cols-2">{clusters.map((cluster) => { const hasOutline = outlines.some((outline) => outline.cluster_id === cluster.id); const key = project.id + ':' + cluster.id; return <div key={cluster.id} className="rounded-lg border border-emerald-500/10 bg-emerald-500/5 p-3"><p className="text-xs text-emerald-300">Cluster #{cluster.rank} · {cluster.search_intent || 'intent pending'}</p><p className="mt-1 text-sm font-medium" style={{ color: 'var(--admin-text)' }}>{cluster.title}</p><p className="mt-1 text-xs" style={{ color: 'var(--admin-text-muted)' }}>{cluster.primary_keyword || 'keyword pending'}</p>{!hasOutline && <button type="button" onClick={() => onGenerateOutline(cluster.id)} disabled={outlineGeneratingKey === key} className="admin-btn admin-btn-secondary mt-3 px-3 py-1.5 text-xs disabled:opacity-60">{outlineGeneratingKey === key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Create outline</button>}</div>; })}</div>}
      {project.status === 'topic_selected' && !outlines.some((outline) => outline.cluster_id === null) && <button type="button" onClick={() => onGenerateOutline()} disabled={outlineGeneratingKey === project.id + ':pillar'} className="admin-btn admin-btn-secondary mt-4 px-3 py-1.5 text-xs disabled:opacity-60">{outlineGeneratingKey === project.id + ':pillar' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Create pillar outline</button>}
      {outlines.length > 0 && <div className="mt-4 space-y-2"><p className="text-xs text-emerald-300">Saved outlines: {outlines.length}</p>{outlines.map((outline) => { const hasDraft = drafts.some((draft) => draft.outline_id === outline.id); return <div key={outline.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3"><p className="truncate text-xs" style={{ color: 'var(--admin-text-secondary)' }}>{outline.title}</p>{!hasDraft && <button type="button" onClick={() => onGenerateDraft(outline.id)} disabled={draftGeneratingId === outline.id} className="admin-btn admin-btn-secondary px-3 py-1.5 text-xs disabled:opacity-60">{draftGeneratingId === outline.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Draft article</button>}</div>; })}</div>}
      {drafts.length > 0 && <div className="mt-3 space-y-2"><p className="text-xs text-amber-300">Drafts: {drafts.length}</p>{drafts.map((draft) => <div key={draft.id} className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/10 p-3"><p className="text-xs" style={{ color: 'var(--admin-text-secondary)' }}>{draft.status} · {draft.character_count.toLocaleString()} characters</p>{draft.status === 'quality_review' && <button type="button" onClick={() => onReviewDraft(draft.id)} disabled={reviewingDraftId === draft.id} className="admin-btn admin-btn-secondary px-3 py-1.5 text-xs disabled:opacity-60">{reviewingDraftId === draft.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Run quality review</button>}</div>)}</div>}{recommendations.length > 0 && <div className="mt-4 grid gap-2 lg:grid-cols-2">{recommendations.map((recommendation) => <div key={recommendation.rank} className="rounded-lg border border-cyan-500/10 bg-cyan-500/5 p-3"><p className="text-xs text-cyan-300">#{recommendation.rank} · {recommendation.searchIntent}</p><p className="mt-1 text-sm font-medium" style={{ color: 'var(--admin-text)' }}>{recommendation.topic}</p><p className="mt-1 text-xs" style={{ color: 'var(--admin-text-muted)' }}>{recommendation.primaryKeyword}</p><button type="button" onClick={() => onSelect(recommendation.rank)} disabled={selectingKey === project.id + ':' + recommendation.rank} className="admin-btn admin-btn-secondary mt-3 px-3 py-1.5 text-xs disabled:opacity-60">{selectingKey === project.id + ':' + recommendation.rank ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Select main topic</button></div>)}</div>}</div>;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) { return <label className="block space-y-2"><span className="text-sm font-medium" style={{ color: 'var(--admin-text-secondary)' }}>{label}{required ? ' *' : ''}</span>{children}</label>; }
