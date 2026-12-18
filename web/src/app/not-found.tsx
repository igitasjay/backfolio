import Link from "next/link";
import { AppShell } from "@/components/shell";

export default function NotFound() {
  return (
    <AppShell context={[{ label: "Not found" }]} width="sm">
      <div className="blankslate" style={{ paddingTop: 64 }}>
        <p className="big-num" style={{ color: "var(--fg)" }}>404</p>
        <p style={{ margin: "8px 0 16px" }}>This page isn&apos;t here.</p>
        <Link href="/leaderboard/" className="btn">
          Go to the leaderboard
        </Link>
      </div>
    </AppShell>
  );
}
