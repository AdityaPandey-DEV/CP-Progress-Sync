// Fetches the official LeetCode number and topic tags for every solved problem
// and saves them to data/leetcode-meta.json. Run it after adding new problems:
//   node scripts/fetch-tags.mjs
// Problems already in the file are skipped, so re-runs are quick.
import fs from 'node:fs';
import path from 'node:path';
import { listLeetcodeFolders } from './lib/read-repo.mjs';

const OUT = 'data/leetcode-meta.json';
fs.mkdirSync('data', { recursive: true });
const meta = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const query = 'query q($s:String!){question(titleSlug:$s){questionFrontendId difficulty topicTags{name}}}';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const todo = listLeetcodeFolders().filter((p) => p.slug && !meta[p.slug]);
console.log(`${todo.length} problems need tags`);

for (const [i, p] of todo.entries()) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch('https://leetcode.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
        body: JSON.stringify({ query, variables: { s: p.slug } }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const q = (await res.json()).data?.question;
      meta[p.slug] = q
        ? { number: Number(q.questionFrontendId), difficulty: q.difficulty, tags: q.topicTags.map((t) => t.name) }
        : { number: null, difficulty: null, tags: [] };
      break;
    } catch (e) {
      if (attempt === 3) console.warn(`skip ${p.slug}: ${e.message}`);
      else await sleep(2000 * attempt);
    }
  }
  if (i % 25 === 0) {
    fs.writeFileSync(OUT, JSON.stringify(meta, null, 1));
    console.log(`${i + 1}/${todo.length}`);
  }
  await sleep(350);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const sorted = Object.fromEntries(Object.entries(meta).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 1) + '\n');
console.log(`saved ${Object.keys(sorted).length} problems to ${OUT}`);
