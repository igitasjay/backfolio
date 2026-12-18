/**
 * Everything that talks to Gemini lives in this file, over plain fetch — no
 * SDK, so nothing here depends on Node APIs the Workers runtime lacks, and
 * if Google's request shape moves, this is the one file that moves with it.
 *
 * Uses `models.generateContent` with structured (JSON-schema) output, and
 * `streamGenerateContent` for answers shown as they're written.
 * Copied from products/always/server (itself from benchmark/server), with the
 * model passed per call and streaming added. Fourth copy (from products/nod/server):
 * overdue to move to packages/.
 */

const API = "https://generativelanguage.googleapis.com";

export interface GeminiEnv {
  GEMINI_API_KEY: string;
}

/** A part of a user turn: text, or a file already uploaded to Gemini. */
export type Part =
  | { text: string }
  | { fileData: { mimeType: string; fileUri: string } };

export interface Turn {
  role: "user" | "model";
  parts: Part[];
}

export class GeminiError extends Error {
  constructor(message: string, readonly status: number, readonly retryable: boolean) {
    super(message);
  }
}

/** Transient failures worth another go: rate limits and server errors. */
function retryable(status: number) {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

/**
 * fetch with retries and exponential backoff (with jitter), for the
 * failures that a second attempt actually fixes. Anything else — a bad key,
 * a malformed request — fails at once, because retrying it only wastes the
 * user's wait.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  { attempts = 3, baseDelayMs = 400, sleep = defaultSleep } = {},
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || !retryable(res.status) || attempt === attempts - 1) return res;
      lastError = new GeminiError(`Gemini ${res.status}`, res.status, true);
    } catch (err) {
      // Network failure before any response.
      lastError = err;
      if (attempt === attempts - 1) break;
    }
    await sleep(baseDelayMs * 2 ** attempt + Math.random() * baseDelayMs);
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

const defaultSleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * One structured call: a system instruction, the conversation, and the JSON
 * schema the answer must match. Returns the parsed JSON; validating its
 * meaning is the caller's job.
 */
export async function generateJson(
  env: GeminiEnv,
  opts: {
    model: string;
    system: string;
    turns: Turn[];
    schema: object;
    maxOutputTokens?: number;
    fetchImpl?: typeof fetchWithRetry;
  },
): Promise<unknown> {
  const doFetch = opts.fetchImpl ?? fetchWithRetry;
  const res = await doFetch(`${API}/v1beta/models/${opts.model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: opts.turns,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: opts.schema,
        // A hard cap that includes the model's thinking, so leave room.
        maxOutputTokens: opts.maxOutputTokens ?? 8192,
      },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new GeminiError(`Gemini ${res.status}: ${detail.slice(0, 300)}`, res.status, retryable(res.status));
  }

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (body.promptFeedback?.blockReason) {
    throw new GeminiError(`Blocked: ${body.promptFeedback.blockReason}`, 422, false);
  }
  // Thinking models can return thought parts first; the answer is the rest.
  const text = (body.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  if (!text) {
    // Cut off or blocked: asking again gets the same. Anything else, maybe not.
    const reason = body.candidates?.[0]?.finishReason ?? "no candidate";
    const final = ["MAX_TOKENS", "SAFETY", "RECITATION", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(reason);
    throw new GeminiError(`Empty answer (${reason})`, 502, !final);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError("Answer wasn't JSON", 502, true);
  }
}

/**
 * A plain-text answer, yielded piece by piece as Gemini writes it
 * (`streamGenerateContent` with server-sent events).
 */
export async function* streamText(
  env: GeminiEnv,
  opts: { model: string; system: string; turns: Turn[]; maxOutputTokens?: number; fetchImpl?: typeof fetchWithRetry },
): AsyncGenerator<string> {
  const doFetch = opts.fetchImpl ?? fetchWithRetry;
  const res = await doFetch(`${API}/v1beta/models/${opts.model}:streamGenerateContent?alt=sse`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: opts.turns,
      generationConfig: { maxOutputTokens: opts.maxOutputTokens ?? 8192 },
    }),
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new GeminiError(`Gemini ${res.status}: ${detail.slice(0, 300)}`, res.status, retryable(res.status));
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let wrote = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    let end: number;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end).replace(/\r$/, "");
      buffer = buffer.slice(end + 1);
      if (!line.startsWith("data:")) continue;
      const chunk = JSON.parse(line.slice(5).trim()) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
        promptFeedback?: { blockReason?: string };
      };
      if (chunk.promptFeedback?.blockReason) throw new GeminiError(`Blocked: ${chunk.promptFeedback.blockReason}`, 422, false);
      for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
        if (!part.thought && part.text) {
          wrote = true;
          yield part.text;
        }
      }
    }
  }
  if (!wrote) throw new GeminiError("Empty answer", 502, true);
}
