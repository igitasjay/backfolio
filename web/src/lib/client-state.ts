"use client";

import { useCallback, useSyncExternalStore } from "react";

// Small external stores, read the React way: the server snapshot is the
// default, the browser fills in the real value after hydration.

const noop = () => () => {};

/** One query parameter from the address bar, read once the page is in the browser. */
export function useQueryParam(name: string): string {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get(name) ?? "",
    () => "",
  );
}

const STORAGE_EVENT = "backfolio:storage";

/** A boolean kept in localStorage. Private windows and blocked storage fall back to `fallback`. */
export function useStoredFlag(key: string, fallback = false): [boolean, (v: boolean) => void] {
  const value = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener(STORAGE_EVENT, onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(STORAGE_EVENT, onChange);
      };
    },
    () => {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v === "1";
      } catch {
        return fallback;
      }
    },
    () => fallback,
  );
  const set = useCallback(
    (v: boolean) => {
      try {
        localStorage.setItem(key, v ? "1" : "0");
      } catch {}
      window.dispatchEvent(new Event(STORAGE_EVENT));
    },
    [key],
  );
  return [value, set];
}
