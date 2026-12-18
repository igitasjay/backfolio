import { tierFor } from "@/lib/rank";

export function initials(name: string) {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** Round initials on the tier colour, the way avatars appear everywhere. */
export function Avatar({
  name,
  rating,
  size = 32,
  className = "",
}: {
  name: string;
  rating?: number;
  size?: number;
  className?: string;
}) {
  const bg = rating === undefined ? "var(--tier-stub)" : tierFor(rating).color;
  return (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)), background: bg }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Tier as a tinted label in its own colour. */
export function TierTag({ rating }: { rating: number }) {
  const tier = tierFor(rating);
  return (
    <span className="tag" style={{ "--c": tier.color } as React.CSSProperties}>
      {tier.name}
    </span>
  );
}

/** Rating history as one line, last point marked. */
export function Sparkline({ points, color, height = 56 }: { points: number[]; color: string; height?: number }) {
  const w = 600;
  const h = height;
  const pad = 5;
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
      {last && <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} />}
    </svg>
  );
}

/** Fixed colours per language so the stack bar reads the same everywhere. */
const STACK_COLORS: Record<string, string> = {
  Go: "#00add8",
  TypeScript: "#3178c6",
  Python: "#3572a5",
  Rust: "#dea584",
  PHP: "#4f5d95",
  Java: "#b07219",
  Postgres: "#336791",
  MySQL: "#4479a1",
  MongoDB: "#47a248",
  Redis: "#d82c20",
};

export function stackColor(name: string): string {
  return STACK_COLORS[name] ?? "#8b949e";
}

export function monthYear(iso: string) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}
