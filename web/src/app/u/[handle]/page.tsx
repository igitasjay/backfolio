import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { profileNav } from "@/components/nav";
import { Shell } from "@/components/shell";
import { Avatar, Crumbs, monthYear, Sparkline, stackColor, TierLabel } from "@/components/ui";
import { getDev, getDevs } from "@/lib/data";
import { allForks, answered, stackShare, standing, tierFor } from "@/lib/rank";

type Params = { handle: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getDevs().map((d) => ({ handle: d.handle }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const dev = getDev((await params).handle);
  return dev ? { title: `${dev.name} (@${dev.handle})` } : {};
}

export default async function ProfilePage({ params }: { params: Promise<Params> }) {
  const dev = getDev((await params).handle);
  if (!dev) notFound();

  const tier = tierFor(dev.rating);
  const { rank, top } = standing(getDevs(), dev.handle);
  const forks = allForks(dev);
  const done = answered(forks);
  const peak = Math.max(...dev.history);
  const stack = stackShare(dev.projects);
  const publicCount = dev.projects.filter((p) => p.repo.visibility === "public").length;
  const badge = `[![defend](https://defend.example/badge/${dev.handle}.svg)](https://defend.example/u/${dev.handle})`;

  return (
    <Shell nav={profileNav(dev)}>
      <Crumbs items={[{ label: "Leaderboard", href: "/" }, { label: dev.name }]} />

      <div className="profile-head">
        <Avatar name={dev.name} rating={dev.rating} size={88} />
        <div>
          <h1 className="profile-name">{dev.name}</h1>
          <div className="profile-handle">@{dev.handle}</div>
          <div className="wrap-row" style={{ marginTop: 8 }}>
            <TierLabel rating={dev.rating} />
            {dev.hireable && (
              <span className="badge badge-ok">
                <Icon name="check" /> Hireable
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="cols">
        <div>
          <section className="card">
            <div className="card-head">
              <span>Rating</span>
              <span className="muted small" style={{ fontWeight: 400 }}>
                peak {peak}
              </span>
            </div>
            <div className="card-body" style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <div className="big-num" style={{ color: tier.color }}>
                  {dev.rating}
                </div>
                <div className="muted small">
                  #{rank} of {getDevs().length} · top {top}%
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <Sparkline points={dev.history} color={tier.color} />
              </div>
            </div>
            <div className="stat-grid">
              <div>
                <span className="muted small">Projects</span>
                <strong>{dev.projects.length}</strong>
              </div>
              <div>
                <span className="muted small">Forks found</span>
                <strong>{forks.length}</strong>
              </div>
              <div>
                <span className="muted small">Defended</span>
                <strong>
                  {done}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    {" "}
                    / {forks.length}
                  </span>
                </strong>
              </div>
              <div>
                <span className="muted small">Public code</span>
                <strong>
                  {publicCount}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    {" "}
                    / {dev.projects.length}
                  </span>
                </strong>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <span>
                Projects <span className="count-pill">{dev.projects.length}</span>
              </span>
            </div>
            <ul className="list">
              {dev.projects.map((p) => {
                const d = answered(p.forks);
                const open = p.forks.length - d;
                return (
                  <li key={p.slug}>
                    <Link href={`/u/${dev.handle}/${p.slug}/`} className="list-row">
                      <Avatar name={p.name} size={36} square />
                      <div className="list-main">
                        <div className="list-title row" style={{ gap: 6 }}>
                          {p.name}
                          <Icon
                            name={p.repo.visibility === "public" ? "globe" : "lock"}
                            label={p.repo.visibility === "public" ? "Public" : "Private"}
                          />
                        </div>
                        <div className="list-meta">{p.shape}</div>
                        <div className="wrap-row">
                          {p.stack.map((s) => (
                            <span key={s} className="badge">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="list-side">
                        <span className="small muted">
                          <strong style={{ color: "var(--text)" }}>{p.forks.length}</strong> forks
                        </span>
                        {open === 0 ? (
                          <span className="badge badge-ok">
                            <Icon name="check" /> All defended
                          </span>
                        ) : (
                          <span className="badge">{open} open</span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="aside">
          <div>
            <h3>Info</h3>
            <div className="aside-line">
              <Icon name="location" /> {dev.country}
            </div>
            <div className="aside-line">
              <Icon name="calendar" /> Member since {monthYear(dev.joined)}
            </div>
            <div className="aside-line">
              <Icon name="rank" /> Rank #{rank}
            </div>
            <div className="aside-line">
              <Icon name="briefcase" /> {dev.hireable ? "Open to work" : "Not looking"}
            </div>
          </div>
          <hr className="aside-rule" />
          <div>
            <h3>Stack</h3>
            <div className="lang-bar" aria-hidden>
              {stack.map((s) => (
                <span key={s.name} style={{ flex: s.share, background: stackColor(s.name) }} />
              ))}
            </div>
            <div className="lang-legend">
              {stack.map((s) => (
                <span key={s.name}>
                  <span className="dot" style={{ background: stackColor(s.name) }} />
                  {s.name} {Math.round(s.share * 100)}%
                </span>
              ))}
            </div>
          </div>
          <hr className="aside-rule" />
          <div>
            <h3>README badge</h3>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG, nothing to optimise */}
            <img src={`/badge/${dev.handle}.svg`} alt={`defend rating ${dev.rating}`} height={20} style={{ display: "block", margin: "6px 0 8px" }} />
            <code className="snippet">{badge}</code>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
