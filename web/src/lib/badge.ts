import { tierFor } from "./rank";

// Tier colours as hex: the badge is served alone, outside the page's CSS.
const TIER_HEX: Record<string, string> = {
  Stub: "#737278",
  Handler: "#2e8b57",
  Service: "#0b8293",
  System: "#3d7fd6",
  Platform: "#7b58cf",
  Kernel: "#d1531e",
};

/** A README badge: "backfolio | 2264 kernel", two-tone like a scoped label. */
export function badgeSvg(rating: number): string {
  const tier = tierFor(rating);
  const left = "backfolio";
  const right = `${rating} ${tier.name.toLowerCase()}`;
  const ch = 7; // width of one mono character at 11px, rounded up
  const lw = left.length * ch + 16;
  const rw = right.length * ch + 16;
  const w = lw + rw;
  const color = TIER_HEX[tier.name] ?? "#8a8f97";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${left}: ${right}">
<title>${left}: ${right}</title>
<rect width="${w}" height="20" rx="4" fill="#535158"/>
<rect x="${lw}" width="${rw}" height="20" rx="4" fill="${color}"/>
<rect x="${lw}" width="4" height="20" fill="${color}"/>
<g font-family="Inter,-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" text-anchor="middle">
<text x="${lw / 2}" y="14" fill="#ffffff">${left}</text>
<text x="${lw + rw / 2}" y="14" fill="#ffffff">${right}</text>
</g>
</svg>`;
}
