import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Foot, Handle, TopBar } from "@/components/chrome";
import { ForkSheet } from "@/components/forks";
import { getDevs, getProject } from "@/lib/data";
import { answered } from "@/lib/rank";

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

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { handle, project: slug } = await params;
  const found = getProject(handle, slug);
  if (!found) notFound();
  const { dev, project } = found;

  const codeBase =
    project.repo.visibility === "public" ? `${project.repo.url}/blob/${project.repo.branch}` : undefined;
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

        <ForkSheet forks={project.forks} codeBase={codeBase} />
      </main>
      <Foot />
    </>
  );
}
