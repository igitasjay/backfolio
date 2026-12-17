import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Foot, Handle, TopBar } from "@/components/chrome";
import { getDevs, getProject } from "@/lib/data";
import { answered } from "@/lib/rank";
import { AREAS, type Fork, type Project } from "@/lib/types";

type Params = { handle: string; project: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getDevs().flatMap((d) => d.projects.map((p) => ({ handle: d.handle, project: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { handle, project } = await params;
  const found = getProject(handle, project);
  return found ? { title: `${found.project.name} · ${handle}` } : {};
}

function codeLink(project: Project, fork: Fork): string | undefined {
  if (project.repo.visibility !== "public" || !fork.at) return undefined;
  return `${project.repo.url}/blob/${project.repo.branch}/${fork.at.file}#L${fork.at.line}`;
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { handle, project: slug } = await params;
  const found = getProject(handle, slug);
  if (!found) notFound();
  const { dev, project } = found;

  const groups = AREAS.map((area) => ({ area, forks: project.forks.filter((f) => f.area === area) })).filter(
    (g) => g.forks.length > 0,
  );
  const done = answered(project.forks);

  return (
    <>
      <TopBar />
      <main className="wrap page">
        <div className="crumbs">
          <Link href={`/u/${dev.handle}/`}>
            <Handle handle={dev.handle} rating={dev.rating} />
          </Link>
          <span>/</span>
          {project.name}
        </div>

        <div className="sheet-head">
          <div>
            <div className="handle">{project.name}</div>
            <div className="label">{project.shape}</div>
            <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
              {project.stack.map((s) => (
                <span key={s} className="tag">
                  {s}
                </span>
              ))}
              <span className="tag">analysed {project.analysedAt}</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <span>
              <span className="mid">{done}</span>
              <span className="label"> / {project.forks.length} defended</span>
            </span>
            {project.repo.visibility === "public" ? (
              <a className="btn btn-accent" href={project.repo.url} target="_blank" rel="noreferrer">
                view code ↗
              </a>
            ) : (
              <span className="tag">private repo · code not shown</span>
            )}
          </div>
        </div>

        {groups.map(({ area, forks }) => (
          <section key={area} className="area" aria-labelledby={`area-${area}`}>
            <h2 className="area-name" id={`area-${area}`}>
              {area.toLowerCase()}
            </h2>
            {forks.map((f) => {
              const href = codeLink(project, f);
              const where = f.at ? `${f.at.file}:${f.at.line}` : undefined;
              return (
                <article key={f.id} className="fork">
                  <div className="fork-line">
                    <span className="fork-topic">{f.topic}</span>
                    <span className="fork-choice">
                      {f.chosen}
                      <span className="sep" aria-label="over">
                        ›
                      </span>
                      <span className="over">{f.over}</span>
                    </span>
                    {href ? (
                      <a className="fork-at" href={href} target="_blank" rel="noreferrer">
                        {where}
                      </a>
                    ) : (
                      <span className="fork-at">{where}</span>
                    )}
                  </div>
                  {f.answer ? (
                    <p className="fork-answer">{f.answer}</p>
                  ) : (
                    <p className="fork-open">— not defended yet</p>
                  )}
                </article>
              );
            })}
          </section>
        ))}
      </main>
      <Foot />
    </>
  );
}
