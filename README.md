# Backfolio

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

- **Web** (`web/`): a landing page, then leaderboard, profile, project forks and
  README badge on sample data, plus `/analyse`, which reads any public repo live.
  The landing takes after a big dev-platform marketing site; the app pages take
  after a code host (header with context, boxed lists, review comments on lines).
- **Analyser** (`server/`): a Cloudflare Worker. Given a public GitHub repo it
  pins the default branch to one commit, picks up to 40 files that hold
  decisions (manifests, deploy, schema, request/data/queue/auth code; never
  tests, frontends or assets), numbers every line, and asks Gemini for forks
  as strict JSON. Each fork is then checked: known area, no judging words,
  a file and line that really exist, at most 3 per area. Anything that fails
  is dropped, never rewritten. Results are cached per commit in the edge
  cache, so a second read of the same commit costs nothing.
- Next: GitHub sign-in, saving analyses to a profile, and the answer box.

## Run it

The analyser needs Node 22.19+ (Wrangler's floor); `server/.nvmrc` pins 22.24.

```bash
# analyser, http://localhost:8800
cd server
cp .dev.vars.example .dev.vars   # then paste a Gemini key from aistudio.google.com
pnpm install
pnpm dev
pnpm test

# web, http://localhost:5430 (NEXT_PUBLIC_API_URL points it at another analyser)
cd web
pnpm install
pnpm dev
pnpm test
pnpm build      # static export to out/
```

Wrangler reads `.dev.vars` only when it starts, so restart `pnpm dev` after
changing the key.

## Hosting

Free tiers on Cloudflare only, deployed by GitHub Actions
(`.github/workflows/deploy.yml`) on every push to `main`,
after the tests pass:

- **Analyser:** Worker `backfolio-api` on workers.dev.
- **Site:** the static export on Cloudflare Pages at `backfolio.pages.dev`, built
  against the Worker's address. The first deploy creates the Pages project.

Repo secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit + Cloudflare Pages:
Edit), `CLOUDFLARE_ACCOUNT_ID`, and optionally `GEMINI_API_KEY` and
`ANALYSER_GITHUB_TOKEN`. Without the Cloudflare two, tests run and the deploy skips.


## Layout

```
web/                     Next.js 16 static export; light + dark (follows the system)
  src/lib/types.ts       Dev, Project, Fork shapes
  src/lib/sample.ts      made-up developers until profiles are real
  src/lib/rank.ts        tiers, leaderboard order, judging-word check
  src/lib/analyse.ts     calls the analyser, reads its event stream
  src/components/forks.tsx  forks as review comments, shared by sample and live pages
  src/app/               / (landing), /leaderboard, /analyse, /u/[handle],
                         /u/[handle]/[project], /badge/[handle].svg
server/                  Cloudflare Worker (Hono + zod), free plan
  src/github.ts          repo → pinned commit → file tree → raw files
  src/pick.ts            which files are worth reading
  src/analyse.ts         prompt, JSON schema, fork checks
  src/rules.ts           areas and judging words (same list as web/src/lib/rank.ts)
  src/gemini.ts          Gemini over plain fetch (JSON-schema output)
```

## License

[AGPL-3.0](LICENSE). You can use, change and host Backfolio, but if you run a
changed copy for others, you must share your changes under the same license.
