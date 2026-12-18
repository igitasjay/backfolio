import Link from "next/link";
import { Icon } from "@/components/icons";
import { RepoCallBar } from "@/components/landing-bits";
import { Pixels } from "@/components/pixels";
import { initials } from "@/components/ui";
import { getDevs } from "@/lib/data";
import { leaderboard, tierFor } from "@/lib/rank";
import "./landing.css";

// The analyser's own limits (see ../server/src): shown as facts, not promises.
const FACTS = [
  { label: "Areas", big: "7", text: "Data, consistency, API, reliability, scale, security, ops." },
  { label: "Files read", big: "40", text: "The most per repo, picked by what they hold." },
  { label: "Forks", big: "14", text: "The most per repo. Each one on a real line." },
  { label: "Reasons shown", big: "0", text: "For any score. Ever." },
];

export default function LandingPage() {
  const board = leaderboard(getDevs());
  const top = board[0];
  const ada = board.find((d) => d.handle === "adaeze") ?? top;
  const project = ada?.projects[0];
  const fork = project?.forks.find((f) => f.answer && f.at) ?? project?.forks[0];

  return (
    <div className="lp">
      <nav className="lp-nav" aria-label="Main">
        <div className="lp-wrap">
          <Link href="/" className="lp-logo">
            <span className="mark" aria-hidden>
              ›_
            </span>
            defend
          </Link>
          <div className="lp-links">
            <Link href="/leaderboard/">Leaderboard</Link>
            <a href="#how">How it works</a>
            {ada && <Link href={`/u/${ada.handle}/`}>Example profile</Link>}
          </div>
          <div className="lp-nav-end">
            <Link href="/leaderboard/" className="lp-text">
              Leaderboard
            </Link>
            <Link href="/analyse/" className="lp-btn lp-btn-dark">
              Analyse a repo
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="lp-dark lp-hero">
        <div className="lp-cols" aria-hidden />
        <div className="lp-wrap">
          <h1>
            Ship the code.
            <br />
            Defend the choices.
          </h1>
          <p className="lp-sub">We read your backend, pin every trade-off to a line, and you say why.</p>
          <RepoCallBar />
          <div className="lp-hero-tiles">
            {top && (
              <Link href={`/u/${top.handle}/`} className="lp-tile lp-tile-a">
                <span className="lp-mono">#1 on the board</span>
                <strong>
                  @{top.handle} · {top.rating}
                </strong>
              </Link>
            )}
            {ada && project && fork && (
              <Link href={`/u/${ada.handle}/${project.slug}/`} className="lp-tile lp-tile-b">
                <span className="lp-mono">Just defended</span>
                <strong>
                  {fork.topic}: {fork.chosen}
                </strong>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* What you get */}
      <section className="lp-light">
        <Pixels cols={14} rows={9} seed={3} color="#ffffff" style={{ right: 0, top: 40 }} />
        <Pixels cols={8} rows={6} seed={7} from="left" color="#e4e2e8" style={{ left: 0, bottom: 0 }} />
        <div className="lp-wrap lp-section">
          <h2 className="lp-h2">
            Trade-offs in.
            <br />
            Scores out.
          </h2>
          <div className="lp-cards">
            <article className="lp-card">
              <div className="lp-media">
                {fork && ada && (
                  <div className="mock">
                    <div className="mock-head">
                      {fork.at ? `${fork.at.file}:${fork.at.line}` : project?.name}
                      <span className="tagx">{fork.area}</span>
                    </div>
                    <div className="mock-code">
                      <div className="hunk">
                        <span>…</span>
                        <span>@@ {fork.topic} @@</span>
                      </div>
                      <div className="pick">
                        <span>{fork.at?.line}</span>
                        <span>chosen {fork.chosen}</span>
                      </div>
                      <div className="pass">
                        <span />
                        <span>over&nbsp;&nbsp; {fork.over}</span>
                      </div>
                    </div>
                    <div className="mock-note">
                      <span className="mock-av" style={{ background: tierFor(ada.rating).color }}>
                        {initials(ada.name)}
                      </span>
                      <span>
                        <strong>{ada.handle}</strong> <span style={{ color: "#8d879b" }}>defended this</span>
                        <br />
                        {fork.answer && fork.answer.length > 120 ? `${fork.answer.slice(0, 117)}…` : fork.answer}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div className="lp-card-body">
                <span className="lp-mono">[ The read ]</span>
                <h3>Every fork, pinned to a line</h3>
                <p>What the code chose, and what it passed on. Nothing else. No hints, no grades.</p>
                <Link href="/analyse/" className="lp-link-arrow">
                  Analyse a repo <Icon name="chevronRight" />
                </Link>
              </div>
            </article>

            <article className="lp-card">
              <div className="lp-media">
                <div className="mock">
                  <div className="mock-head">leaderboard</div>
                  {board.slice(0, 4).map((d, i) => (
                    <div key={d.handle} className="mock-row">
                      <span className="n">{i + 1}</span>
                      <span className="mock-av" style={{ background: tierFor(d.rating).color }}>
                        {initials(d.name)}
                      </span>
                      <span>@{d.handle}</span>
                      <span className="r" style={{ color: tierFor(d.rating).color }}>
                        {d.rating}
                      </span>
                      <span className="mock-hidden" title="Reasons are never shown">
                        why: ••••
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lp-card-body">
                <span className="lp-mono">[ The board ]</span>
                <h3>A score with no reasons</h3>
                <p>Your rating moves with your answers. What moved it stays hidden.</p>
                <Link href="/leaderboard/" className="lp-link-arrow">
                  See the leaderboard <Icon name="chevronRight" />
                </Link>
              </div>
            </article>

            <article className="lp-card lp-wide">
              <div className="lp-media">
                <div className="mock">
                  <div className="mock-head">
                    <span style={{ color: "#57d38c" }}>●</span> All steps passed
                  </div>
                  {[
                    ["Find repo", ""],
                    ["Pin commit", "05bc90c"],
                    ["Pick files", "36"],
                    ["Read code", "36 files"],
                  ].map(([name, d]) => (
                    <div key={name} className="mock-check">
                      <Icon name="check" className="icon ok" />
                      <span>{name}</span>
                      <span className="d">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lp-card-body">
                <span className="lp-mono">[ Public answers ]</span>
                <h3>Your reasons sit next to the code</h3>
                <p>
                  Read at a pinned commit, so lines never drift. Anyone hiring can open the line and read why you chose it.
                </p>
                {ada && (
                  <Link href={`/u/${ada.handle}/`} className="lp-link-arrow">
                    See a profile <Icon name="chevronRight" />
                  </Link>
                )}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-dark" id="how">
        <div className="lp-cols" aria-hidden />
        <div className="lp-wrap lp-section">
          <h2 className="lp-h2">How it works</h2>
          <p className="lp-lead" style={{ color: "var(--muted-d)" }}>
            Three steps. The third is the hard one.
          </p>
          <div className="lp-steps">
            {[
              ["01", "var(--ember)", "Paste a repo", "Any public GitHub repo with a backend in it.", "/analyse/"],
              ["02", "var(--plum)", "Get your forks", "Up to 14 trade-offs, each with the option it passed on.", "/analyse/"],
              ["03", "var(--violet)", "Defend them", "Say why, in your own words. Answers are public.", "/leaderboard/"],
            ].map(([n, c, title, text, href]) => (
              <Link key={n} href={href!} className="lp-step">
                <span className="num" style={{ color: c }}>
                  {n}
                </span>
                <Icon name="arrowRight" className="go" />
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            ))}
          </div>

          <h2 className="lp-h2" style={{ marginTop: 120 }}>
            Built to examine,
            <br />
            not to teach.
          </h2>
          <div className="lp-stats">
            {FACTS.map((f, i) => (
              <div key={f.label} className={`lp-stat ${i % 3 === 0 ? "lp-stat-lit" : ""}`}>
                <span className="lp-mono">[ {f.label} ]</span>
                <span className="big">{f.big}</span>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Close */}
      <section className="lp-close">
        <Pixels cols={10} rows={5} seed={11} color="#efeef2" style={{ right: 0, bottom: 0 }} />
        <Pixels cols={10} rows={5} seed={5} from="left" color="#efeef2" style={{ left: 0, top: 0 }} />
        <div className="lp-wrap" style={{ position: "relative" }}>
          <span className="lp-mono">{"// Your move"}</span>
          <h2>Defend yours.</h2>
          <div className="row-c">
            <Link href="/analyse/" className="lp-btn lp-btn-dark">
              Analyse a repo
            </Link>
            <Link href="/leaderboard/" className="lp-link-arrow">
              See the leaderboard <Icon name="chevronRight" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <span className="lp-logo" style={{ color: "#fff" }}>
            <span className="mark" aria-hidden>
              ›_
            </span>
            defend
          </span>
          <Link href="/leaderboard/">Leaderboard</Link>
          <Link href="/analyse/">Analyse a repo</Link>
          <span>© 2026 · sample data</span>
        </div>
      </footer>
    </div>
  );
}
