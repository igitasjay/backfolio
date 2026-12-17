import { describe, expect, it } from "vitest";
import { judgingWords, leaderboard, stackShare, standing, tierFor, TIERS } from "./rank";
import { SAMPLE_DEVS } from "./sample";
import { AREAS, type Dev } from "./types";

describe("tierFor", () => {
  it("puts each rating in the highest band it reaches", () => {
    expect(tierFor(0).name).toBe("Stub");
    expect(tierFor(1199).name).toBe("Stub");
    expect(tierFor(1200).name).toBe("Handler");
    expect(tierFor(2199).name).toBe("Platform");
    expect(tierFor(3000).name).toBe("Kernel");
  });

  it("keeps bands in rising order", () => {
    for (let i = 1; i < TIERS.length; i++) expect(TIERS[i].min).toBeGreaterThan(TIERS[i - 1].min);
  });
});

describe("leaderboard and standing", () => {
  const dev = (handle: string, rating: number, joined = "2026-01-01"): Dev => ({
    handle,
    name: handle,
    country: "",
    joined,
    hireable: false,
    rating,
    history: [rating],
    projects: [],
  });

  it("sorts by rating, then earlier joiner, then handle", () => {
    const order = leaderboard([dev("b", 1500), dev("a", 1500), dev("c", 1500, "2025-01-01"), dev("d", 1900)]);
    expect(order.map((d) => d.handle)).toEqual(["d", "c", "a", "b"]);
  });

  it("gives rank and top share", () => {
    const devs = [dev("a", 2000), dev("b", 1800), dev("c", 1600), dev("d", 1400)];
    expect(standing(devs, "a")).toEqual({ rank: 1, top: 25 });
    expect(standing(devs, "c")).toEqual({ rank: 3, top: 75 });
    expect(() => standing(devs, "zz")).toThrow();
  });
});

describe("stackShare", () => {
  it("counts each project's stack once and sorts biggest first", () => {
    const share = stackShare(SAMPLE_DEVS[0].projects);
    expect(share[0]).toEqual({ name: "Go", share: 0.5 });
    expect(share.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1);
  });
});

describe("judgingWords", () => {
  it("catches words that judge, as whole words only", () => {
    expect(judgingWords("No idempotency on /charge")).toEqual(["no"]);
    expect(judgingWords("should use a queue")).toEqual(["should"]);
    expect(judgingWords("Postgres, double-entry rows")).toEqual([]);
    expect(judgingWords("node notify")).toEqual([]);
  });
});

// The sample data is the reference for what the analyser must produce.
describe("sample data follows the fork rules", () => {
  const forks = SAMPLE_DEVS.flatMap((d) => d.projects.flatMap((p) => p.forks.map((f) => ({ p, f }))));

  it("states every fork flat, with no judging words", () => {
    for (const { f } of forks) {
      expect(judgingWords(f.chosen), `${f.id} chosen`).toEqual([]);
      expect(judgingWords(f.over), `${f.id} over`).toEqual([]);
      expect(f.chosen.trim()).not.toBe("");
      expect(f.over.trim()).not.toBe("");
      expect(f.chosen).not.toBe(f.over);
    }
  });

  it("uses known areas and unique ids", () => {
    const ids = new Set<string>();
    for (const { f } of forks) {
      expect(AREAS).toContain(f.area);
      expect(ids.has(f.id), f.id).toBe(false);
      ids.add(f.id);
    }
  });

  it("only points at code for public repos, and never at a real host", () => {
    for (const { p, f } of forks) {
      if (p.repo.visibility === "private") expect(f.at, f.id).toBeUndefined();
    }
    for (const d of SAMPLE_DEVS)
      for (const p of d.projects)
        if (p.repo.visibility === "public") expect(new URL(p.repo.url).hostname.endsWith(".example")).toBe(true);
  });

  it("ends each rating history on the current rating", () => {
    for (const d of SAMPLE_DEVS) expect(d.history.at(-1)).toBe(d.rating);
  });
});
