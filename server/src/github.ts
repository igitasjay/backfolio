/**
 * Reading a public GitHub repo with as few requests as possible. The Workers
 * free plan allows 50 outbound requests per call, so: one for the repo, one
 * for the branch head, one for the whole file tree, then raw files up to MAX_FILES, leaving room for
 * the Gemini call.
 */

import { fetchWithRetry } from "./gemini";
import { pickFiles, type TreeEntry } from "./pick";

export const MAX_FILES = 40;
/** Bytes kept from any one file; the rest is cut with a marker. */
export const MAX_FILE_BYTES = 24_000;
/** Bytes across all files sent to the model. */
export const MAX_TOTAL_BYTES = 320_000;

export type RepoRef = { owner: string; name: string };

export type RepoFile = { path: string; text: string; lines: number; truncated: boolean };

export type Repo = RepoRef & {
  url: string;
  branch: string;
  sha: string;
  description: string;
  files: RepoFile[];
  /** Every path in the repo, so the model sees the layout beyond the files it reads. */
  paths: string[];
};

export class RepoError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Accepts github.com/owner/repo in any of the usual shapes, with or without .git or a trailing path. */
export function parseRepoUrl(input: string): RepoRef | undefined {
  const s = input.trim().replace(/\.git$/, "");
  const m =
    s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})(?:[/?#].*)?$/) ??
    s.match(/^git@github\.com:([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})$/) ??
    s.match(/^([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})$/);
  if (!m) return undefined;
  const [, owner, name] = m;
  if (!owner || !name || name === "." || name === "..") return undefined;
  return { owner, name };
}

type Fetch = typeof fetchWithRetry;

function headers(token?: string): HeadersInit {
  return {
    accept: "application/vnd.github+json",
    "user-agent": "backfolio-analyser",
    "x-github-api-version": "2022-11-28",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}

async function json<T>(doFetch: Fetch, url: string, token?: string): Promise<T> {
  const res = await doFetch(url, { headers: headers(token) });
  if (res.status === 404) throw new RepoError("That repo doesn't exist or isn't public.", 404);
  if (res.status === 403 || res.status === 429) {
    throw new RepoError("GitHub is rate-limiting us. Try again in a few minutes.", 503);
  }
  if (!res.ok) throw new RepoError(`GitHub answered ${res.status}.`, 502);
  return (await res.json()) as T;
}

export type Head = Omit<Repo, "files" | "paths">;

/** Step one: the repo's default branch pinned to one commit. Two requests. */
export async function resolveHead(ref: RepoRef, opts: { token?: string; fetchImpl?: Fetch } = {}): Promise<Head> {
  const doFetch = opts.fetchImpl ?? fetchWithRetry;
  const api = `https://api.github.com/repos/${ref.owner}/${ref.name}`;
  const meta = await json<{
    private: boolean;
    default_branch: string;
    description: string | null;
    html_url: string;
    full_name: string;
  }>(doFetch, api, opts.token);
  if (meta.private) throw new RepoError("Only public repos for now.", 403);

  // Pin one commit, so the file list, the raw files and the line numbers all agree.
  const head = await json<{ commit: { sha: string } }>(
    doFetch,
    `${api}/branches/${encodeURIComponent(meta.default_branch)}`,
    opts.token,
  );
  const [owner = ref.owner, name = ref.name] = meta.full_name.split("/");
  return {
    owner,
    name,
    url: meta.html_url,
    branch: meta.default_branch,
    sha: head.commit.sha,
    description: meta.description ?? "",
  };
}

/** Step two: the file tree at that commit, then the chosen files' text. */
export async function readFiles(
  head: Head,
  opts: { token?: string; fetchImpl?: Fetch; onFiles?: (count: number) => void } = {},
): Promise<Repo> {
  const doFetch = opts.fetchImpl ?? fetchWithRetry;
  const tree = await json<{ tree: TreeEntry[]; truncated: boolean }>(
    doFetch,
    `https://api.github.com/repos/${head.owner}/${head.name}/git/trees/${head.sha}?recursive=1`,
    opts.token,
  );
  const chosen = pickFiles(tree.tree, MAX_FILES);
  opts.onFiles?.(chosen.length);
  if (chosen.length === 0) throw new RepoError("Couldn't find any backend code in that repo.", 422);

  const texts = await Promise.all(
    chosen.map(async (path) => {
      const url = `https://raw.githubusercontent.com/${head.owner}/${head.name}/${head.sha}/${path.split("/").map(encodeURIComponent).join("/")}`;
      try {
        const res = await doFetch(url, { headers: { "user-agent": "backfolio-analyser" } });
        return res.ok ? await res.text() : undefined;
      } catch {
        return undefined; // One missing file shouldn't sink the whole read.
      }
    }),
  );

  const files: RepoFile[] = [];
  let total = 0;
  for (const [i, path] of chosen.entries()) {
    const raw = texts[i];
    if (raw === undefined || raw.includes("\u0000")) continue; // skip failed and binary files
    const truncated = raw.length > MAX_FILE_BYTES;
    const text = truncated ? raw.slice(0, MAX_FILE_BYTES) : raw;
    if (total + text.length > MAX_TOTAL_BYTES) continue; // a smaller file further down may still fit
    total += text.length;
    files.push({ path, text, lines: text.split("\n").length, truncated });
  }
  if (files.length === 0) throw new RepoError("Couldn't read any files from that repo. Try again.", 502);

  return { ...head, files, paths: tree.tree.filter((e) => e.type === "blob").map((e) => e.path) };
}
