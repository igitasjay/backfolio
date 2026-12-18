"use client";

import { useEffect, useRef, useState } from "react";
import { ForkSheet } from "@/components/forks";
import { AnalyseError, runAnalysis, type Analysis, type Step } from "@/lib/analyse";

type State =
  | { kind: "idle" }
  | { kind: "running"; steps: Step[]; started: number }
  | { kind: "done"; result: Analysis; seconds: number }
  | { kind: "failed"; message: string; retry: boolean };

function stepText(s: Step): string {
  switch (s.step) {
    case "repo":
      return "finding the repo";
    case "tree":
      return `pinned commit ${s.sha}`;
    case "files":
      return `picked ${s.count} files`;
    case "reading":
      return `reading ${s.files} files for trade-offs`;
  }
}

export function Analyser() {
  const [repo, setRepo] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [now, setNow] = useState(0);
  const abort = useRef<AbortController | null>(null);

  // A running clock, so a long read never looks frozen.
  useEffect(() => {
    if (state.kind !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [state.kind]);

  useEffect(() => () => abort.current?.abort(), []);

  async function start(e?: React.FormEvent) {
    e?.preventDefault();
    const value = repo.trim();
    if (!value) return;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    const started = Date.now();
    setNow(started);
    setState({ kind: "running", steps: [], started });
    try {
      await runAnalysis(
        value,
        (ev) => {
          if (ctl.signal.aborted) return;
          if (ev.type === "step")
            setState((s) => (s.kind === "running" ? { ...s, steps: [...s.steps, ev.data] } : s));
          else if (ev.type === "done")
            setState({ kind: "done", result: ev.data, seconds: Math.round((Date.now() - started) / 1000) });
          else setState({ kind: "failed", message: ev.data.message, retry: ev.data.retry });
        },
        ctl.signal,
      );
    } catch (err) {
      if (ctl.signal.aborted) return;
      setState({
        kind: "failed",
        message: err instanceof AnalyseError ? err.message : "Something went wrong. Try again.",
        retry: err instanceof AnalyseError ? err.retry : true,
      });
    }
  }

  const running = state.kind === "running";

  return (
    <>
      <form className="analyse-form" onSubmit={start}>
        <label className="label" htmlFor="repo">
          public GitHub repo
        </label>
        <div className="analyse-row">
          <input
            id="repo"
            className="input"
            placeholder="github.com/owner/repo"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode="url"
            disabled={running}
          />
          <button className="btn btn-accent" type="submit" disabled={running || !repo.trim()}>
            {running ? "reading…" : "read repo"}
          </button>
        </div>
      </form>

      {state.kind === "running" && (
        <ol className="steps" aria-live="polite">
          {state.steps.map((s, i) => (
            <li key={i} className="rise">
              <span className="step-mark">✓</span> {stepText(s)}
            </li>
          ))}
          <li className="step-now">
            <span className="step-mark">›</span> {Math.max(0, Math.round((now - state.started) / 1000))}s
          </li>
        </ol>
      )}

      {state.kind === "failed" && (
        <div className="panel fail rise" role="alert">
          <span>{state.message}</span>
          {state.retry && (
            <button className="btn" type="button" onClick={() => start()}>
              try again
            </button>
          )}
        </div>
      )}

      {state.kind === "done" && <Result result={state.result} seconds={state.seconds} />}
    </>
  );
}

function Result({ result, seconds }: { result: Analysis; seconds: number }) {
  const { repo } = result;
  return (
    <div className="rise" style={{ marginTop: 28 }}>
      <div className="sheet-head">
        <div>
          <div className="handle">
            {repo.owner}/{repo.name}
          </div>
          <div className="label">{result.shape}</div>
          <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
            {result.stack.map((s) => (
              <span key={s} className="tag">
                {s}
              </span>
            ))}
            <span className="tag">
              {repo.branch} @ {repo.sha.slice(0, 7)}
            </span>
            <span className="tag">{result.cached ? "read before" : `read in ${seconds}s`}</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span>
            <span className="mid">{result.forks.length}</span>
            <span className="label"> forks</span>
          </span>
          <a className="btn btn-accent" href={`${repo.url}/tree/${repo.sha}`} target="_blank" rel="noreferrer">
            view code ↗
          </a>
        </div>
      </div>
      <ForkSheet forks={result.forks} codeBase={`${repo.url}/blob/${repo.sha}`} />
    </div>
  );
}
