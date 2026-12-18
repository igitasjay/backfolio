/**
 * The fork rules, shared in spirit with web/src/lib/rank.ts and types.ts.
 * Keep the two lists the same; the web tests check its copy against the
 * sample data, the server tests check this one against what Gemini returns.
 */

export const AREAS = ["Data", "Consistency", "API", "Reliability", "Scale", "Security", "Ops"] as const;
export type Area = (typeof AREAS)[number];

export const JUDGING_WORDS = [
  "no",
  "missing",
  "lacks",
  "lack",
  "without",
  "should",
  "good",
  "bad",
  "better",
  "worse",
  "risky",
  "unsafe",
  "wrong",
  "best",
] as const;

export function judgingWords(text: string): string[] {
  const words = text.toLowerCase().split(/[^a-z]+/);
  return JUDGING_WORDS.filter((w) => words.includes(w));
}
