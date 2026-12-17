import Link from "next/link";
import { Foot, TopBar } from "@/components/chrome";

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main className="wrap page">
        <div className="big">404</div>
        <p className="label">Nothing here.</p>
        <Link href="/" className="btn" style={{ marginTop: 12 }}>
          leaderboard
        </Link>
      </main>
      <Foot />
    </>
  );
}
