import type { NextConfig } from "next";

// A static site for now: `pnpm build` writes plain HTML/CSS/JS to out/.
// The repo analyser will live in ../server once it exists.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
