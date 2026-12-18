import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import type { Analysis } from "./analyse";
import { GeminiError } from "./gemini";
import { parseRepoUrl, RepoError, type Head, type Repo, type RepoRef } from "./github";

/** Everything the routes need from the outside world, so tests can swap it. */
export type Deps = {
  resolveHead(ref: RepoRef): Promise<Head>;
  readFiles(head: Head, onFiles: (count: number) => void): Promise<Repo>;
  analyse(repo: Repo): Promise<Analysis>;
  cached(head: Head): Promise<Analysis | undefined>;
  remember(head: Head, analysis: Analysis): Promise<void>;
};

export type Env = {
  ALLOWED_ORIGINS?: string;
  MODEL: string;
  GEMINI_API_KEY: string;
  GITHUB_TOKEN?: string;
};

const AnalyseRequest = z.object({ repo: z.string().min(3).max(300) });

/** A message safe to show the person, whatever went wrong. */
export function explain(err: unknown): { message: string; retry: boolean } {
  if (err instanceof RepoError) return { message: err.message, retry: err.status >= 500 };
  if (err instanceof GeminiError) {
    if (err.status === 429) return { message: "The analyser is busy right now. Try again in a minute.", retry: true };
    // A missing or rejected key is our setup, not the person's repo; retrying won't help.
    if (err.status === 400 || err.status === 401 || err.status === 403) {
      return { message: "The analyser isn't set up on this server yet.", retry: false };
    }
    return { message: "The analyser couldn't finish reading this repo. Try again.", retry: err.retryable };
  }
  return { message: "Something broke on our side. Try again.", retry: true };
}

export function createApp(depsFor: (env: Env) => Deps) {
  const app = new Hono<{ Bindings: Env }>();

  app.use("/v1/*", (c, next) =>
    cors({
      origin: (c.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      allowMethods: ["POST", "OPTIONS"],
      allowHeaders: ["content-type"],
      maxAge: 600,
    })(c, next),
  );

  app.get("/health", (c) => c.json({ ok: true }));

  /**
   * Analyse a public repo. Answers with server-sent events so the page can
   * show each step: `step` events, then one `done` (the analysis) or `fail`.
   */
  app.post("/v1/analyse", async (c) => {
    const body = AnalyseRequest.safeParse(await c.req.json().catch(() => null));
    const ref = body.success ? parseRepoUrl(body.data.repo) : undefined;
    if (!ref) return c.json({ error: "Paste a GitHub repo link, like github.com/owner/repo." }, 400);
    // Say so up front instead of reading the whole repo and failing at the end.
    if (!c.env.GEMINI_API_KEY?.trim()) {
      return c.json({ error: "This server has no AI key yet, so it can't read repos." }, 503);
    }
    const deps = depsFor(c.env);

    return streamSSE(c, async (stream) => {
      const send = (event: string, data: unknown) => stream.writeSSE({ event, data: JSON.stringify(data) });
      try {
        await send("step", { step: "repo" });
        const head = await deps.resolveHead(ref);

        const hit = await deps.cached(head);
        if (hit) {
          await send("done", { ...hit, cached: true });
          return;
        }

        await send("step", { step: "tree", sha: head.sha.slice(0, 7) });
        const repo = await deps.readFiles(head, (count) => void send("step", { step: "files", count }));
        await send("step", { step: "reading", files: repo.files.length });

        const analysis = await deps.analyse(repo);
        if (analysis.forks.length === 0) throw new RepoError("Couldn't find any trade-offs to show in that repo.", 422);
        await deps.remember(head, analysis);
        await send("done", { ...analysis, cached: false });
      } catch (err) {
        console.error("analyse failed", ref, err);
        await send("fail", explain(err));
      }
    });
  });

  return app;
}
