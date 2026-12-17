# Defend (working name)

LeetCode for backend work, without the puzzles. Connect a real backend repo, the
analyser lists the trade-offs it finds as flat forks ("SERIALIZABLE + retry loop ›
SELECT … FOR UPDATE"), and you defend each one in your own words. Answers are
public. One rating comes out of it; how it's worked out is never shown.

Open source. Commits to this product carry no AI co-author lines.

- **What it does** — reads a backend repo, lists its trade-offs, and rates the developer on how they defend them.
- **Who it's for** — a backend engineer with real projects and nothing visual to show for them.
- **What they do today instead** — point at an app and say "I built the backend for that", or write case studies nobody reads.
- **How we'd know it worked** — share of new developers who defend at least 5 forks in their first week.

## Rules the product never breaks

- Forks state what the code does and what it passed on. No "no", "missing",
  "should", "good", "bad". `src/lib/rank.test.ts` enforces this on the data.
- Same areas, same order on every project: data, consistency, API, reliability,
  scale, security, ops.
- Public repos link each fork to its file and line. Private repos show the
  analysis only, never code.
- The rating has no breakdown anywhere.

## Status

First slice: the web pages on sample data (leaderboard, profile, project forks,
README badge). Next: GitHub sign-in, the repo analyser in `server/`, and the
answer box.

## Run it

```bash
cd products/defend/web
pnpm install
pnpm dev        # http://localhost:5430
pnpm test       # rating, ranking and fork-wording rules
pnpm build      # static export to out/
```

## Layout

```
web/                  Next.js 16 static export, dark terminal UI (Geist Mono)
  src/lib/types.ts    Dev, Project, Fork shapes the analyser will produce
  src/lib/sample.ts   made-up developers until the analyser exists
  src/lib/rank.ts     tiers, leaderboard order, judging-word check
  src/app/            /, /u/[handle], /u/[handle]/[project], /badge/[handle].svg
```
