// Reads solved problems straight from the leetcode/ and codeforces/ folders.
// These folders are the source of truth; nothing here is hand-written data.
import fs from 'node:fs';
import path from 'node:path';

const LANG = { cpp: 'C++', c: 'C', py: 'Python', js: 'JavaScript', ts: 'TypeScript', java: 'Java', sql: 'SQL', go: 'Go' };
const isCode = (f) => LANG[path.extname(f).slice(1)] !== undefined;

const readSolutions = (dir) =>
  fs
    .readdirSync(dir)
    .filter((f) => isCode(f))
    .sort()
    .map((f) => ({ file: f, lang: LANG[path.extname(f).slice(1)], code: fs.readFileSync(path.join(dir, f), 'utf8').trimEnd() }));

export function listLeetcodeFolders(root = 'leetcode') {
  const out = [];
  for (const level of ['easy', 'medium', 'hard']) {
    const base = path.join(root, level);
    if (!fs.existsSync(base)) continue;
    for (const folder of fs.readdirSync(base).sort()) {
      const dir = path.join(base, folder);
      if (!fs.statSync(dir).isDirectory()) continue;
      const readmePath = path.join(dir, 'README.md');
      const readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
      const link = readme.match(/<h2><a href="https:\/\/leetcode\.com\/problems\/([^"/]+)\/?">(.*?)<\/a><\/h2>/);
      const slug = link?.[1] ?? folder.replace(/^\d+-/, '');
      const title = link?.[2] ?? slug.replace(/-/g, ' ');
      // Everything after the first <hr> is LeetCode's problem statement.
      const statement = readme.includes('<hr>') ? readme.slice(readme.indexOf('<hr>') + 4).trim() : '';
      out.push({
        id: `lc-${slug}`,
        slug,
        title,
        platform: 'LeetCode',
        difficulty: level[0].toUpperCase() + level.slice(1),
        url: `https://leetcode.com/problems/${slug}/`,
        statement,
        solutions: readSolutions(dir),
        folder: dir,
      });
    }
  }
  return out;
}

export function listCodeforcesFiles(root = 'codeforces') {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (isCode(entry.name)) {
        const name = entry.name.replace(/\.[^.]+$/, '');
        const contest = path.basename(path.dirname(full));
        const slug = `${contest}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        out.push({
          id: `cf-${slug}`,
          slug,
          title: name,
          platform: 'Codeforces',
          difficulty: null,
          contest: contest === 'practice' || contest === 'contests' ? null : contest,
          url: null,
          statement: '',
          solutions: readSolutions(path.dirname(full)).filter((s) => s.file === entry.name),
          folder: path.dirname(full),
        });
      }
    }
  };
  if (fs.existsSync(root)) walk(root);
  return out;
}
