# OpenClaw Content Planning Runner

This workflow runs outside the Next.js request lifecycle. It is the supported runner for long Chrome research and article generation.

## Inputs

- jobId from content_generation_jobs
- projectId
- Project brief from Supabase through the authenticated callback workflow
- Callback endpoint: /api/openclaw/content-planning/callback

## Execution rules

1. Claim one queued job. Never run two active jobs for the same project.
2. Use Chrome browser automation for Google research. Do not use DuckDuckGo HTML or a paid search API.
3. Process stages in this order: validation, research, recommendations, clusters, outline, draft, review, revision.
4. After every stage, persist a callback checkpoint before starting the next stage.
5. If a stage fails, send a failed callback with the error and stop. The job can be resumed from the failed stage.
6. Never fabricate Google positions, search volume, authority, testimonials, or personal experience.
7. Use English by default unless the project language says otherwise.
8. Apply anti-slop rules: concrete wording, varied sentence rhythm, useful specificity, no generic filler, no fake first-person experience.
9. Drafts must be at least 20,000 characters and must include the outline's snippet and E-E-A-T requirements.
10. Review must check factual support, search intent, snippet usefulness, E-E-A-T, originality, readability, internal-link opportunities, and fabricated claims.
11. Publishing is never part of this runner. Stop at awaiting_approval.

## Callback payload

Send an authenticated JSON POST for each stage:

{
  "jobId": "uuid",
  "projectId": "uuid",
  "stage": "research",
  "status": "completed",
  "input": {},
  "output": {},
  "error": "optional"
}

Authorization must be sent as Bearer OPENCLAW_CONTENT_CALLBACK_TOKEN. Do not put that token in prompts, article content, browser pages, or client-side code.

## Stage output contracts

- validation: validated project brief and constraints.
- research: research evidence array and exactly five recommendations.
- recommendations: selected topic or a pause requiring admin selection.
- clusters: exactly ten cluster titles for the selected topic.
- outline: title, SEO title, meta description, snippet answer, E-E-A-T plan, sections, FAQ, internal links.
- draft: title, Markdown content, sections, character count, evidence notes.
- review: score, gate results, findings, and approval decision.
- revision: revised draft and updated quality report.
