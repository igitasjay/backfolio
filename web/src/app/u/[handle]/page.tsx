import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Foot, Handle, Sparkline, stackColor, TopBar } from "@/components/chrome";
import { getDev, getDevs } from "@/lib/data";
import { allForks, answered, stackShare, standing, tierFor } from "@/lib/rank";

type Params = { handle: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getDevs().map((d) => ({ handle: d.handle }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const dev = getDev((await params).handle);
  return dev ? { title: `${dev.handle} · ${dev.rating}` } : {};
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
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
  const badge = `[![defend](https://defend.example/badge/${dev.handle}.svg)](https://defend.example/u/${dev.handle})`;

  return (
    <>
      <TopBar />
      <main className="wrap page">
        <div className="grid profile-top">
          <section className="panel who-block">
            <div className="avatar" style={{ color: tier.color }} aria-hidden>
              {initials(dev.name)}
            </div>
            <div>
              <Handle handle={dev.handle} rating={dev.rating} className="handle" />
              <div className="label">
                {dev.name} · {dev.country}
              </div>
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className="tag" style={{ color: tier.color }}>
                  {tier.name.toLowerCase()}
                </span>
                {dev.hireable && <span className="tag tag-hire">hireable</span>}
                <span className="tag">joined {dev.joined.slice(0, 7)}</span>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="label">rating</div>
            <div className="big" style={{ color: tier.color }}>
              {dev.rating}
            </div>
            <div className="label" style={{ marginTop: 6 }}>
              peak {peak}
            </div>
            <Sparkline points={dev.history} color={tier.color} />
          </section>

          <section className="panel">
            <div className="label">global rank</div>
            <div className="big">#{rank}</div>
            <div className="label" style={{ marginTop: 6 }}>
              top {top}%
            </div>
          </section>
        </div>

        <div className="grid stats-row" style={{ marginTop: 12 }}>
          <section className="panel">
            <div className="label">projects</div>
            <div className="mid">{dev.projects.length}</div>
          </section>
          <section className="panel">
            <div className="label">forks found</div>
            <div className="mid">{forks.length}</div>
          </section>
          <section className="panel">
            <div className="label">defended</div>
            <div className="mid">
              {done}
              <span className="label"> / {forks.length}</span>
            </div>
          </section>
          <section className="panel">
            <div className="label">public code</div>
            <div className="mid">
              {dev.projects.filter((p) => p.repo.visibility === "public").length}
              <span className="label"> / {dev.projects.length}</span>
            </div>
          </section>
        </div>

        <section className="panel" style={{ marginTop: 12 }}>
          <div className="label">stack</div>
          <div className="stack-bar" aria-hidden>
            {stack.map((s) => (
              <span key={s.name} style={{ flex: s.share, background: stackColor(s.name) }} />
            ))}
          </div>
          <div className="stack-legend">
            {stack.map((s) => (
              <span key={s.name}>
                <span className="dot" style={{ background: stackColor(s.name) }} />
                {s.name} {Math.round(s.share * 100)}%
              </span>
            ))}
          </div>
        </section>

        <h2 className="area-name" style={{ marginTop: 28 }}>
          projects
        </h2>
        <div className="grid projects">
          {dev.projects.map((p) => {
            const d = answered(p.forks);
            return (
              <Link key={p.slug} href={`/u/${dev.handle}/${p.slug}/`} className="panel project-card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <span className="name">{p.name}</span>
                  <span className="tag">{p.repo.visibility}</span>
                </div>
                <div className="label" style={{ marginTop: 4 }}>
                  {p.shape}
                </div>
                <div style={{ marginTop: 14, display: "flex", gap: 18 }}>
                  <span>
                    <span className="mid">{p.forks.length}</span> <span className="label">forks</span>
                  </span>
                  <span>
                    <span className="mid">{d}</span> <span className="label">defended</span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <section className="panel" style={{ marginTop: 28 }}>
          <div className="label">badge for your README</div>
          <div style={{ marginTop: 10 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG, nothing to optimise */}
            <img src={`/badge/${dev.handle}.svg`} alt={`defend rating ${dev.rating}`} height={20} />
          </div>
          <code className="badge-code">{badge}</code>
        </section>
      </main>
      <Foot />
    </>
  );
}
