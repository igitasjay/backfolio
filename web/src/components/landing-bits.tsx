"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icons";

/** The hero's call bar: paste a repo, land on the analyser already reading it. */
export function RepoCallBar() {
  const router = useRouter();
  const [repo, setRepo] = useState("");
  return (
    <form
      className="lp-callbar"
      onSubmit={(e) => {
        e.preventDefault();
        const value = repo.trim();
        router.push(value ? `/analyse/?repo=${encodeURIComponent(value)}` : "/analyse/");
      }}
    >
      <input
        value={repo}
        onChange={(e) => setRepo(e.target.value)}
        placeholder="Paste a GitHub repo"
        aria-label="GitHub repo to analyse"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <button type="submit" aria-label="Analyse">
        <Icon name="arrowRight" />
      </button>
    </form>
  );
}
