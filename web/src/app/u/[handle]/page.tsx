import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Avatar, monthYear, Sparkline, stackColor, TierTag } from "@/components/ui";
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

  const devs = getDevs();
  const tier = tierFor(dev.rating);
  const { rank, top } = standing(devs, dev.handle);
  const forks = allForks(dev);
  const done = answered(forks);
  const peak = Math.max(...dev.history);
  const stack = stackShare(dev.projects);
  const publicCount = dev.projects.filter((p) => p.repo.visibility === "public").length;
  const badge = `[![backfolio](https://backfolio.pages.dev/badge/${dev.handle}.svg)](https://backfolio.pages.dev/u/${dev.handle}/)`;

  return (
    <AppShell
      context={[{ label: dev.handle }]}
      tabs={[
        { href: `/u/${dev.handle}/`, label: "Overview", icon: "user" },
        ...dev.projects.map((p) => ({
          href: `/u/${dev.handle}/${p.slug}/`,
          label: p.name,
          icon: "repo" as const,
          count: p.forks.length,
        })),
      ]}
    >
      <div className="layout layout-profile">
        {/* Left column: who they are */}
        <aside className="vcard">
          <Avatar name={dev.name} rating={dev.rating} size={296} className="vcard-avatar" />
          <div className="vcard-names">
            <h1 className="vcard-name">{dev.name}</h1>
            <div className="vcard-handle">{dev.handle}</div>
          </div>
          <div className="vcard-rest">
            {dev.hireable ? (
              <div className="btn btn-block" style={{ cursor: "default" }}>
                <Icon name="briefcase" /> Open to work
              </div>
            ) : null}
            <div className="aside-line">
              <TierTag rating={dev.rating} />
              <span>
                <strong>{dev.rating}</strong> · #{rank} of {devs.length}
              </span>
            </div>
            <div className="aside-line">
              <Icon name="location" /> {dev.country}
            </div>
            <div className="aside-line">
              <Icon name="calendar" /> Joined {monthYear(dev.joined)}
            </div>

            <div className="aside-section" style={{ marginTop: 16 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Stack</h2>
              <div className="lang-bar" aria-hidden>
                {stack.map((s) => (
                  <span key={s.name} style={{ flex: s.share, background: stackColor(s.name) }} />
                ))}
              </div>
              <div className="lang-legend">
                {stack.map((s) => (
                  <span key={s.name}>
                    <span className="dot" style={{ background: stackColor(s.name) }} />
                    {s.name} <span className="pct">{Math.round(s.share * 100)}%</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="aside-section">
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>README badge</h2>
              {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG, nothing to optimise */}
              <img
                src={`/badge/${dev.handle}.svg`}
                alt={`backfolio rating ${dev.rating}`}
                height={20}
                style={{ display: "block", marginBottom: 8 }}
              />
              <code className="snippet">{badge}</code>
            </div>
          </div>
        </aside>

        {/* Right column: what they built and how it's going */}
        <div>
          <h2 className="section-title">Projects</h2>
          <div className="pinned">
            {dev.projects.map((p) => {
              const d = answered(p.forks);
              const isPublic = p.repo.visibility === "public";
              return (
                <div key={p.slug} className="pin">
                  <div className="row">
                    <Icon name="repo" className="icon muted" />
                    <Link href={`/u/${dev.handle}/${p.slug}/`} style={{ fontWeight: 600 }}>
                      {p.name}
                    </Link>
                    <span className="lbl">{isPublic ? "Public" : "Private"}</span>
                  </div>
                  <p className="pin-desc">{p.shape}</p>
                  <div className="pin-meta">
                    {p.stack[0] && (
                      <span>
                        <span className="dot" style={{ background: stackColor(p.stack[0]) }} /> {p.stack[0]}
                      </span>
                    )}
                    <span title="Forks found">
                      <Icon name="fork" /> {p.forks.length}
                    </span>
                    <span title="Defended">
                      <Icon name="check" /> {d} defended
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <h2 className="section-title" style={{ marginTop: 24 }}>
            Rating over time
          </h2>
          <div className="box">
            <div className="box-body">
              <div className="row" style={{ alignItems: "baseline", flexWrap: "wrap", gap: "4px 12px", marginBottom: 8 }}>
                <span className="big-num" style={{ color: tier.color }}>
                  {dev.rating}
                </span>
                <span className="muted">
                  top {top}% · peak {peak}
                </span>
              </div>
              <Sparkline points={dev.history} color={tier.color} />
            </div>
            <div className="stats">
              <div>
                <span className="small muted">Projects</span>
                <strong>{dev.projects.length}</strong>
              </div>
              <div>
                <span className="small muted">Forks found</span>
                <strong>{forks.length}</strong>
              </div>
              <div>
                <span className="small muted">Defended</span>
                <strong>
                  {done}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    /{forks.length}
                  </span>
                </strong>
              </div>
              <div>
                <span className="small muted">Public code</span>
                <strong>
                  {publicCount}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    /{dev.projects.length}
                  </span>
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
