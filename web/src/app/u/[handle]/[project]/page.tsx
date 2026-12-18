import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForkThreads } from "@/components/forks";
import { Icon } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Avatar } from "@/components/ui";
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
  return found ? { title: `${handle}/${found.project.name}` } : {};
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { handle, project: slug } = await params;
  const found = getProject(handle, slug);
  if (!found) notFound();
  const { dev, project } = found;

  const repo = project.repo;
  const isPublic = repo.visibility === "public";
  const codeBase = repo.visibility === "public" ? `${repo.url}/blob/${repo.branch}` : undefined;
  const done = answered(project.forks);
  const areas = AREAS.map((a) => ({ a, n: project.forks.filter((f) => f.area === a).length })).filter((x) => x.n > 0);

  return (
    <AppShell
      context={[{ label: dev.handle, href: `/u/${dev.handle}/` }, { label: project.name }]}
      tabs={[
        { href: `/u/${dev.handle}/${project.slug}/`, label: "Forks", icon: "fork", count: project.forks.length },
        ...(repo.visibility === "public" ? [{ href: repo.url, label: "Code", icon: "code" as const, external: true }] : []),
      ]}
    >
      <div className="title-row">
        <Avatar name={dev.name} rating={dev.rating} size={24} />
        <h1 className="name">{project.name}</h1>
        <span className="lbl">{isPublic ? "Public" : "Private"}</span>
        <div className="actions">
          {repo.visibility === "public" ? (
            <a className="btn btn-sm" href={repo.url} target="_blank" rel="noreferrer">
              <Icon name="code" /> View code
            </a>
          ) : (
            <span className="btn btn-sm" style={{ cursor: "default" }}>
              <Icon name="lock" /> Code is private
            </span>
          )}
        </div>
      </div>

      <div className="layout">
        <div>
          <ForkThreads forks={project.forks} codeBase={codeBase} author={dev} />
        </div>

        <aside className="aside">
          <div className="aside-section">
            <h2>About</h2>
            <p className="aside-about">{project.shape}</p>
            <div className="wrap">
              {project.stack.map((s) => (
                <span key={s} className="topic">
                  {s}
                </span>
              ))}
            </div>
            <div className="aside-line" style={{ marginTop: 16 }}>
              <Icon name="check" /> <strong>{done}</strong> of {project.forks.length} defended
            </div>
            <div className="aside-line">
              <Icon name={isPublic ? "globe" : "lock"} /> {isPublic ? "Public code" : "Private code"}
            </div>
            {repo.visibility === "public" && (
              <div className="aside-line">
                <Icon name="branch" /> <span className="mono">{repo.branch}</span>
              </div>
            )}
            <div className="aside-line">
              <Icon name="calendar" /> Analysed {project.analysedAt}
            </div>
          </div>
          <div className="aside-section">
            <h2>Areas</h2>
            {areas.map(({ a, n }) => (
              <div key={a} className="aside-line" style={{ justifyContent: "space-between", color: "var(--fg)" }}>
                <span>{a}</span>
                <span className="counter">{n}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
