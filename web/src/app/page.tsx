import { Board } from "@/components/board";
import { Shell } from "@/components/shell";
import { Crumbs, exploreNav } from "@/components/ui";
import { getDevs } from "@/lib/data";

export default function LeaderboardPage() {
  const devs = getDevs();
  return (
    <Shell nav={exploreNav(devs.length)}>
      <Crumbs items={[{ label: "Explore", href: "/" }, { label: "Leaderboard" }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">Leaderboard</h1>
          <p className="page-sub">Backend developers, ranked by how they defend the trade-offs in their own code.</p>
        </div>
      </div>
      <Board devs={devs} />
    </Shell>
  );
}
