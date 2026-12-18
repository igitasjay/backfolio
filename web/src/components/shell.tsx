"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";

export type Crumb = { label: string; href?: string };
export type Tab = { href: string; label: string; icon?: IconName; count?: number; external?: boolean };

/** Looks like a repo link or owner/repo, so search sends it to the analyser. */
function looksLikeRepo(q: string) {
  return /github\.com\//i.test(q) || /^[\w.-]+\/[\w.-]+$/.test(q);
}

/**
 * App frame: header bar with the logo, where you are, and search; optional
 * underline tabs; the page; a quiet footer.
 */
export function AppShell({
  context,
  tabs,
  width = "lg",
  children,
}: {
  context: Crumb[];
  tabs?: Tab[];
  width?: "lg" | "md" | "sm";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const search = useRef<HTMLInputElement>(null);

  // "/" jumps to search, like most code hosts.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    if (looksLikeRepo(value)) router.push(`/analyse/?repo=${encodeURIComponent(value)}`);
    else router.push(`/leaderboard/?q=${encodeURIComponent(value)}`);
  }

  const containerClass = `container ${width === "md" ? "container-md" : width === "sm" ? "container-sm" : ""}`;

  return (
    <>
      <header className="header">
        <div className="header-bar">
          <Link href="/" className="logo" aria-label="Backfolio home">
            ›_
          </Link>
          <nav className="context" aria-label="Breadcrumb">
            {context.map((c, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="sep">/</span>}
                {c.href && i < context.length - 1 ? (
                  <Link href={c.href}>{c.label}</Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </Fragment>
            ))}
          </nav>
          <form className="header-search" role="search" onSubmit={onSearch}>
            <Icon name="search" />
            <input
              ref={search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search people or paste a repo"
              aria-label="Search people or paste a repo"
              autoComplete="off"
              spellCheck={false}
            />
            <span className="kbd" aria-hidden>
              /
            </span>
          </form>
          <div className="header-actions">
            <Link href="/leaderboard/" className="btn btn-icon" aria-label="Leaderboard" title="Leaderboard">
              <Icon name="trophy" />
            </Link>
            <Link href="/analyse/" className="btn">
              <Icon name="scan" />
              <span className="hide-sm">Analyse a repo</span>
            </Link>
          </div>
        </div>
        {tabs && tabs.length > 0 && (
          <nav className="unav" aria-label="Sections">
            {tabs.map((t) => {
              const current = !t.external && (pathname === t.href || pathname === t.href.replace(/\/$/, ""));
              const inner = (
                <span className="inner">
                  {t.icon && <Icon name={t.icon} />}
                  {t.label}
                  {t.count !== undefined && <span className="counter">{t.count}</span>}
                  {t.external && <Icon name="external" />}
                </span>
              );
              return t.external ? (
                <a key={t.href} href={t.href} target="_blank" rel="noreferrer">
                  {inner}
                </a>
              ) : (
                <Link key={t.href} href={t.href} aria-current={current ? "page" : undefined}>
                  {inner}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      <main className={containerClass}>{children}</main>
      <footer className="footer">
        <span className="logo" aria-hidden>
          ›_
        </span>
        <span>© 2026 Backfolio · sample data</span>
        <Link href="/leaderboard/">Leaderboard</Link>
        <Link href="/analyse/">Analyse a repo</Link>
        <Link href="/">About</Link>
      </footer>
    </>
  );
}
