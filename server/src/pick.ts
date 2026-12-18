/**
 * Choosing which files to read. Trade-offs live in a few places: what the
 * project depends on, how it's deployed, its schema, and the code that
 * handles requests, data and failures. Tests, frontends, generated code and
 * assets are skipped.
 */

export type TreeEntry = { path: string; type: "blob" | "tree" | "commit"; size?: number };

/** Paths never worth reading. */
const SKIP_DIRS =
  /(^|\/)(node_modules|vendor|dist|build|out|target|\.next|\.git|coverage|__pycache__|\.venv|venv|bin|obj|third_party|fixtures?|testdata|__tests__|tests?|spec|e2e|mocks?|examples?|docs?|public|static|assets|images?|fonts?|locales?|i18n|storybook|\.storybook|frontend|web|client|ui|components|pages|styles)(\/|$)/i;

const SKIP_FILES =
  /(\.(test|spec)\.[a-z]+$|_test\.go$|test_[^/]*\.py$|\.d\.ts$|\.min\.js$|\.map$|\.lock$|-lock\.(json|yaml)$|lock\.json$|\.(png|jpe?g|gif|svg|ico|webp|pdf|zip|gz|woff2?|ttf|mp[34]|mov|css|scss|less|html?|md|mdx|txt|csv|snap)$)/i;

/** Files that state the stack or the deploy shape: read these first. */
const MANIFESTS =
  /(^|\/)(package\.json|go\.mod|Cargo\.toml|pyproject\.toml|requirements[^/]*\.txt|Pipfile|Gemfile|composer\.json|pom\.xml|build\.gradle(\.kts)?|mix\.exs|deno\.json)$/i;
const DEPLOY =
  /(^|\/)(Dockerfile[^/]*|docker-compose[^/]*\.ya?ml|compose\.ya?ml|wrangler\.toml|fly\.toml|render\.yaml|vercel\.json|Procfile|serverless\.ya?ml|app\.yaml|[^/]*\.tf|\.github\/workflows\/[^/]+\.ya?ml|k8s\/[^/]+\.ya?ml|helm\/[^/]+\.ya?ml)$/i;
const SCHEMA = /(\.sql$|schema\.prisma$|(^|\/)migrations?\/|(^|\/)schema\.|\.proto$|\.graphql$|openapi\.(ya?ml|json)$)/i;
const CONFIG = /(^|\/)(\.env\.example|config\.[a-z]+|settings\.py|application\.(ya?ml|properties))$/i;

const SOURCE = /\.(go|rs|py|ts|js|mjs|java|kt|rb|php|ex|exs|cs|scala)$/i;

/** Words in a path that point at the decisions we care about. */
const HOT =
  /(server|api|route|handler|controller|service|repo(sitory)?|store|db|database|model|queue|worker|job|cron|cache|redis|lock|tx|transaction|auth|session|token|middleware|webhook|payment|ledger|retry|idempot|rate|limit|event|outbox|consumer|producer|pubsub|kafka|grpc|graphql|migrat|config|main|app|index|cmd)/i;

export function score(path: string): number {
  if (SKIP_DIRS.test(path) || SKIP_FILES.test(path)) return 0;
  const depth = path.split("/").length - 1;
  const base = path.split("/").pop() ?? path;
  let s = 0;
  if (MANIFESTS.test(path)) s = 100 - depth * 10;
  else if (DEPLOY.test(path)) s = 80;
  else if (SCHEMA.test(path)) s = 70;
  else if (CONFIG.test(path)) s = 60;
  else if (SOURCE.test(path)) {
    s = 20;
    if (HOT.test(path)) s += 30;
    if (HOT.test(base)) s += 10;
    s -= depth * 2;
  }
  return Math.max(s, 0);
}

/**
 * The best `max` files to read, best first. Migrations are capped so a repo
 * with 300 of them still leaves room for the code.
 */
export function pickFiles(tree: readonly TreeEntry[], max: number): string[] {
  const ranked = tree
    .filter((e) => e.type === "blob" && (e.size ?? 0) < 400_000)
    .map((e) => ({ path: e.path, s: score(e.path), size: e.size ?? 0 }))
    .filter((e) => e.s > 0)
    .sort((a, b) => b.s - a.s || a.path.length - b.path.length || a.path.localeCompare(b.path));

  const out: string[] = [];
  let migrations = 0;
  let manifests = 0;
  for (const e of ranked) {
    if (out.length >= max) break;
    if (/(^|\/)migrations?\//i.test(e.path)) {
      if (migrations >= 6) continue;
      migrations++;
    }
    if (MANIFESTS.test(e.path)) {
      if (manifests >= 4) continue;
      manifests++;
    }
    out.push(e.path);
  }
  return out;
}
