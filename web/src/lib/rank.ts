import type { Dev, Fork, Project } from "./types";

export type Tier = { name: string; min: number; color: string };

/** Rating bands, lowest first. The name takes the tier colour everywhere it appears. */
export const TIERS: readonly Tier[] = [
  { name: "Stub", min: 0, color: "var(--tier-stub)" },
  { name: "Handler", min: 1200, color: "var(--tier-handler)" },
  { name: "Service", min: 1400, color: "var(--tier-service)" },
  { name: "System", min: 1600, color: "var(--tier-system)" },
  { name: "Platform", min: 1900, color: "var(--tier-platform)" },
  { name: "Kernel", min: 2200, color: "var(--tier-kernel)" },
];

export function tierFor(rating: number): Tier {
  let tier = TIERS[0];
  for (const t of TIERS) if (rating >= t.min) tier = t;
  return tier;
}

/** Highest rating first; ties go to the earlier joiner, then the handle, so order never flickers. */
export function leaderboard(devs: readonly Dev[]): Dev[] {
  return [...devs].sort(
    (a, b) => b.rating - a.rating || a.joined.localeCompare(b.joined) || a.handle.localeCompare(b.handle),
  );
}

/** 1-based rank and the share of devs at or above it, e.g. { rank: 3, top: 12.5 }. */
export function standing(devs: readonly Dev[], handle: string): { rank: number; top: number } {
  const order = leaderboard(devs);
  const index = order.findIndex((d) => d.handle === handle);
  if (index < 0) throw new Error(`Unknown dev: ${handle}`);
  const rank = index + 1;
  return { rank, top: Math.round((rank / order.length) * 1000) / 10 };
}

export function allForks(dev: Dev): Fork[] {
  return dev.projects.flatMap((p) => p.forks);
}

export function answered(forks: readonly Fork[]): number {
  return forks.filter((f) => f.answer && f.answer.trim().length > 0).length;
}

/** Share of each language across a dev's projects, biggest first. */
export function stackShare(projects: readonly Project[]): { name: string; share: number }[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const s of p.stack) counts.set(s, (counts.get(s) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  return [...counts.entries()]
    .map(([name, n]) => ({ name, share: n / total }))
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name));
}

/**
 * Words that judge or teach. Forks state what the code does and what it passed
 * on, nothing more, so `chosen` and `over` must never contain these.
 */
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
