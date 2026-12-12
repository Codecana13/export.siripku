// Second-pass SEO patch builder for /blog/calculate-true-landed-cost-live-shrimp-indonesia
//
//   node seo-agents/second-pass-landed-cost.mjs           -> dry run: validate + write proposed payload
//   node seo-agents/second-pass-landed-cost.mjs --apply   -> PATCH the live row (only after approval)
//
// Dry run never touches production. It reads the live row, applies the edits, asserts the
// guardrails from the siripku-seo-article-workflow skill, writes the payload next to the backup.

import fs from 'node:fs';
import path from 'node:path';

const SLUG = 'calculate-true-landed-cost-live-shrimp-indonesia';
const APPLY = process.argv.includes('--apply');
const ROOT = path.resolve(import.meta.dirname, '..');

for (const f of ['.env', '.env.local']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

const NEW_SEO_TITLE = 'Live Shrimp Import Cost from Indonesia | Siripku';
const NEW_META =
  'Live shrimp import cost from Indonesia, line by line: FOB stock, packing, chargeable-weight air freight, duty, broker fees and transit-loss allowance.';

const EDITS = [
  // 1. fold the three placeholder "in line above" rows into their parent line
  [
    '<tr><td>Packing materials (insulated box, bag film, packs)</td>',
    '<tr><td>Packing materials (insulated box, bag film, packs, oxygen, water preparation)</td>',
  ],
  [
    '<tr><td>Oxygen, water preparation and gut purging</td><td>in line above</td><td>in line above</td><td>in line above</td></tr>\n',
    '',
  ],
  [
    '<tr><td>Air cargo freight (chargeable weight, box count)</td>',
    '<tr><td>Air cargo freight and surcharges (chargeable weight, box count)</td>',
  ],
  [
    '<tr><td>Airline fuel and security surcharges</td><td>in line above</td><td>in line above</td><td>in line above</td></tr>\n',
    '',
  ],
  [
    '<tr><td>Destination duty, tax and customs broker fee</td>',
    '<tr><td>Destination duty, tax, broker fee, terminal handling and inspection</td>',
  ],
  [
    '<tr><td>Destination terminal handling and inspection</td><td>in line above</td><td>in line above</td><td>in line above</td></tr>\n',
    '',
  ],
  // 2. state the risk allowance base so the arithmetic is reproducible
  ['a 6% risk allowance and 94% live arrival', 'a 6% risk allowance on the pre-risk subtotal and 94% live arrival'],
  // 3. one extra contextual link to the size-grade and freight article
  [
    '<strong>Grading and size consistency:</strong> get the size band in centimetres and the grading criteria in writing.',
    '<strong>Grading and size consistency:</strong> get the <a href="/blog/size-standards-1-2-1-5-cm-vs-1-8-cm-shrimp-grade-and-freight">size band in centimetres</a> and the grading criteria in writing.',
  ],
];

function fail(msg) {
  console.error('FAIL: ' + msg);
  process.exit(1);
}

function plain(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFaqs(html) {
  const headingRe = /<h([2-6])[^>]*>([\s\S]*?)<\/h\1>/gi;
  const heads = [...html.matchAll(headingRe)].map((m) => ({
    level: Number(m[1]),
    text: m[2].replace(/<[^>]+>/g, '').trim(),
    index: m.index,
    end: m.index + m[0].length,
  }));
  const faqHead = heads.find((h) => /frequently asked questions|faq/i.test(h.text));
  if (!faqHead) return [];
  const nextH2 = heads.find((h) => h.level === 2 && h.index > faqHead.index);
  const block = html.slice(faqHead.end, nextH2 ? nextH2.index : html.length);
  const pairRe = /<h([3-6])[^>]*>([\s\S]*?)<\/h\1>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  return [...block.matchAll(pairRe)].map((m) => ({
    question: m[2].replace(/<[^>]+>/g, '').trim(),
    answer: plain(m[3]),
  }));
}

const res = await fetch(`${URL_}/rest/v1/articles?slug=eq.${SLUG}&select=*`, { headers: H });
if (!res.ok) fail(`fetch ${res.status}`);
const [row] = await res.json();
if (!row) fail('row not found');

let html = row.content_html;
for (const [from, to] of EDITS) {
  if (!html.includes(from)) fail('edit anchor missing: ' + from.slice(0, 70));
  html = html.replace(from, to);
}

const payload = { seo_title: NEW_SEO_TITLE, meta_description: NEW_META, content_html: html };
const text = plain(html);
const words = text.split(/\s+/).filter(Boolean).length;

// ---- guardrails -------------------------------------------------------------
if (NEW_SEO_TITLE.length > 65) fail(`seo_title ${NEW_SEO_TITLE.length} chars`);
if (NEW_META.length > 160) fail(`meta_description ${NEW_META.length} chars`);
if (!/^live shrimp import cost/i.test(text)) fail('answer-first block changed');
const firstP = html.match(/<p[^>]*>([\s\S]*?)<\/p>/)[1];
const firstWords = plain(firstP).split(/\s+/).filter(Boolean).length;
if (firstWords < 40 || firstWords > 60) fail(`opening paragraph ${firstWords} words`);
if (/<h1[\s>]/i.test(html)) fail('h1 inside content_html');
const banned = ['delve', 'tapestry', 'landscape', 'game-changer', 'testament', 'crucial', 'vital', 'pivotal', 'bustling', 'realm', 'ever-evolving', 'unleash', 'unlock', 'empower', 'holistic', 'synergy', 'cutting-edge'];
const hay = (payload.seo_title + ' ' + payload.meta_description + ' ' + text).toLowerCase();
for (const w of banned) if (hay.includes(w)) fail('banned cliché: ' + w);
if (/[\u2014\u2013]/.test(html + NEW_META + NEW_SEO_TITLE)) fail('em/en dash present');
const imgs = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
if (imgs.length !== 3 || new Set(imgs).size !== 3) fail(`images ${imgs.length}/${new Set(imgs).size}`);
for (const tag of html.matchAll(/<img\b[^>]*>/g)) {
  if (!/\balt="/.test(tag[0]) || !/\bwidth="/.test(tag[0]) || !/\bheight="/.test(tag[0])) fail('img missing alt/width/height');
}
const faqs = extractFaqs(html);
if (faqs.length !== 6) fail(`faq count ${faqs.length}`);
if (!/in line above/.test(row.content_html) && /in line above/.test(html)) fail('placeholder row survived');
const tables = (html.match(/<table/gi) || []).length;
if (tables !== 2) fail(`tables ${tables}`);
const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]);
const internal = links.filter((l) => l.startsWith('/'));

// recompute the illustrative table from its own assumptions (the article claims these totals)
const per = { 100: [100, 6, 45, 38, 110], 500: [500, 30, 45, 38, 110], 1000: [1000, 60, 45, 76, 110] };
const expect = { 100: [316.94, 3.37], 500: [766.38, 1.63], 1000: [1368.46, 1.46] };
for (const [qty, lines] of Object.entries(per)) {
  const sub = lines.reduce((a, b) => a + b, 0);
  const total = +(sub + sub * 0.06).toFixed(2);
  const perLive = +(total / (qty * 0.94)).toFixed(2);
  const [et, ep] = expect[qty];
  if (Math.abs(total - et) > 0.005 || Math.abs(perLive - ep) > 0.005) fail(`table math ${qty}: ${total}/${perLive}`);
}

console.log('words:', words, '| chars:', text.length);
console.log('seo_title:', NEW_SEO_TITLE.length, 'chars');
console.log('meta_description:', NEW_META.length, 'chars');
console.log('h2:', (html.match(/<h2/gi) || []).length, '| h3:', (html.match(/<h3/gi) || []).length);
console.log('internal links:', internal.length, '| unique:', new Set(internal).size);
console.log('faqs parsed:', faqs.length, '| images:', imgs.length);
console.log('removed placeholder rows:', 3, '| table math: verified');
console.log('unresolved (kept as-is): published_at =', row.published_at);

const out = path.join(ROOT, 'seo-agents', 'backups', `${new Date().toISOString().slice(0, 10)}-${SLUG}.SECOND-PASS-PROPOSED.json`);
fs.writeFileSync(out, JSON.stringify({ id: row.id, ...payload }, null, 2));
console.log('proposed payload:', out);

if (!APPLY) {
  console.log('dry run only. re-run with --apply after approval.');
  process.exit(0);
}

const patch = await fetch(`${URL_}/rest/v1/articles?id=eq.${row.id}`, {
  method: 'PATCH',
  headers: { ...H, 'Content-Type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify(payload),
});
if (!patch.ok) fail(`patch ${patch.status} ${await patch.text()}`);
const updated = await patch.json();
if (updated.length !== 1) fail(`patched rows ${updated.length}`);
if (updated[0].content_html !== html) fail('content_html mismatch after patch');
console.log('PATCHED', row.id, '| updated_at', updated[0].updated_at);
