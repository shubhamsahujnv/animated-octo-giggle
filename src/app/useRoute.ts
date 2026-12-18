import { useSyncExternalStore } from "react";

/** Reads the current hash path. Hash routing, not history routing, so the
 *  build stays a static bundle that deep-links correctly from any host —
 *  including one that cannot rewrite unknown paths to index.html. */
function current(): string {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw || raw === "/") return "/";
  // Anchors on the marketing page (#platform) are not workspace routes.
  return raw.startsWith("/") ? raw.replace(/\/+$/, "") || "/" : "/";
}

export function useRoute(): string {
  return useSyncExternalStore(
    (fn) => {
      window.addEventListener("hashchange", fn);
      return () => window.removeEventListener("hashchange", fn);
    },
    current,
    () => "/",
  );
}

export function go(path: string) {
  window.location.hash = path;
}
