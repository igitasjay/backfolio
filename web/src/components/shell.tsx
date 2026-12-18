"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStoredFlag } from "@/lib/client-state";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon?: IconName; count?: number; sub?: boolean };
export type NavSection = { title: string; items: NavItem[] };

const COLLAPSE_KEY = "defend.sidebar.collapsed";

/** Looks like a repo link or owner/repo, so search sends it to the analyser. */
function looksLikeRepo(q: string) {
  return /github\.com\//i.test(q) || /^[\w.-]+\/[\w.-]+$/.test(q);
}

/**
 * The app frame: top bar with search, a sidebar for the current context,
 * and the page inside one rounded panel. On narrow screens the sidebar
 * slides in from the left as a drawer.
 */
export function Shell({ nav, children }: { nav: NavSection[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useStoredFlag(COLLAPSE_KEY);
  // The drawer belongs to the page it was opened on, so moving to another page closes it.
  const [drawerFor, setDrawerFor] = useState<string | null>(null);
  const drawer = drawerFor === pathname;
  const setDrawer = (open: boolean) => setDrawerFor(open ? pathname : null);
  const [q, setQ] = useState("");
  const search = useRef<HTMLInputElement>(null);

  // "/" jumps to search, Escape closes the drawer.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") setDrawerFor(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleSidebar() {
    if (window.matchMedia("(max-width: 1024px)").matches) {
      setDrawer(!drawer);
      return;
    }
    setCollapsed(!collapsed);
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    if (looksLikeRepo(value)) router.push(`/analyse/?repo=${encodeURIComponent(value)}`);
    else router.push(`/?q=${encodeURIComponent(value)}`);
  }

  const isCurrent = (href: string) => pathname === href || pathname === href.replace(/\/$/, "");

  return (
    <div className={`${collapsed ? "collapsed" : ""} ${drawer ? "drawer-open" : ""}`}>
      <header className="topbar">
        <button type="button" className="icon-btn" onClick={toggleSidebar} aria-label="Toggle sidebar">
          <Icon name="menu" />
        </button>
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden>
            ›_
          </span>
          <span className="brand-name">defend</span>
        </Link>
        <form className="search-pill" role="search" onSubmit={onSearch}>
          <Icon name="search" />
          <input
            ref={search}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search developers or paste a repo…"
            aria-label="Search developers or paste a repo"
            autoComplete="off"
            spellCheck={false}
          />
          <span className="kbd" aria-hidden>
            /
          </span>
        </form>
        <div className="topbar-actions">
          <Link href="/analyse/" className="btn btn-strong">
            <Icon name="scan" />
            <span className="btn-label">Analyse a repo</span>
          </Link>
        </div>
      </header>

      <div className="shell">
        <nav className="sidebar" aria-label="Sidebar">
          {nav.map((section, i) => (
            <div key={section.title}>
              {i > 0 && <div className="side-gap" />}
              <div className="side-title">{section.title}</div>
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`side-item ${item.sub ? "side-sub" : ""}`}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                >
                  {item.icon && <Icon name={item.icon} />}
                  <span>{item.label}</span>
                  {item.count !== undefined && <span className="count">{item.count}</span>}
                </Link>
              ))}
            </div>
          ))}
          <div className="side-foot">
            <button type="button" className="side-item" onClick={toggleSidebar}>
              <Icon name="collapse" />
              <span>Collapse sidebar</span>
            </button>
          </div>
        </nav>
        <div className="scrim" onClick={() => setDrawer(false)} aria-hidden />
        <main className="main">
          <div className="panel">{children}</div>
        </main>
      </div>
    </div>
  );
}
