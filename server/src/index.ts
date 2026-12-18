import { analyse, type Analysis } from "./analyse";
import { createApp, type Env } from "./app";
import { readFiles, resolveHead, type Head } from "./github";

// Bump when the prompt or the rules change, so old results stop being served.
const CACHE_VERSION = "1";

/** Results live in Cloudflare's edge cache, keyed by commit: same commit, same forks, no second Gemini call. */
function cacheKey(head: Head) {
  return new Request(`https://cache.backfolio.internal/v${CACHE_VERSION}/${head.owner}/${head.name}/${head.sha}`.toLowerCase());
}

export default createApp((env: Env) => ({
  resolveHead: (ref) => resolveHead(ref, { token: env.GITHUB_TOKEN }),
  readFiles: (head, onFiles) => readFiles(head, { token: env.GITHUB_TOKEN, onFiles }),
  analyse: (repo) => analyse(env, repo),
  async cached(head) {
    const res = await caches.default.match(cacheKey(head));
    return res ? ((await res.json()) as Analysis) : undefined;
  },
  async remember(head, analysis) {
    const res = new Response(JSON.stringify(analysis), {
      headers: { "content-type": "application/json", "cache-control": "public, max-age=2592000" },
    });
    await caches.default.put(cacheKey(head), res);
  },
}));
