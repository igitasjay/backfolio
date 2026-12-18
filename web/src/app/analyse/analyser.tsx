"use client";

import { useEffect, useRef, useState } from "react";
import { ForkThreads } from "@/components/forks";
import { Icon, type IconName } from "@/components/icons";
import { AnalyseError, runAnalysis, type Analysis, type Step } from "@/lib/analyse";
import { useQueryParam } from "@/lib/client-state";

type State =
  | { kind: "idle" }
  | { kind: "running"; steps: Step[]; started: number }
  | { kind: "done"; result: Analysis; steps: Step[]; seconds: number }
  | { kind: "failed"; message: string; retry: boolean; steps: Step[] };

type JobStatus = "ok" | "run" | "wait" | "fail";

/** The four pipeline jobs and where each stands, from the steps seen so far. */
export function jobs(state: State): { name: string; detail?: string; status: JobStatus }[] {
  const steps = state.kind === "idle" ? [] : state.steps;
  const has = (s: Step["step"]) => steps.some((x) => x.step === s);
  const tree = steps.find((x) => x.step === "tree");
  const files = steps.find((x) => x.step === "files");
  const reading = steps.find((x) => x.step === "reading");
  const done = state.kind === "done";

  const list: { name: string; detail?: string; status: JobStatus }[] = [
    { name: "Find repo", status: done || has("tree") ? "ok" : has("repo") ? "run" : "wait" },
    { name: "Pin commit", detail: tree?.step === "tree" ? tree.sha : undefined, status: done || has("tree") ? "ok" : "wait" },
    {
      name: "Pick files",
      detail: files?.step === "files" ? `${files.count}` : undefined,
      status: done || has("files") ? "ok" : has("tree") ? "run" : "wait",
    },
    {
      name: "Read code",
      detail: reading?.step === "reading" ? `${reading.files} files` : undefined,
      status: done ? "ok" : has("reading") ? "run" : "wait",
    },
  ];
  if (state.kind === "failed") {
    const at = list.findIndex((j) => j.status !== "ok");
    if (at >= 0) list[at] = { ...list[at], status: "fail" };
    for (let i = at + 1; i > 0 && i < list.length; i++) list[i] = { ...list[i], status: "wait" };
  }
  return list;
}

const JOB_ICON: Record<JobStatus, IconName> = { ok: "check", run: "spinner", wait: "open", fail: "fail" };

export function Analyser() {
  // The top-bar search sends pasted repo links here as ?repo=.
  const fromUrl = useQueryParam("repo");
  const [typed, setRepo] = useState<string | null>(null);
  const repo = typed ?? fromUrl.replace(/^\s*(https?:\/\/)?(www\.)?github\.com\//i, "");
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

  async function start(value: string) {
    value = value.trim();
    if (!value) return;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    const started = Date.now();
    setNow(started);
    setState({ kind: "running", steps: [], started });
    let steps: Step[] = [];
    try {
      await runAnalysis(
        value,
        (ev) => {
          if (ctl.signal.aborted) return;
          if (ev.type === "step") {
            steps = [...steps, ev.data];
            setState({ kind: "running", steps, started });
          } else if (ev.type === "done") {
            setState({ kind: "done", result: ev.data, steps, seconds: Math.round((Date.now() - started) / 1000) });
          } else {
            setState({ kind: "failed", message: ev.data.message, retry: ev.data.retry, steps });
          }
        },
        ctl.signal,
      );
    } catch (err) {
      if (ctl.signal.aborted) return;
      setState({
        kind: "failed",
        message: err instanceof AnalyseError ? err.message : "Something went wrong. Try again.",
        retry: err instanceof AnalyseError ? err.retry : true,
        steps,
      });
    }
  }

  // Arriving with ?repo= starts reading straight away, once.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!fromUrl || autoStarted.current) return;
    autoStarted.current = true;
    void start(fromUrl);
  }, [fromUrl]);

  const running = state.kind === "running";

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void start(repo);
        }}
      >
        <label className="form-label" htmlFor="repo">
          Repository
        </label>
        <div className="row" style={{ flexWrap: "wrap", alignItems: "stretch" }}>
          <div className="input-group">
            <span className="prefix">github.com /</span>
            <input
              id="repo"
              className="input"
              placeholder="owner/repo"
              value={repo}
              onChange={(e) => setRepo(e.target.value.replace(/^\s*(https?:\/\/)?(www\.)?github\.com\//i, ""))}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              disabled={running}
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={running || !repo.trim()}>
            {running ? "Reading…" : "Read repo"}
          </button>
        </div>
        <p className="note">Public repos only for now. A full GitHub link works too.</p>
      </form>

      {state.kind !== "idle" && <Checks state={state} now={now} />}

      {state.kind === "failed" && (
        <div className="flash rise" role="alert">
          <Icon name="fail" />
          <span className="grow">{state.message}</span>
          {state.retry && (
            <button className="btn btn-sm" type="button" onClick={() => start(repo)}>
              Try again
            </button>
          )}
        </div>
      )}

      {state.kind === "done" && <Result result={state.result} seconds={state.seconds} />}
    </>
  );
}

/** The steps as a checks list: one row per step with its status. */
function Checks({ state, now }: { state: Exclude<State, { kind: "idle" }>; now: number }) {
  const list = jobs(state);
  const ok = list.filter((j) => j.status === "ok").length;
  const failed = list.find((j) => j.status === "fail");
  const summary =
    state.kind === "done"
      ? "All steps passed"
      : failed
        ? `Stopped at ${failed.name.toLowerCase()}`
        : `${ok} of ${list.length} steps done · ${Math.max(0, Math.round((now - (state.kind === "running" ? state.started : now)) / 1000))}s`;
  return (
    <div className="box rise" style={{ marginTop: 24 }} aria-live="polite">
      <div className="box-header">
        <Icon
          name={state.kind === "done" ? "check" : failed ? "fail" : "spinner"}
          className={`icon ${state.kind === "done" ? "st-ok" : failed ? "st-fail" : "st-run"}`}
        />
        <strong>{summary}</strong>
      </div>
      {list.map((j) => (
        <div key={j.name} className="check-row">
          <Icon name={JOB_ICON[j.status]} className={`icon st-${j.status}`} />
          <span className={j.status === "wait" ? "muted" : "name"}>{j.name}</span>
          {j.detail && <span className="detail">{j.detail}</span>}
        </div>
      ))}
    </div>
  );
}

function Result({ result, seconds }: { result: Analysis; seconds: number }) {
  const { repo } = result;
  return (
    <div className="rise" style={{ marginTop: 32 }}>
      <div className="title-row">
        <Icon name="repo" className="icon muted" />
        <h2 className="name">
          <span style={{ fontWeight: 400 }}>{repo.owner} / </span>
          {repo.name}
        </h2>
        <span className="lbl">Public</span>
        <div className="actions">
          <a className="btn btn-sm" href={`${repo.url}/tree/${repo.sha}`} target="_blank" rel="noreferrer">
            <Icon name="code" /> View code
          </a>
        </div>
      </div>
      <p style={{ fontSize: 16, marginBottom: 8 }}>{result.shape}</p>
      <div className="wrap" style={{ marginBottom: 16 }}>
        {result.stack.map((s) => (
          <span key={s} className="topic">
            {s}
          </span>
        ))}
        <span className="lbl">
          <Icon name="commit" /> <span className="mono">{repo.sha.slice(0, 7)}</span>
        </span>
        <span className="lbl">{result.cached ? "Read before" : `Read in ${seconds}s`}</span>
      </div>
      <ForkThreads forks={result.forks} codeBase={`${repo.url}/blob/${repo.sha}`} />
    </div>
  );
}
