import { getDevs } from "@/lib/data";
import type { Dev } from "@/lib/types";
import type { NavSection } from "./shell";
import { exploreNav } from "./ui";

/** Sidebar for a developer's pages: their profile, each project, then Explore. */
export function profileNav(dev: Dev): NavSection[] {
  return [
    {
      title: `@${dev.handle}`,
      items: [
        { href: `/u/${dev.handle}/`, label: "Overview", icon: "user" },
        ...dev.projects.map((p) => ({
          href: `/u/${dev.handle}/${p.slug}/`,
          label: p.name,
          icon: "project" as const,
          count: p.forks.length,
        })),
      ],
    },
    ...exploreNav(getDevs().length),
  ];
}
