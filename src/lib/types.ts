export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type ProblemSummary = {
  id: string;
  title: string;
  number: number | null;
  platform: 'LeetCode' | 'Codeforces';
  difficulty: Difficulty | null;
  contest: string | null;
  tags: string[];
  hasCode: boolean;
  explanation: 'draft' | 'reviewed' | null;
};

export type Explanation = {
  status: 'draft' | 'reviewed';
  model?: string;
  generatedAt?: string;
  keyIdea: string;
  hints: string[];
  approach: string[];
  time: string;
  space: string;
  pitfalls: string[];
  /** My own explanation, written in the app and imported with scripts/import-notes.mjs. */
  myWords?: string;
};

export type Problem = Omit<ProblemSummary, 'hasCode' | 'explanation'> & {
  url: string | null;
  statement: string;
  solutions: { file: string; lang: string; code: string }[];
  explanation: Explanation | null;
  source: string;
};

export type Card = {
  reps: number;
  interval: number;
  ease: number;
  lapses: number;
  due: string | null;
  last: string | null;
};

export type Rating = 'again' | 'hard' | 'good' | 'easy';
