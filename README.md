# CP Revision

My solved LeetCode and Codeforces problems, and an app to revise them with spaced repetition.

**App:** https://adityapandey-cp.vercel.app · installs on a phone and works offline

## What is in this repo

| Folder | What it holds |
|---|---|
| `leetcode/easy`, `medium`, `hard` | One folder per problem: LeetCode's statement (`README.md`) and my solution. Synced by LeetHub. |
| `codeforces/` | My Codeforces contest and practice solutions |
| `notes/` | My topic notes (arrays, DP, graphs and so on) |
| `data/leetcode-meta.json` | Official problem number and topic tags, from LeetCode's API |
| `data/explanations/` | One file per problem: an AI draft I check, or my own explanation |
| `src/` | The revision app (Next.js, static) |
| `scripts/` | Data build, tag fetch, AI drafts, notes import, dashboard and README stats |

## How the app works

1. **Today** shows the problems due for review plus a few new ones (10 a day by default).
2. For each problem I read the statement and try to recall the approach. Topic tags stay hidden, since a tag like "Sliding Window" gives the answer away. I can open up to three hints.
3. **Show answer** reveals the key idea, the steps, the complexity and my own code.
4. I rate how well I remembered it. *Forgot* brings it back at the end of the session and tomorrow. *Hard*, *Good* and *Easy* push it out to days, then weeks, then months (a simplified SM-2, the algorithm behind Anki; see `src/lib/srs.js`).

Progress and notes are saved in the browser on each device. There is no server and no login. **Settings → Download backup / Import backup** moves progress between my phone and laptop; on import, the newer review of each problem wins.

## Explanations: AI draft first, then my words

Explanations are written ahead of time, not live, and always labelled:

- **AI draft, not checked yet**: written by Gemini from the statement and *my* code, by `scripts/draft-explanations.mjs`.
- **Checked by me**: I read the draft, corrected it and wrote the idea in my own words.

```bash
# 1. Draft explanations for problems that have none (free Gemini key from aistudio.google.com/apikey)
GEMINI_API_KEY=... npm run drafts            # stops at the daily free limit; run again the next day
GEMINI_API_KEY=... npm run drafts -- two-sum  # just one problem

# 2. While revising, write "My note" in the app, then download a backup from Settings.

# 3. Put those notes into the repo as checked explanations
npm run import-notes -- ~/Downloads/cp-revision-backup-2027-01-10.json
git diff data/explanations   # read before committing
```

Existing explanation files are never overwritten by the draft script.

## Develop

```bash
npm install
npm run dev     # builds data/ into public/data, then starts Next.js on :3000
npm test        # scheduler tests
npm run build   # static site in out/, plus the offline service worker
npm run tags    # after adding problems: fetch their LeetCode numbers and tags
```

Vercel builds on every push to `main`. No environment variables are needed.

## Data checks done at build time

- Statements are cleaned of scripts, event handlers and `javascript:` links before they are shown.
- The build prints how many problems have code, tags and explanations, for example:
  `data: 636 problems (622 LeetCode, 14 Codeforces), 580 with code, 616 tagged, 0 explained`.

The previous Gemini-generated version of the app is kept at the git tag `old-app-2026-12`.
