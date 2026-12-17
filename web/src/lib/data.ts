import { SAMPLE_DEVS } from "./sample";
import type { Dev, Project } from "./types";

// The one place pages read developers from. Swaps to the API once it exists.

export function getDevs(): Dev[] {
  return SAMPLE_DEVS;
}

export function getDev(handle: string): Dev | undefined {
  return SAMPLE_DEVS.find((d) => d.handle === handle);
}

export function getProject(handle: string, slug: string): { dev: Dev; project: Project } | undefined {
  const dev = getDev(handle);
  const project = dev?.projects.find((p) => p.slug === slug);
  return dev && project ? { dev, project } : undefined;
}
