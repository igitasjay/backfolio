"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Handle } from "@/components/chrome";
import { allForks, answered, leaderboard, stackShare, tierFor } from "@/lib/rank";
import type { Dev } from "@/lib/types";

const ALL = "all";

export function Board({ devs }: { devs: Dev[] }) {
  const router = useRouter();
  const [stack, setStack] = useState(ALL);

  // Ranks are global; a filter hides rows but never renumbers them.
  const ranked = useMemo(() => leaderboard(devs).map((d, i) => ({ dev: d, rank: i + 1 })), [devs]);
  const stacks = useMemo(() => {
    const names = new Set(devs.flatMap((d) => d.projects.flatMap((p) => p.stack)));
    return [...names].sort();
  }, [devs]);
  const rows = stack === ALL ? ranked : ranked.filter((r) => r.dev.projects.some((p) => p.stack.includes(stack)));

  return (
    <>
      <div className="filters" role="group" aria-label="Filter by stack">
        {[ALL, ...stacks].map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={stack === s} onClick={() => setStack(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="board-scroll">
        <table className="board">
          <thead>
            <tr>
              <th>#</th>
              <th>developer</th>
              <th className="num">rating</th>
              <th className="hide-sm">tier</th>
              <th className="num hide-sm">defended</th>
              <th className="hide-sm">stack</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ dev, rank }) => {
              const forks = allForks(dev);
              const tier = tierFor(dev.rating);
              const href = `/u/${dev.handle}/`;
              return (
                <tr key={dev.handle} onClick={() => router.push(href)}>
                  <td className="rank">{rank}</td>
                  <td className="who">
                    <Link href={href} onClick={(e) => e.stopPropagation()}>
                      <Handle handle={dev.handle} rating={dev.rating} />
                    </Link>
                    <small>{dev.country}</small>
                  </td>
                  <td className="num mid" style={{ color: tier.color }}>
                    {dev.rating}
                  </td>
                  <td className="hide-sm" style={{ color: tier.color }}>
                    {tier.name.toLowerCase()}
                  </td>
                  <td className="num hide-sm">
                    {answered(forks)}
                    <span className="label"> / {forks.length}</span>
                  </td>
                  <td className="hide-sm label">
                    {stackShare(dev.projects)
                      .slice(0, 3)
                      .map((s) => s.name)
                      .join(", ")}
                  </td>
                  <td>{dev.hireable && <span className="tag tag-hire">hireable</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
