// Builds the app's data from the repo itself. Runs before every build.
//   leetcode/, codeforces/          -> problems, statements, my solutions
//   data/leetcode-meta.json         -> official number and topic tags (scripts/fetch-tags.mjs)
//   data/explanations/<id>.json     -> AI drafts and my reviewed explanations (scripts/draft-explanations.mjs)
// Output (not committed): public/data/index.json and public/data/p/<id>.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { listLeetcodeFolders, listCodeforcesFiles } from './lib/read-repo.mjs';

const OUT = 'public/data';
const meta = fs.existsSync('data/leetcode-meta.json') ? JSON.parse(fs.readFileSync('data/leetcode-meta.json', 'utf8')) : {};
const readExplanation = (id) => {
  const f = path.join('data/explanations', `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
};

// Statements come from LeetCode via LeetHub. Strip anything that could run code before we render it as HTML.
const sanitize = (html) =>
  html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|iframe|object|embed)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');

const problems = [...listLeetcodeFolders(), ...listCodeforcesFiles()].map((p) => {
  const m = meta[p.slug] ?? {};
  return { ...p, number: m.number ?? null, tags: m.tags ?? [], statement: sanitize(p.statement), explanation: readExplanation(p.id) };
});

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'p'), { recursive: true });

const index = problems.map((p) => ({
  id: p.id,
  title: p.title,
  number: p.number,
  platform: p.platform,
  difficulty: p.difficulty,
  contest: p.contest ?? null,
  tags: p.tags,
  hasCode: p.solutions.length > 0,
  explanation: p.explanation?.status ?? null,
}));

for (const p of problems) {
  const { folder, slug, ...rest } = p;
  fs.writeFileSync(path.join(OUT, 'p', `${p.id}.json`), JSON.stringify({ ...rest, source: folder }));
}

const body = JSON.stringify(index);
const version = crypto.createHash('sha1').update(body).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ version, builtAt: new Date().toISOString(), problems: index }));

const count = (f) => problems.filter(f).length;
console.log(
  `data: ${problems.length} problems (${count((p) => p.platform === 'LeetCode')} LeetCode, ${count((p) => p.platform === 'Codeforces')} Codeforces), ` +
    `${count((p) => p.solutions.length)} with code, ${count((p) => p.tags.length)} tagged, ` +
    `${count((p) => p.explanation)} explained (${count((p) => p.explanation?.status === 'reviewed')} reviewed)`,
);
