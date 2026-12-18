"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQueryParam } from "@/lib/client-state";
import { allForks, answered, leaderboard, stackShare, tierFor } from "@/lib/rank";
import type { Dev } from "@/lib/types";
import { Icon } from "./icons";
import { Avatar, monthYear, TierTag } from "./ui";

type Tab = "all" | "hireable";
type Sort = "rating" | "defended" | "joined";

/**
 * The leaderboard as a filtered list, laid out like a pull-request list:
 * a filter field above, a box with state tabs and menus in its header, one
 * row per developer. Ranks are global, so filtering hides rows but never
 * renumbers them.
 */
export function Board({ devs }: { devs: Dev[] }) {
  const [tab, setTab] = useState<Tab>("all");
  // Header search lands here as ?q=; typing in the filter takes over from it.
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
      <div className="row" style={{ marginBottom: 16 }}>
        <label className="input-wrap">
          <Icon name="search" />
          <input
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by name, handle or country"
            aria-label="Filter developers"
          />
        </label>
        <Link href="/analyse/" className="btn btn-primary">
          <span className="hide-sm">Analyse a repo</span>
          <Icon name="scan" className="icon" />
        </Link>
      </div>

      <div className="box">
        <div className="box-header">
          <div className="state-tabs" role="tablist" aria-label="Developers">
            <button type="button" role="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>
              <Icon name="people" /> {devs.length} All
            </button>
            <button type="button" role="tab" aria-selected={tab === "hireable"} onClick={() => setTab("hireable")}>
              <Icon name="briefcase" /> {hireable} Hireable
            </button>
          </div>
          <div className="row" style={{ marginLeft: "auto", gap: 4 }}>
            <select className="menu-select" value={stack} onChange={(e) => setStack(e.target.value)} aria-label="Stack">
              <option value="">Stack</option>
              {stacks.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select className="menu-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
              <option value="rating">Sort: rating</option>
              <option value="defended">Sort: defended</option>
              <option value="joined">Sort: joined</option>
            </select>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              style={{ width: 28, border: 0, background: "transparent", boxShadow: "none" }}
              onClick={() => setDesc((d) => !d)}
              aria-label={desc ? "Sorted high to low" : "Sorted low to high"}
              title={desc ? "High to low" : "Low to high"}
            >
              <Icon name={desc ? "sortDown" : "sortUp"} />
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="blankslate">No developers match these filters.</p>
        ) : (
          <ul>
            {rows.map(({ dev, rank }) => {
              const forks = allForks(dev);
              const tier = tierFor(dev.rating);
              return (
                <li key={dev.handle}>
                  <div className="box-row">
                    <Avatar name={dev.name} rating={dev.rating} size={32} />
                    <div className="grow">
                      <div className="wrap" style={{ gap: "2px 8px" }}>
                        <Link href={`/u/${dev.handle}/`} className="row-title">
                          {dev.name}
                        </Link>
                        <TierTag rating={dev.rating} />
                        {dev.hireable && (
                          <span className="lbl lbl-success">
                            <Icon name="briefcase" /> Hireable
                          </span>
                        )}
                      </div>
                      <div className="row-meta">
                        #{rank} · @{dev.handle} · {dev.country} · joined {monthYear(dev.joined)} ·{" "}
                        {stackShare(dev.projects)
                          .slice(0, 3)
                          .map((s) => s.name)
                          .join(", ")}
                      </div>
                    </div>
                    <div className="row-side">
                      <span className="rating" style={{ color: tier.color }}>
                        {dev.rating}
                      </span>
                      <span className="small muted row" style={{ gap: 4 }} title="Forks defended">
                        <Icon name="check" /> {answered(forks)}/{forks.length}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
