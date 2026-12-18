import Link from "next/link";
import { tierFor } from "@/lib/rank";

export function TopBar({ current }: { current?: "board" | "analyse" }) {
  return (
    <header className="wrap bar">
      <Link href="/" className="brand" aria-label="Defend, leaderboard">
        <span className="brand-mark" aria-hidden>
          ›_
        </span>
        defend
      </Link>
      <span className="sample-note">sample data</span>
      <nav className="nav">
        <Link href="/" aria-current={current === "board" ? "page" : undefined}>
          leaderboard
        </Link>
        <Link href="/analyse/" aria-current={current === "analyse" ? "page" : undefined}>
          analyse
        </Link>
      </nav>
    </header>
  );
}

export function Foot() {
  return (
    <footer className="wrap foot">
      defend · open source · ratings update after each project and answer
    </footer>
  );
}

/** A handle in its tier colour, the way it appears everywhere. */
export function Handle({ handle, rating, className }: { handle: string; rating: number; className?: string }) {
  return (
    <span className={className} style={{ color: tierFor(rating).color }}>
      {handle}
    </span>
  );
}

/** Rating history as a plain line, no axes. Last point is the current rating. */
export function Sparkline({ points, color }: { points: number[]; color: string }) {
  const w = 240;
  const h = 56;
  const pad = 4;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => {
    const x = pad + (i / Math.max(points.length - 1, 1)) * (w - pad * 2);
    const y = pad + (1 - (p - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
  const last = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label="Rating history">
      <polyline
        points={xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={last[0]} cy={last[1]} r="3" fill={color} />
    </svg>
  );
}

/** Fixed colours per language so the stack bar reads the same on every profile. */
const STACK_COLORS: Record<string, string> = {
  Go: "#45c3cc",
  TypeScript: "#6a96f2",
  Python: "#e6c35c",
  Rust: "#f2a24a",
  PHP: "#9a8cf0",
  Java: "#e07b5f",
  Postgres: "#7fa6d9",
  MySQL: "#5f9ea0",
  MongoDB: "#66c27a",
  Redis: "#e0685f",
};

export function stackColor(name: string): string {
  return STACK_COLORS[name] ?? "#8a8f97";
}
