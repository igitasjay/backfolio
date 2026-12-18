/**
 * A field of square "pixels" that thins out toward one side, used as edge
 * decoration on light sections. Seeded, so server and browser draw the same.
 */
export function Pixels({
  cols,
  rows,
  size = 22,
  seed = 1,
  from = "right",
  color = "#ffffff",
  style,
}: {
  cols: number;
  rows: number;
  size?: number;
  seed?: number;
  /** The side where the pixels are densest. */
  from?: "left" | "right";
  color?: string;
  style?: React.CSSProperties;
}) {
  // A pure hash per cell, so the pattern is fixed for a given seed.
  const noise = (x: number, y: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const cells: [number, number][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const t = from === "right" ? x / (cols - 1) : 1 - x / (cols - 1);
      if (noise(x, y) < t * t * 0.95) cells.push([x, y]);
    }
  }
  return (
    <svg
      className="lp-pixels"
      width={cols * size}
      height={rows * size}
      viewBox={`0 0 ${cols * size} ${rows * size}`}
      aria-hidden
      style={style}
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x * size} y={y * size} width={size} height={size} fill={color} />
      ))}
    </svg>
  );
}
