import fs from 'node:fs';
import { spawn } from 'node:child_process';

function loadEnv(path) {
  if (!fs.existsSync(path)) return {};
  return Object.fromEntries(fs.readFileSync(path, 'utf8').split(/\r?\n/).filter(line => line && !line.startsWith('#') && line.includes('=')).map(line => {
    const index = line.indexOf('=');
    return [line.slice(0, index), line.slice(index + 1).replace(/^"|"$/g, '')];
  }));
}
const env = { ...loadEnv('.env'), ...loadEnv('.env.local'), ...process.env };
const site = env.CONTENT_PLANNING_SITE_URL || 'http://127.0.0.1:3000';
const response = await fetch(site + '/api/openclaw/content-planning/next', {
  headers: { Authorization: 'Bearer ' + env.OPENCLAW_CONTENT_CALLBACK_TOKEN },
});
if (response.status === 204) {
  console.log('No queued OpenClaw content jobs.');
  process.exit(0);
}
const body = await response.json();
if (!response.ok || !body.job?.id) throw new Error('Unable to claim job: ' + JSON.stringify(body));
console.log('Claimed job ' + body.job.id);
const child = spawn(process.execPath, ['seo-agents/run_openclaw_content_job.mjs', body.job.id], { stdio: 'inherit', env: process.env });
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
