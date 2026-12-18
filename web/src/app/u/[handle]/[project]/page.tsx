import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForkThreads } from "@/components/forks";
import { Icon } from "@/components/icons";
import { profileNav } from "@/components/nav";
import { Shell } from "@/components/shell";
import { Avatar, Crumbs } from "@/components/ui";
import { getDevs, getProject } from "@/lib/data";
import { answered } from "@/lib/rank";
import { AREAS } from "@/lib/types";

type Params = { handle: string; project: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getDevs().flatMap((d) => d.projects.map((p) => ({ handle: d.handle, project: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { handle, project } = await params;
  const found = getProject(handle, project);
  return found ? { title: `${found.project.name} · @${handle}` } : {};
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { handle, project: slug } = await params;
  const found = getProject(handle, slug);
  if (!found) notFound();
  const { dev, project } = found;

  const isPublic = project.repo.visibility === "public";
  const codeBase = project.repo.visibility === "public" ? `${project.repo.url}/blob/${project.repo.branch}` : undefined;
  const done = answered(project.forks);
  const areas = AREAS.map((a) => ({ a, n: project.forks.filter((f) => f.area === a).length })).filter((x) => x.n > 0);

  return (
    <Shell nav={profileNav(dev)}>
      <Crumbs items={[{ label: dev.name, href: `/u/${dev.handle}/` }, { label: project.name }]} />

      <div className="page-head">
        <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
          <Avatar name={project.name} size={48} square />
          <div>
            <h1 className="page-title row" style={{ gap: 8 }}>
              {project.name}
              <Icon name={isPublic ? "globe" : "lock"} label={isPublic ? "Public" : "Private"} />
            </h1>
            <p className="page-sub" style={{ marginTop: 0 }}>
              {project.shape}
            </p>
          </div>
        </div>
        {project.repo.visibility === "public" ? (
          <a className="btn" href={project.repo.url} target="_blank" rel="noreferrer">
            <Icon name="code" /> View code <Icon name="external" />
          </a>
        ) : (
          <span className="badge">
            <Icon name="lock" /> Private repo · code not shown
          </span>
        )}
      </div>

      <div className="cols cols-main-first">
        <div>
          <ForkThreads forks={project.forks} codeBase={codeBase} author={dev} />
        </div>
        <aside className="aside">
          <div>
            <h3>Defended</h3>
            <div className="big-num" style={{ fontSize: 24, lineHeight: "32px" }}>
              {done} <span className="muted" style={{ fontSize: 16, fontWeight: 400 }}>of {project.forks.length}</span>
            </div>
          </div>
          <hr className="aside-rule" />
          <div>
            <h3>Repository</h3>
            <div className="aside-line">
              <Icon name={isPublic ? "globe" : "lock"} /> {isPublic ? "Public" : "Private"}
            </div>
            {project.repo.visibility === "public" && (
              <div className="aside-line">
                <Icon name="branch" /> <span className="mono">{project.repo.branch}</span>
              </div>
            )}
            <div className="aside-line">
              <Icon name="calendar" /> Analysed {project.analysedAt}
            </div>
          </div>
          <hr className="aside-rule" />
          <div>
            <h3>Stack</h3>
            <div className="wrap-row">
              {project.stack.map((s) => (
                <span key={s} className="badge">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <hr className="aside-rule" />
          <div>
            <h3>Areas</h3>
            {areas.map(({ a, n }) => (
              <div key={a} className="aside-line" style={{ justifyContent: "space-between" }}>
                <span>{a}</span>
                <span className="count-pill">{n}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </Shell>
  );
}
