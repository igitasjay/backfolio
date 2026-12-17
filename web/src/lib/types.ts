// The shapes behind every page. Sample data in ./sample.ts follows these until
// the repo analyser (../server, next slice) produces them for real.

/** The part of the system a fork belongs to. Order here is the order on every page. */
export const AREAS = ["Data", "Consistency", "API", "Reliability", "Scale", "Security", "Ops"] as const;
export type Area = (typeof AREAS)[number];

/**
 * One trade-off found in the code: what the project does (`chosen`) and the
 * option it passed on (`over`). Stated flat, never judged or explained.
 */
export type Fork = {
  id: string;
  area: Area;
  /** Short label for the decision point, e.g. "Writes" or "POST /charge". */
  topic: string;
  chosen: string;
  over: string;
  /** Where the analyser saw it. Shown as a link only when the repo is public. */
  at?: { file: string; line: number };
  /** The developer's own reason, public. Missing until they answer. */
  answer?: string;
};

export type Project = {
  slug: string;
  name: string;
  /** One-line shape of the system, e.g. "HTTP API · Postgres · Redis · worker". */
  shape: string;
  stack: string[];
  /** Public repos link to their code; private ones show the analysis only. */
  repo: { visibility: "public"; url: string; branch: string } | { visibility: "private" };
  analysedAt: string;
  forks: Fork[];
};

export type Dev = {
  handle: string;
  name: string;
  country: string;
  joined: string;
  hireable: boolean;
  /** Current rating. How it's worked out is never shown. */
  rating: number;
  /** Rating after each analysed project or answer round, oldest first. */
  history: number[];
  projects: Project[];
};
