import Link from "next/link";
import { Shell } from "@/components/shell";
import { exploreNav } from "@/components/ui";
import { getDevs } from "@/lib/data";

export default function NotFound() {
  return (
    <Shell nav={exploreNav(getDevs().length)}>
      <div className="empty" style={{ paddingTop: 80 }}>
        <div className="page-title">404</div>
        <p>Page not found.</p>
        <Link href="/" className="btn">
          Back to the leaderboard
        </Link>
      </div>
    </Shell>
  );
}
