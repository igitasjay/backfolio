import Link from "next/link";
import { Fragment } from "react";
import { tierFor } from "@/lib/rank";
import type { NavSection } from "./shell";

/** Sidebar for pages that browse the whole site. */
export function exploreNav(devCount: number): NavSection[] {
  return [
    {
      title: "Explore",
      items: [
        { href: "/", label: "Leaderboard", icon: "trophy", count: devCount },
        { href: "/analyse/", label: "Analyse a repo", icon: "scan" },
      ],
    },
  ];
}

export function Crumbs({ items }: { items: { label: React.ReactNode; href?: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="sep">/</span>}
          {c.href ? (
            <Link href={c.href}>{c.label}</Link>
          ) : (
            <span aria-current="page">{c.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function initials(name: string) {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** Initials on the tier colour, the way avatars appear everywhere. */
export function Avatar({ name, rating, size = 32, square }: { name: string; rating?: number; size?: number; square?: boolean }) {
  const bg = rating === undefined ? "var(--tier-stub)" : tierFor(rating).color;
  return (
    <span
      className={`avatar ${square ? "avatar-sq" : ""}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4), background: bg }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Scoped label `tier | kernel`, filled with the tier colour. */
export function TierLabel({ rating }: { rating: number }) {
  const tier = tierFor(rating);
  return (
    <span className="label" style={{ "--c": tier.color } as React.CSSProperties}>
      <span className="k">tier</span>
      <span className="v">{tier.name.toLowerCase()}</span>
    </span>
  );
}

/** Rating history as one line, last point marked. */
export function Sparkline({ points, color, height = 48 }: { points: number[]; color: string; height?: number }) {
  const w = 240;
  const h = height;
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
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" role="img" aria-label="Rating history">
      <polyline
        points={xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} />
    </svg>
  );
}

/** Fixed colours per language so the stack bar reads the same everywhere. */
const STACK_COLORS: Record<string, string> = {
  Go: "#00add8",
  TypeScript: "#3178c6",
  Python: "#e0b13a",
  Rust: "#c4683a",
  PHP: "#7a86b8",
  Java: "#b07219",
  Postgres: "#336791",
  MySQL: "#4479a1",
  MongoDB: "#47a248",
  Redis: "#d82c20",
};

export function stackColor(name: string): string {
  return STACK_COLORS[name] ?? "#89888d";
}

export function monthYear(iso: string) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
