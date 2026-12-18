import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { Analyser } from "./analyser";

export const metadata: Metadata = { title: "Analyse a repo" };

export default function AnalysePage() {
  return (
    <AppShell context={[{ label: "Analyse a repo" }]} width="sm">
      <h1 className="page-title">Analyse a repo</h1>
      <p className="page-lead">Reads a backend codebase and lists the trade-offs it finds, each pinned to a file and line.</p>
      <hr className="rule" />
      <Analyser />
    </AppShell>
  );
}
