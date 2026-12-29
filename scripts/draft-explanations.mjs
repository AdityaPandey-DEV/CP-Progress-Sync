// Writes an AI first draft of the explanation for each problem, based on the statement
// and MY solution code, into data/explanations/<id>.json with status "draft".
// I then read each draft, fix it in my own words and set "status": "reviewed".
//
// Usage (key from https://aistudio.google.com/apikey, never commit it):
//   GEMINI_API_KEY=... node scripts/draft-explanations.mjs            # all missing, up to the daily limit
//   GEMINI_API_KEY=... node scripts/draft-explanations.mjs two-sum    # only ids/slugs containing "two-sum"
//   GEMINI_MODEL=gemini-3.5-flash GEMINI_API_KEY=... node scripts/draft-explanations.mjs
//
// Free tier is roughly 15 requests/min and 500/day on Flash-Lite. The script stops cleanly
// when the daily quota runs out; run it again the next day and it continues where it stopped.
// Existing files are never overwritten, so my edits are safe.
import fs from 'node:fs';
import path from 'node:path';
import { listLeetcodeFolders, listCodeforcesFiles } from './lib/read-repo.mjs';

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const DIR = 'data/explanations';
const filter = process.argv[2];
if (!KEY) {
  console.error('Set GEMINI_API_KEY first. Example: GEMINI_API_KEY=xxx node scripts/draft-explanations.mjs');
  process.exit(1);
}
fs.mkdirSync(DIR, { recursive: true });

const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const schema = {
  type: 'OBJECT',
  properties: {
    keyIdea: { type: 'STRING', description: 'The one insight that makes the solution work, in 1-2 plain sentences.' },
    hints: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Exactly 3 hints, from vague to specific. None may give away the full solution.' },
    approach: { type: 'ARRAY', items: { type: 'STRING' }, description: '3-6 short steps that describe the given solution code, in order.' },
    time: { type: 'STRING', description: 'Time complexity of the given code, e.g. O(n log n), with n defined.' },
    space: { type: 'STRING', description: 'Extra space of the given code.' },
    pitfalls: { type: 'ARRAY', items: { type: 'STRING' }, description: '1-3 specific mistakes or edge cases for THIS problem.' },
  },
  required: ['keyIdea', 'hints', 'approach', 'time', 'space', 'pitfalls'],
};

const prompt = (p) => `You help a student revise coding interview problems they have already solved.
Explain THEIR solution below, not a different one. Be specific to this problem; no generic advice.
Use plain English and short sentences. Put code identifiers in backticks.
If the code has no solution, explain the standard optimal approach and say so in keyIdea.

Problem: ${p.title} (${p.platform}${p.difficulty ? `, ${p.difficulty}` : ''})
Statement: ${strip(p.statement).slice(0, 4000) || '(not saved; infer from the title and code)'}

Solution code (${p.solutions[0]?.lang ?? 'none'}):
${p.solutions[0]?.code.slice(0, 6000) ?? '(no code saved)'}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [...listLeetcodeFolders(), ...listCodeforcesFiles()]
  .filter((p) => !fs.existsSync(path.join(DIR, `${p.id}.json`)))
  .filter((p) => !filter || p.id.includes(filter));
console.log(`${problems.length} problems without a draft. Model: ${MODEL}`);

let done = 0;
for (const p of problems) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt(p) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.3 },
    }),
  });
  if (res.status === 429) {
    const text = await res.text();
    if (/per.?day|PerDay|daily/i.test(text)) {
      console.log(`Daily quota used up after ${done} drafts. Run again tomorrow to continue.`);
      break;
    }
    console.log('Rate limited, waiting 60 s');
    await sleep(60_000);
    problems.push(p);
    continue;
  }
  if (!res.ok) {
    console.warn(`skip ${p.id}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    continue;
  }
  try {
    const data = await res.json();
    const draft = JSON.parse(data.candidates[0].content.parts[0].text);
    const out = { status: 'draft', model: MODEL, generatedAt: new Date().toISOString().slice(0, 10), ...draft };
    fs.writeFileSync(path.join(DIR, `${p.id}.json`), JSON.stringify(out, null, 2) + '\n');
    done++;
    console.log(`${done}/${problems.length} ${p.id}`);
  } catch (e) {
    console.warn(`skip ${p.id}: could not read the response (${e.message})`);
  }
  await sleep(4500); // stay under ~15 requests per minute
}
console.log(`Wrote ${done} drafts to ${DIR}. Review them in the app, then set "status": "reviewed".`);
