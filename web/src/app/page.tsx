import { Board } from "@/components/board";
import { Foot, TopBar } from "@/components/chrome";
import { getDevs } from "@/lib/data";
import { allForks, answered } from "@/lib/rank";

export default function LeaderboardPage() {
  const devs = getDevs();
  const forks = devs.flatMap(allForks);
  const projects = devs.reduce((n, d) => n + d.projects.length, 0);

  return (
    <>
      <TopBar current="board" />
      <main className="wrap page">
        <div className="grid stats-row">
          <section className="panel">
            <div className="label">developers</div>
            <div className="big">{devs.length}</div>
          </section>
          <section className="panel">
            <div className="label">projects read</div>
            <div className="big">{projects}</div>
          </section>
          <section className="panel">
            <div className="label">forks found</div>
            <div className="big">{forks.length}</div>
          </section>
          <section className="panel">
            <div className="label">defended</div>
            <div className="big">{answered(forks)}</div>
          </section>
        </div>
        <Board devs={devs} />
      </main>
      <Foot />
    </>
  );
}
