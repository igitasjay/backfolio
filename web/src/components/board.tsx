"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQueryParam } from "@/lib/client-state";
import { allForks, answered, leaderboard, stackShare, tierFor } from "@/lib/rank";
import type { Dev } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar, monthYear, TierLabel } from "./ui";

type Tab = "all" | "hireable";
type Sort = "rating" | "defended" | "joined";

/**
 * The leaderboard as a filtered list: tabs with counts, a filter field, a
 * stack picker and a sort with direction. Ranks are global, so filtering
 * hides rows but never renumbers them.
 */
export function Board({ devs }: { devs: Dev[] }) {
  const [tab, setTab] = useState<Tab>("all");
  // Top-bar search lands here as ?q=; typing in the filter takes over from it.
  const fromUrl = useQueryParam("q");
  const [typed, setQ] = useState<string | null>(null);
  const q = typed ?? fromUrl;
  const [stack, setStack] = useState("");
  const [sort, setSort] = useState<Sort>("rating");
  const [desc, setDesc] = useState(true);

  const ranked = useMemo(() => leaderboard(devs).map((dev, i) => ({ dev, rank: i + 1 })), [devs]);
  const stacks = useMemo(() => [...new Set(devs.flatMap((d) => d.projects.flatMap((p) => p.stack)))].sort(), [devs]);
  const hireable = devs.filter((d) => d.hireable).length;

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^@/, "");
    const shown = ranked.filter(({ dev }) => {
      if (tab === "hireable" && !dev.hireable) return false;
      if (stack && !dev.projects.some((p) => p.stack.includes(stack))) return false;
      if (needle && !`${dev.handle} ${dev.name} ${dev.country}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const key = (r: (typeof ranked)[number]) =>
      sort === "rating" ? r.dev.rating : sort === "defended" ? answered(allForks(r.dev)) : Date.parse(r.dev.joined);
    return [...shown].sort((a, b) => (desc ? key(b) - key(a) : key(a) - key(b)) || a.rank - b.rank);
  }, [ranked, tab, stack, q, sort, desc]);

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Developers">
        {(
          [
            ["all", "All", devs.length],
            ["hireable", "Hireable", hireable],
          ] as const
        ).map(([id, label, count]) => (
          <button key={id} type="button" role="tab" className="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label} <span className="count-pill">{count}</span>
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <label className="field">
          <Icon name="search" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by name, handle or country"
            aria-label="Filter developers"
          />
        </label>
        <select className="select" value={stack} onChange={(e) => setStack(e.target.value)} aria-label="Stack">
          <option value="">Any stack</option>
          {stacks.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="split">
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
            <option value="rating">Rating</option>
            <option value="defended">Forks defended</option>
            <option value="joined">Joined</option>
          </select>
          <button
            type="button"
            className="btn"
            style={{ padding: "0 8px" }}
            onClick={() => setDesc((d) => !d)}
            aria-label={desc ? "Sorted high to low" : "Sorted low to high"}
            title={desc ? "High to low" : "Low to high"}
          >
            <Icon name={desc ? "sortDown" : "sortUp"} />
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="empty">No developers match these filters.</p>
      ) : (
        <ul className="list">
          {rows.map(({ dev, rank }) => {
            const forks = allForks(dev);
            const tier = tierFor(dev.rating);
            return (
              <li key={dev.handle}>
                <Link href={`/u/${dev.handle}/`} className="list-row">
                  <Avatar name={dev.name} rating={dev.rating} size={40} />
                  <div className="list-main">
                    <div className="list-title">
                      {dev.name} <span className="muted" style={{ fontWeight: 400 }}>@{dev.handle}</span>
                    </div>
                    <div className="list-meta">
                      #{rank} · {dev.country} · joined {monthYear(dev.joined)} · {answered(forks)} of {forks.length} forks
                      defended
                    </div>
                    <div className="wrap-row">
                      <TierLabel rating={dev.rating} />
                      {stackShare(dev.projects)
                        .slice(0, 3)
                        .map((s) => (
                          <span key={s.name} className="badge">
                            {s.name}
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="list-side">
                    <span className="rating" style={{ color: tier.color }}>
                      {dev.rating}
                    </span>
                    {dev.hireable && (
                      <span className="badge badge-ok">
                        <Icon name="check" /> Hireable
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
