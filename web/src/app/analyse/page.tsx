import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { Crumbs, exploreNav } from "@/components/ui";
import { getDevs } from "@/lib/data";
import { Analyser } from "./analyser";

export const metadata: Metadata = { title: "Analyse a repo" };

export default function AnalysePage() {
  return (
    <Shell nav={exploreNav(getDevs().length)}>
      <Crumbs items={[{ label: "Explore", href: "/" }, { label: "Analyse a repo" }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">Analyse a repo</h1>
          <p className="page-sub">Reads a backend codebase and lists the trade-offs it finds, each pinned to a file and line.</p>
        </div>
      </div>
      <Analyser />
    </Shell>
  );
}
