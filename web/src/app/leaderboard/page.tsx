import type { Metadata } from "next";
import { Board } from "@/components/board";
import { AppShell } from "@/components/shell";
import { getDevs } from "@/lib/data";

export const metadata: Metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  const devs = getDevs();
  return (
    <AppShell context={[{ label: "Leaderboard" }]} width="md">
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title">Leaderboard</h1>
        <p className="page-lead">Backend developers, ranked by how they defend the trade-offs in their own code.</p>
      </div>
      <Board devs={devs} />
    </AppShell>
  );
}
