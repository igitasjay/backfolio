"use client";

import { useState } from "react";
import { AREAS, type Area, type Fork } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar } from "./ui";

const AREA_COLORS: Record<Area, string> = {
  Data: "#3d7fd6",
  Consistency: "#7b58cf",
  API: "#0b8293",
  Reliability: "#d1531e",
  Scale: "#2e8b57",
  Security: "#c4334a",
  Ops: "#737278",
};

type Filter = "all" | "open" | "defended";

/**
 * Forks as review threads, the way a code review reads: the file and line,
 * the decision found there, then the developer's reply defending it.
 * Fixed area order; tabs split open from defended.
 */
export function ForkThreads({
  forks,
  codeBase,
  author,
}: {
  forks: readonly Fork[];
  /** The repo's blob URL at a ref; without it locations are plain text. */
  codeBase?: string;
  author?: { name: string; handle: string; rating: number };
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const ordered = [...forks].sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
  const defended = ordered.filter((f) => f.answer?.trim());
  const open = ordered.filter((f) => !f.answer?.trim());
  const shown = filter === "all" ? ordered : filter === "open" ? open : defended;

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Forks">
        {(
          [
            ["all", "All forks", ordered.length],
            ["open", "Open", open.length],
            ["defended", "Defended", defended.length],
          ] as const
        ).map(([id, label, count]) => (
          <button key={id} type="button" role="tab" className="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>
            {label} <span className="count-pill">{count}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="empty">{filter === "open" ? "Every fork here has been defended." : "Nothing defended yet."}</p>
      ) : (
        <div className="threads">
          {shown.map((f) => (
            <Thread key={f.id} fork={f} codeBase={codeBase} author={author} />
          ))}
        </div>
      )}
    </>
  );
}

function Thread({
  fork: f,
  codeBase,
  author,
}: {
  fork: Fork;
  codeBase?: string;
  author?: { name: string; handle: string; rating: number };
}) {
  const where = f.at ? `${f.at.file}:${f.at.line}` : undefined;
  const href = codeBase && f.at ? `${codeBase}/${f.at.file}#L${f.at.line}` : undefined;
  const answer = f.answer?.trim();

  return (
    <article className="thread">
      <div className="thread-file">
        <Icon name="file" />
        {where ? (
          href ? (
            <a className="path" href={href} target="_blank" rel="noreferrer" title={where}>
              {where}
            </a>
          ) : (
            <span className="path" title={where}>
              {where}
            </span>
          )
        ) : (
          <span className="path muted">location not shown</span>
        )}
        <span className="spacer" />
        <span className="label" style={{ "--c": AREA_COLORS[f.area] } as React.CSSProperties}>
          <span className="k">area</span>
          <span className="v">{f.area.toLowerCase()}</span>
        </span>
        {answer ? (
          <span className="badge badge-ok">
            <Icon name="check" /> Defended
          </span>
        ) : (
          <span className="badge">
            <Icon name="open" /> Open
          </span>
        )}
      </div>

      <div className="decision">
        <span className="ln">{f.at?.line ?? ""}</span>
        <span className="what">
          <span className="topic">{f.topic}</span>
          <span className="chosen">{f.chosen}</span>
          <span className="over">{f.over}</span>
        </span>
      </div>

      {answer ? (
        <div className="note">
          {author ? <Avatar name={author.name} rating={author.rating} size={32} /> : null}
          <div className="note-body">
            {author && (
              <div className="note-head">
                <strong>{author.name}</strong>
                <span className="muted">@{author.handle}</span>
                <span className="muted small">· defended</span>
              </div>
            )}
            <p>{answer}</p>
          </div>
        </div>
      ) : (
        <div className="note-open">
          <Icon name="comment" />
          {author ? `Waiting for @${author.handle} to defend this.` : "Not defended yet."}
        </div>
      )}
    </article>
  );
}
