import { describe, expect, it } from "vitest";
import { checkForks, renderFiles, type Analysis } from "../src/analyse";
import { createApp, type Deps, type Env } from "../src/app";
import { parseRepoUrl, RepoError, type Head, type Repo } from "../src/github";
import { pickFiles, score } from "../src/pick";
import { judgingWords } from "../src/rules";

describe("parseRepoUrl", () => {
  it("accepts the usual shapes", () => {
    for (const s of [
      "https://github.com/acme/ledger",
      "github.com/acme/ledger",
      "https://github.com/acme/ledger.git",
      "https://github.com/acme/ledger/tree/main/src",
      "git@github.com:acme/ledger.git",
      "acme/ledger",
      "  https://www.github.com/acme/ledger?tab=readme  ",
    ]) {
      expect(parseRepoUrl(s), s).toEqual({ owner: "acme", name: "ledger" });
    }
  });

  it("refuses anything else", () => {
    for (const s of ["https://gitlab.com/acme/ledger", "acme", "https://github.com/acme", "github.com/acme/..", "a/b/c d"]) {
      expect(parseRepoUrl(s), s).toBeUndefined();
    }
  });
});

describe("pickFiles", () => {
  const blob = (path: string, size = 1000) => ({ path, type: "blob" as const, size });

  it("reads manifests, deploy, schema and hot source; skips tests, frontends and assets", () => {
    const picked = pickFiles(
      [
        blob("go.mod"),
        blob("Dockerfile"),
        blob("db/schema.sql"),
        blob("internal/ledger/transfer.go"),
        blob("internal/ledger/transfer_test.go"),
        blob("web/src/App.tsx"),
        blob("README.md"),
        blob("logo.png"),
        blob("node_modules/x/index.js"),
        blob("pnpm-lock.yaml"),
      ],
      10,
    );
    expect(picked).toEqual(["go.mod", "Dockerfile", "db/schema.sql", "internal/ledger/transfer.go"]);
  });

  it("caps migrations so code still fits", () => {
    const tree = [
      ...Array.from({ length: 30 }, (_, i) => blob(`migrations/${String(i).padStart(3, "0")}.sql`)),
      blob("src/server.ts"),
    ];
    const picked = pickFiles(tree, 10);
    expect(picked.filter((p) => p.startsWith("migrations/")).length).toBe(6);
    expect(picked).toContain("src/server.ts");
  });

  it("skips huge files", () => {
    expect(pickFiles([blob("src/api.ts", 900_000)], 5)).toEqual([]);
  });

  it("scores hot backend paths above plain source", () => {
    expect(score("src/queue/worker.ts")).toBeGreaterThan(score("src/utils/strings.ts"));
  });
});

const repo: Pick<Repo, "files"> = {
  files: [
    { path: "src/pay.ts", text: "a\nb\nc\nd\ne", lines: 5, truncated: false },
    { path: "db/schema.sql", text: "x\ny", lines: 2, truncated: false },
  ],
};

const fork = (o: Partial<{ area: string; topic: string; chosen: string; over: string; file: string; line: number }>) => ({
  area: "Data",
  topic: "Store",
  chosen: "Postgres",
  over: "MongoDB",
  file: "db/schema.sql",
  line: 1,
  ...o,
});

describe("checkForks", () => {
  it("keeps valid forks, in area order, with fresh ids", () => {
    const { forks, dropped } = checkForks(
      [fork({ area: "Ops", topic: "Migrations", chosen: "run on boot", over: "release step", file: "src/pay.ts", line: 2 }), fork({})],
      repo,
    );
    expect(dropped).toBe(0);
    expect(forks.map((f) => [f.id, f.area])).toEqual([
      ["f1", "Data"],
      ["f2", "Ops"],
    ]);
  });

  it("drops judging words, unknown files, bad lines, same-on-both-sides and unknown areas", () => {
    const { forks, dropped } = checkForks(
      [
        fork({ chosen: "no idempotency key" }),
        fork({ topic: "Charge", over: "should use a queue" }),
        fork({ topic: "A", file: "src/nope.ts" }),
        fork({ topic: "B", line: 3 }),
        fork({ topic: "C", line: 0 }),
        fork({ topic: "D", chosen: "Redis", over: "redis" }),
        fork({ topic: "E", area: "Vibes" }),
      ],
      repo,
    );
    expect(forks).toEqual([]);
    expect(dropped).toBe(7);
  });

  it("dedupes a topic and caps each area at three", () => {
    const raw = [fork({}), fork({}), ...["W", "X", "Y", "Z"].map((t) => fork({ topic: t }))];
    const { forks } = checkForks(raw, repo);
    expect(forks.length).toBe(3);
  });

  it("normalises area case and leading ./ on paths", () => {
    const { forks } = checkForks([fork({ area: "data", file: "./db/schema.sql" })], repo);
    expect(forks[0]).toMatchObject({ area: "Data", at: { file: "db/schema.sql", line: 1 } });
  });
});

describe("renderFiles", () => {
  it("numbers every line so the model can cite it", () => {
    const text = renderFiles({
      owner: "acme",
      name: "ledger",
      url: "",
      branch: "main",
      sha: "abc",
      description: "",
      paths: ["src/pay.ts"],
      files: [{ path: "src/pay.ts", text: "one\ntwo", lines: 2, truncated: false }],
    });
    expect(text).toContain("=== src/pay.ts ===\n1| one\n2| two");
  });
});

describe("POST /v1/analyse", () => {
  const head: Head = { owner: "acme", name: "ledger", url: "https://github.com/acme/ledger", branch: "main", sha: "abcdef1234", description: "" };
  const analysis: Analysis = {
    repo: { owner: "acme", name: "ledger", url: head.url, branch: "main", sha: head.sha },
    shape: "HTTP API · Postgres",
    stack: ["Go", "Postgres"],
    forks: [{ id: "f1", area: "Data", topic: "Store", chosen: "Postgres", over: "MongoDB", at: { file: "db/schema.sql", line: 1 } }],
    analysedAt: "2026-12-18T00:00:00.000Z",
    model: "test",
    dropped: 0,
  };
  const env: Env = { MODEL: "test", GEMINI_API_KEY: "k", ALLOWED_ORIGINS: "http://localhost:5430" };

  function deps(over: Partial<Deps> = {}): Deps & { calls: string[] } {
    const calls: string[] = [];
    return {
      calls,
      resolveHead: async () => (calls.push("head"), head),
      readFiles: async (_h, onFiles) => (calls.push("files"), onFiles(1), { ...head, files: [], paths: [] }),
      analyse: async () => (calls.push("analyse"), analysis),
      cached: async () => (calls.push("cached"), undefined),
      remember: async () => void calls.push("remember"),
      ...over,
    };
  }

  async function post(d: Deps, repoInput: unknown = "github.com/acme/ledger", useEnv: Env = env) {
    const app = createApp(() => d);
    const res = await app.request(
      "/v1/analyse",
      { method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:5430" }, body: JSON.stringify({ repo: repoInput }) },
      useEnv,
    );
    return { res, text: await res.text() };
  }

  it("streams steps, then the analysis, and caches it", async () => {
    const d = deps();
    const { res, text } = await post(d);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5430");
    expect(text).toContain("event: step");
    expect(text).toContain("event: done");
    expect(text).toContain('"cached":false');
    expect(d.calls).toEqual(["head", "cached", "files", "analyse", "remember"]);
  });

  it("says up front when the server has no AI key, without touching GitHub", async () => {
    const d = deps();
    const { res, text } = await post(d, "github.com/acme/ledger", { ...env, GEMINI_API_KEY: "  " });
    expect(res.status).toBe(503);
    expect(text).toContain("no AI key");
    expect(d.calls).toEqual([]);
  });

  it("serves a cached commit without reading files or calling the model", async () => {
    const d = deps({ cached: async () => analysis });
    const { text } = await post(d);
    expect(text).toContain('"cached":true');
    expect(d.calls).toEqual(["head"]);
  });

  it("refuses a link that isn't a GitHub repo", async () => {
    const { res } = await post(deps(), "https://gitlab.com/a/b");
    expect(res.status).toBe(400);
  });

  it("turns failures into a plain message", async () => {
    const d = deps({ resolveHead: async () => Promise.reject(new RepoError("That repo doesn't exist or isn't public.", 404)) });
    const { text } = await post(d);
    expect(text).toContain("event: fail");
    expect(text).toContain("doesn't exist or isn't public");
  });

  it("fails cleanly when nothing survives the rules", async () => {
    const d = deps({ analyse: async () => ({ ...analysis, forks: [] }) });
    const { text } = await post(d);
    expect(text).toContain("event: fail");
    expect(d.calls).not.toContain("remember");
  });
});

describe("judgingWords", () => {
  it("matches the web copy's behaviour", () => {
    expect(judgingWords("No idempotency")).toEqual(["no"]);
    expect(judgingWords("node notify")).toEqual([]);
  });
});

describe("explain", () => {
  it("names a key problem as setup, without a retry", async () => {
    const { explain } = await import("../src/app");
    const { GeminiError } = await import("../src/gemini");
    expect(explain(new GeminiError("Gemini 400: API key not valid", 400, false))).toEqual({
      message: "The analyser isn't set up on this server yet.",
      retry: false,
    });
    expect(explain(new GeminiError("Gemini 429", 429, true)).retry).toBe(true);
  });
});
