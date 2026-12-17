import { tierFor } from "./rank";

// Tier colours as hex: the badge is served alone, outside the page's CSS.
const TIER_HEX: Record<string, string> = {
  Stub: "#8a8f97",
  Handler: "#66c27a",
  Service: "#45c3cc",
  System: "#6a96f2",
  Platform: "#b788f3",
  Kernel: "#f2a24a",
};

/** A README badge: "defend | 2264 kernel", shields-style, mono, dark. */
export function badgeSvg(rating: number): string {
  const tier = tierFor(rating);
  const left = "defend";
  const right = `${rating} ${tier.name.toLowerCase()}`;
  const ch = 7; // width of one mono character at 11px, rounded up
  const lw = left.length * ch + 16;
  const rw = right.length * ch + 16;
  const w = lw + rw;
  const color = TIER_HEX[tier.name] ?? "#8a8f97";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${left}: ${right}">
<title>${left}: ${right}</title>
<rect width="${w}" height="20" rx="4" fill="#15161a"/>
<rect x="${lw}" width="${rw}" height="20" rx="4" fill="#1b1d21"/>
<rect x="${lw}" width="4" height="20" fill="#1b1d21"/>
<g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" text-anchor="middle">
<text x="${lw / 2}" y="14" fill="#a6e35f">${left}</text>
<text x="${lw + rw / 2}" y="14" fill="${color}">${right}</text>
</g>
</svg>`;
}
