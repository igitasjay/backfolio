/**
 * Turning a repo's files into forks: one Gemini call with a strict JSON
 * schema, then a check of every fork against the rules (known area, flat
 * wording, a file and line that really exist). Anything that fails is dropped,
 * never rewritten, so what reaches the page is what the model saw in the code.
 */

import { z } from "zod";
import { generateJson, type GeminiEnv } from "./gemini";
import type { Repo } from "./github";
import { AREAS, judgingWords, type Area } from "./rules";

export type Fork = {
  id: string;
  area: Area;
  topic: string;
  chosen: string;
  over: string;
  at?: { file: string; line: number };
};

export type Analysis = {
  repo: { owner: string; name: string; url: string; branch: string; sha: string };
  shape: string;
  stack: string[];
  forks: Fork[];
  analysedAt: string;
  model: string;
  /** Forks the model returned that broke a rule, for our own tuning. Never shown as judgement. */
  dropped: number;
};

const MAX_FORKS = 14;
const MAX_PER_AREA = 3;

export const SYSTEM = `You read backend codebases and list the trade-offs their authors made.

A trade-off ("fork") is a decision visible in the code where a reasonable senior engineer could have picked a different, common option. For each one, state:
- area: one of ${AREAS.join(", ")}
- topic: the decision point, 1–4 words (e.g. "Writes", "POST /charge", "Session store", "Job retries")
- chosen: what this code does, 2–6 words, concrete (e.g. "SERIALIZABLE + retry loop", "Redis cache-aside, 30s TTL", "run on boot")
- over: the most common alternative it passed on, 2–6 words (e.g. "SELECT … FOR UPDATE", "read replica", "separate release step")
- file and line: where the decision is visible, from the files given. Line numbers are the ones printed at the start of each line.

Rules, all strict:
- State facts flat. Never judge, warn, advise or explain. Never use the words: ${"no, missing, lacks, without, should, good, bad, better, worse, risky, unsafe, wrong, best"}.
- Describe what IS there. Absence is still a choice: write it as the thing done instead (write "at-least-once" or "client retries", never "no idempotency").
- Only decisions with evidence in the given files. Never guess about code you were not shown.
- Skip trivia (formatting, naming, library versions) and anything every project does the same way.
- Between 4 and ${MAX_FORKS} forks, at most ${MAX_PER_AREA} per area, the ones a senior reviewer would most want explained first.

Also give:
- shape: the system's outline in one line of 2–6 parts joined by " · " (e.g. "HTTP API · Postgres · Redis · worker")
- stack: up to 5 main languages, databases and brokers by their usual names (e.g. "Go", "Postgres", "Redis")`;

const SCHEMA = {
  type: "object",
  properties: {
    shape: { type: "string" },
    stack: { type: "array", items: { type: "string" } },
    forks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          area: { type: "string", enum: [...AREAS] },
          topic: { type: "string" },
          chosen: { type: "string" },
          over: { type: "string" },
          file: { type: "string" },
          line: { type: "integer" },
        },
        required: ["area", "topic", "chosen", "over", "file", "line"],
        propertyOrdering: ["area", "topic", "chosen", "over", "file", "line"],
      },
    },
  },
  required: ["shape", "stack", "forks"],
  propertyOrdering: ["shape", "stack", "forks"],
};

const Answer = z.object({
  shape: z.string(),
  stack: z.array(z.string()),
  forks: z.array(
    z.object({
      area: z.string(),
      topic: z.string(),
      chosen: z.string(),
      over: z.string(),
      file: z.string(),
      line: z.number(),
    }),
  ),
});

/** The files as one prompt, each line numbered so the model can cite it. */
export function renderFiles(repo: Repo): string {
  const layout = repo.paths.slice(0, 400).join("\n");
  const files = repo.files
    .map((f) => {
      const numbered = f.text
        .split("\n")
        .map((l, i) => `${i + 1}| ${l}`)
        .join("\n");
      return `=== ${f.path}${f.truncated ? " (cut short)" : ""} ===\n${numbered}`;
    })
    .join("\n\n");
  return `Repo: ${repo.owner}/${repo.name}\n${repo.description ? `Description: ${repo.description}\n` : ""}\nAll paths (first 400):\n${layout}\n\nFiles:\n\n${files}`;
}

const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

/** Keeps forks that follow every rule, in area order, with stable ids. */
export function checkForks(raw: z.infer<typeof Answer>["forks"], repo: Pick<Repo, "files">): { forks: Fork[]; dropped: number } {
  const lines = new Map(repo.files.map((f) => [f.path, f.lines]));
  const perArea = new Map<string, number>();
  const seen = new Set<string>();
  const kept: Fork[] = [];

  for (const f of raw) {
    const area = AREAS.find((a) => a.toLowerCase() === f.area.trim().toLowerCase());
    const topic = clean(f.topic, 40);
    const chosen = clean(f.chosen, 60);
    const over = clean(f.over, 60);
    const file = f.file.trim().replace(/^\.?\//, "");
    const total = lines.get(file);
    const key = `${area}|${topic.toLowerCase()}`;
    const ok =
      area &&
      topic &&
      chosen &&
      over &&
      chosen.toLowerCase() !== over.toLowerCase() &&
      judgingWords(`${topic} ${chosen} ${over}`).length === 0 &&
      total !== undefined &&
      Number.isInteger(f.line) &&
      f.line >= 1 &&
      f.line <= total &&
      !seen.has(key) &&
      (perArea.get(area) ?? 0) < MAX_PER_AREA;
    if (!ok) continue;
    seen.add(key);
    perArea.set(area, (perArea.get(area) ?? 0) + 1);
    kept.push({ id: "", area, topic, chosen, over, at: { file, line: f.line } });
  }

  const ordered = kept
    .slice(0, MAX_FORKS)
    .sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area))
    .map((f, i) => ({ ...f, id: `f${i + 1}` }));
  return { forks: ordered, dropped: raw.length - ordered.length };
}

export async function analyse(env: GeminiEnv & { MODEL: string }, repo: Repo, fetchImpl?: Parameters<typeof generateJson>[1]["fetchImpl"]): Promise<Analysis> {
  const raw = await generateJson(env, {
    model: env.MODEL,
    system: SYSTEM,
    turns: [{ role: "user", parts: [{ text: renderFiles(repo) }] }],
    schema: SCHEMA,
    maxOutputTokens: 16_384,
    fetchImpl,
  });
  const answer = Answer.parse(raw);
  const { forks, dropped } = checkForks(answer.forks, repo);
  const stack = [...new Set(answer.stack.map((s) => clean(s, 24)).filter(Boolean))].slice(0, 5);
  const shape = judgingWords(answer.shape).length ? stack.join(" · ") : clean(answer.shape, 80);
  return {
    repo: { owner: repo.owner, name: repo.name, url: repo.url, branch: repo.branch, sha: repo.sha },
    shape,
    stack,
    forks,
    analysedAt: new Date().toISOString(),
    model: env.MODEL,
    dropped,
  };
}
