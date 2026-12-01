import fs from 'node:fs';

const jobId = process.argv[2];
if (!jobId) throw new Error('Usage: node seo-agents/run_openclaw_content_job.mjs JOB_ID');

function loadEnv(path) {
  if (!fs.existsSync(path)) return {};
  return Object.fromEntries(fs.readFileSync(path, 'utf8').split(/\r?\n/).filter((line) => line && !line.startsWith('#') && line.includes('=')).map((line) => {
    const index = line.indexOf('=');
    return [line.slice(0, index), line.slice(index + 1).replace(/^"|"$/g, '')];
  }));
}
const env = { ...loadEnv('.env'), ...loadEnv('.env.local'), ...process.env };
const site = env.CONTENT_PLANNING_SITE_URL || 'http://127.0.0.1:3000';
const callbackHeaders = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENCLAW_CONTENT_CALLBACK_TOKEN };

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, options);
  const body = await response.text();
  let parsed; try { parsed = body ? JSON.parse(body) : {}; } catch { parsed = { raw: body.slice(0, 500) }; }
  if (!response.ok) throw new Error(url + ' returned ' + response.status + ': ' + JSON.stringify(parsed).slice(0, 500));
  return parsed;
}
async function checkpoint(stage, status, input, output = {}, error) {
  return jsonRequest(site + '/api/openclaw/content-planning/callback', { method: 'POST', headers: callbackHeaders, body: JSON.stringify({ jobId, projectId: input.projectId, stage, status, input, output, ...(error ? { error } : {}) }) });
}
async function ask(prompt) {
  const response = await jsonRequest((env.OPENCLAW_GATEWAY_URL || 'http://127.0.0.1:18789').replace(/\/$/, '') + '/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENCLAW_GATEWAY_TOKEN, ...(env.OPENCLAW_BACKEND_MODEL ? { 'x-openclaw-model': env.OPENCLAW_BACKEND_MODEL } : {}) },
    body: JSON.stringify({ model: env.OPENCLAW_AGENT_MODEL || 'openclaw/default', messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_completion_tokens: 30000 }), signal: AbortSignal.timeout(180000),
  });
  const answer = response.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error('OpenClaw returned an empty response');
  const start = answer.indexOf('{'); const end = answer.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('OpenClaw did not return a JSON object');
  return JSON.parse(answer.slice(start, end + 1));
}

const detail = await jsonRequest(site + '/api/openclaw/content-planning/job/' + jobId, { headers: { Authorization: 'Bearer ' + env.OPENCLAW_CONTENT_CALLBACK_TOKEN } });
const { project } = detail;
const input = { projectId: project.id, project };
try {
  await checkpoint('validation', 'running', input);
  await checkpoint('validation', 'completed', input, { valid: true, language: project.language || 'en' });
  await checkpoint('research', 'running', input);
  const research = await ask('Return JSON only. You are the SiripkuExport content research agent. Use Chrome browser automation to search Google for the project keyword and inspect relevant result pages. Do not use DuckDuckGo HTML or paid APIs. Do not fabricate rankings, volume, authority, testimonials, or personal experience. Observed positions are not guaranteed rankings. Apply anti-slop rules. Project: ' + JSON.stringify(project) + '. Return exactly this shape: {"research":[{"query":"","sourceUrl":"https://","sourceTitle":"","observedPosition":1,"pageType":"","contentGaps":[],"sourceSnapshot":{"headings":[],"notes":[]}}],"recommendations":[{"rank":1,"topic":"","primaryKeyword":"","searchIntent":"","businessValue":"","informationGap":"","evidence":[{"sourceUrl":"https://","sourceTitle":"","reason":""}]}]}. Recommendations must contain exactly five items and research must contain only observed evidence.');
  await checkpoint('research', 'completed', input, research);
  await checkpoint('recommendations', 'completed', input, { recommendations: research.recommendations || [] });
  console.log(JSON.stringify({ jobId, status: 'paused', stage: 'recommendations' }));
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  await checkpoint('research', 'failed', input, {}, message).catch(() => {});
  console.error(message); process.exitCode = 1;
}
