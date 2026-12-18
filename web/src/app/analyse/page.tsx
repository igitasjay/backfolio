import type { Metadata } from "next";
import { Foot, TopBar } from "@/components/chrome";
import { Analyser } from "./analyser";

export const metadata: Metadata = { title: "Analyse a repo" };

export default function AnalysePage() {
  return (
    <>
      <TopBar current="analyse" />
      <main className="wrap page">
        <Analyser />
      </main>
      <Foot />
    </>
  );
}
