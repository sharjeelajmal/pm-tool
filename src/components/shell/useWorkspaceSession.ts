"use client";

import * as React from "react";
import type { WorkspaceSession } from "@/lib/session";

export type { WorkspaceSession };

let cached: WorkspaceSession | null = null;
let inflight: Promise<WorkspaceSession | null> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<WorkspaceSession | null> {
  if (!inflight) {
    inflight = fetch("/api/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => (data?.success ? (data.session as WorkspaceSession) : null))
      .catch(() => null)
      .then((session) => {
        if (session) cached = session;
        else inflight = null; // allow a retry on the next mount
        listeners.forEach((fn) => fn());
        return session;
      });
  }
  return inflight;
}

/**
 * The signed-in user's workspace session, fetched once per page load and shared by
 * every component that asks. Pass `initial` when a server component already has it.
 */
export function useWorkspaceSession(initial?: WorkspaceSession | null): WorkspaceSession | null {
  const subscribe = React.useCallback((fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  const session = React.useSyncExternalStore(
    subscribe,
    () => cached ?? initial ?? null,
    () => initial ?? null
  );
  React.useEffect(() => {
    if (cached) return;
    if (initial) cached = initial;
    else void load();
  }, [initial]);
  return session;
}

export async function logoutAndRedirect() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // The redirect below still lands on /login; the proxy clears stale sessions there.
  }
  cached = null;
  inflight = null;
  // A full page load (not router.push) so every in-memory store, socket and cache is dropped.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/login";
}
