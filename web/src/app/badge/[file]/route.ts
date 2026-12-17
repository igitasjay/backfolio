import { badgeSvg } from "@/lib/badge";
import { getDev, getDevs } from "@/lib/data";

// Built once per developer at export time: /badge/<handle>.svg

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getDevs().map((d) => ({ file: `${d.handle}.svg` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const dev = getDev(file.replace(/\.svg$/, ""));
  if (!dev) return new Response("Not found", { status: 404 });
  return new Response(badgeSvg(dev.rating), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
