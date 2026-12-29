// Copies my notes from an app backup into the repo as checked explanations.
//   npm run import-notes -- cp-revision-backup-2027-01-10.json
// For each note: data/explanations/<id>.json gets "myWords" and "status": "reviewed".
// Review the diff with `git diff data/explanations` before committing.
import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run import-notes -- <backup.json>');
  process.exit(1);
}
const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
if (backup.version !== 1 || typeof backup.notes !== 'object') {
  console.error('That file is not a CP Revision backup.');
  process.exit(1);
}

const DIR = 'data/explanations';
fs.mkdirSync(DIR, { recursive: true });
let updated = 0;
let created = 0;
for (const [id, text] of Object.entries(backup.notes)) {
  if (!/^(lc|cf)-[a-z0-9-]+$/.test(id) || !String(text).trim()) continue;
  const f = path.join(DIR, `${id}.json`);
  const ex = fs.existsSync(f)
    ? JSON.parse(fs.readFileSync(f, 'utf8'))
    : { keyIdea: '', hints: [], approach: [], time: '', space: '', pitfalls: [] };
  if (!fs.existsSync(f)) created++;
  else updated++;
  fs.writeFileSync(f, JSON.stringify({ ...ex, status: 'reviewed', myWords: String(text).trim() }, null, 2) + '\n');
}
console.log(`${updated} explanations updated, ${created} created. Check them with: git diff ${DIR}`);
