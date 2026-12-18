import type { Fork } from "./types";

/** What the analyser Worker sends back. Mirrors server/src/analyse.ts `Analysis`. */
export type Analysis = {
  repo: { owner: string; name: string; url: string; branch: string; sha: string };
  shape: string;
  stack: string[];
  forks: Fork[];
  analysedAt: string;
  model: string;
  dropped: number;
  cached: boolean;
};

export type Step =
  | { step: "repo" }
  | { step: "tree"; sha: string }
  | { step: "files"; count: number }
  | { step: "reading"; files: number };

export type Event =
  | { type: "step"; data: Step }
  | { type: "done"; data: Analysis }
  | { type: "fail"; data: { message: string; retry: boolean } };

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8800").replace(/\/$/, "");

/**
 * Splits a server-sent-events buffer into whole events and what's left over.
 * Unknown events are skipped, so the server can add new ones safely.
 */
export function parseEvents(buffer: string): { events: Event[]; rest: string } {
  const blocks = buffer.replace(/\r\n/g, "\n").split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: Event[] = [];
  for (const block of blocks) {
    let type = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) type = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    }
    if ((type === "step" || type === "done" || type === "fail") && data.length) {
      try {
        events.push({ type, data: JSON.parse(data.join("\n")) } as Event);
      } catch {
        // A garbled event is dropped rather than breaking the whole read.
      }
    }
  }
  return { events, rest };
}

export class AnalyseError extends Error {
  constructor(message: string, readonly retry: boolean) {
    super(message);
  }
}

/**
 * Starts an analysis and calls `onEvent` for each step as it arrives.
 * A dropped connection before the server answers is retried once.
 */
export async function runAnalysis(repo: string, onEvent: (e: Event) => void, signal?: AbortSignal): Promise<void> {
  let res: Response | undefined;
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    try {
      res = await fetch(`${API_URL}/v1/analyse`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ repo }),
        signal,
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      if (attempt === 1) throw new AnalyseError("Couldn't reach the analyser. Check your connection and try again.", true);
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  if (!res) throw new AnalyseError("Couldn't reach the analyser.", true);
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    // 503 means the server itself isn't set up; trying again won't change that.
    throw new AnalyseError(body?.error ?? `The analyser answered ${res.status}.`, res.status >= 500 && res.status !== 503);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let finished = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const parsed = parseEvents(buffer);
    buffer = parsed.rest;
    for (const e of parsed.events) {
      if (e.type !== "step") finished = true;
      onEvent(e);
    }
  }
  if (!finished) throw new AnalyseError("The connection dropped before the analysis finished. Try again.", true);
}
