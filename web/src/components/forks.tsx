"use client";

import { useState } from "react";
import { AREAS, type Area, type Fork } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar } from "./ui";

// Area colours are for telling areas apart, nothing more. No red/green.
const AREA_COLORS: Record<Area, string> = {
  Data: "var(--tier-system)",
  Consistency: "var(--tier-platform)",
  API: "var(--tier-service)",
  Reliability: "var(--tier-kernel)",
  Scale: "var(--tier-handler)",
  Security: "#bf3989",
  Ops: "var(--tier-stub)",
};

type Filter = "all" | "open" | "defended";
type Author = { name: string; handle: string; rating: number };

/**
 * Forks as review comments on code: the file and line, the decision on that
 * line (what was chosen, what it was chosen over), then the developer's reply.
 * Fixed area order; a segmented control splits open from defended.
 */
export function ForkThreads({
  forks,
  codeBase,
  author,
}: {
  forks: readonly Fork[];
  /** The repo's blob URL at a ref; without it locations are plain text. */
  codeBase?: string;
  author?: Author;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const ordered = [...forks].sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
  const defended = ordered.filter((f) => f.answer?.trim());
  const open = ordered.filter((f) => !f.answer?.trim());
  const shown = filter === "all" ? ordered : filter === "open" ? open : defended;

  return (
    <>
      {/* Analyser results have no author, so nothing to split. */}
      {author && (
        <div className="segmented" role="tablist" aria-label="Forks" style={{ marginBottom: 16 }}>
          {(
            [
              ["all", "All", ordered.length],
              ["open", "Open", open.length],
              ["defended", "Defended", defended.length],
            ] as const
          ).map(([id, label, count]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>
              {label} <span className="counter">{count}</span>
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="box blankslate">{filter === "open" ? "Every fork here has been defended." : "Nothing defended yet."}</div>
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

function Thread({ fork: f, codeBase, author }: { fork: Fork; codeBase?: string; author?: Author }) {
  const where = f.at ? `${f.at.file}:${f.at.line}` : undefined;
  const href = codeBase && f.at ? `${codeBase}/${f.at.file}#L${f.at.line}` : undefined;
  const answer = f.answer?.trim();
  const line = f.at?.line;

  return (
    <article className="review">
      <div className="review-head">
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
        <span className="tag" style={{ "--c": AREA_COLORS[f.area] } as React.CSSProperties}>
          {f.area}
        </span>
        {author &&
          (answer ? (
            <span className="lbl lbl-success">
              <Icon name="check" /> Defended
            </span>
          ) : (
            <span className="lbl">
              <Icon name="open" /> Open
            </span>
          ))}
      </div>

      <div className="blob" role="group" aria-label={`${f.topic}: ${f.chosen} over ${f.over}`}>
        <div className="blob-line blob-hunk">
          <span className="blob-num">…</span>
          <span className="blob-code">@@ {f.topic} @@</span>
        </div>
        <div className="blob-line blob-chosen">
          <span className="blob-num">{line ?? ""}</span>
          <span className="blob-code">
            <span className="kw">chosen </span>
            {f.chosen}
          </span>
        </div>
        <div className="blob-line blob-over">
          <span className="blob-num" />
          <span className="blob-code">
            <span className="kw">over   </span>
            {f.over}
          </span>
        </div>
      </div>

      {author &&
        (answer ? (
          <div className="comment">
            <Avatar name={author.name} rating={author.rating} size={32} />
            <div className="grow">
              <div className="comment-head">
                <strong>{author.handle}</strong>
                <span className="muted">defended this</span>
              </div>
              <p className="comment-body">{answer}</p>
            </div>
          </div>
        ) : (
          <div className="reply">
            <Icon name="comment" /> Waiting for @{author.handle} to defend this.
          </div>
        ))}
    </article>
  );
}
