"use client";

import * as React from "react";

/**
 * Glue between the Leads pages and the app shell around them:
 * - commands: the shell's primary action ("New lead", "New opportunity"…) runs the handler the
 *   current page registered, so the sidebar button / mobile FAB open the page's own form;
 * - events: lets the shell tell pages that data changed (e.g. a lead was created elsewhere);
 * - FAB visibility: pages hide the floating button while they show their own floating bar.
 */
export type CrmCommand = "new-lead" | "new-opportunity" | "new-appointment" | "book-follow-up";
export type CrmEvent = "contact-created";

interface ChromeApi {
  register: (command: CrmCommand, handler: () => void) => () => void;
  run: (command: CrmCommand) => boolean;
  on: (event: CrmEvent, listener: () => void) => () => void;
  emit: (event: CrmEvent) => void;
  setFabBlocker: (key: string, blocking: boolean) => void;
}

const ChromeContext = React.createContext<ChromeApi | null>(null);

function useChrome() {
  const ctx = React.useContext(ChromeContext);
  if (!ctx) throw new Error("CRM chrome hooks must be used inside CrmChromeProvider");
  return ctx;
}

export function CrmChromeProvider({ children, onFabHiddenChange }: { children: React.ReactNode; onFabHiddenChange: (hidden: boolean) => void }) {
  const handlers = React.useRef(new Map<CrmCommand, () => void>());
  const listeners = React.useRef(new Map<CrmEvent, Set<() => void>>());
  const blockers = React.useRef(new Set<string>());
  const onFabChange = React.useRef(onFabHiddenChange);
  React.useEffect(() => {
    onFabChange.current = onFabHiddenChange;
  }, [onFabHiddenChange]);

  const api = React.useMemo<ChromeApi>(
    () => ({
      register(command, handler) {
        handlers.current.set(command, handler);
        return () => {
          if (handlers.current.get(command) === handler) handlers.current.delete(command);
        };
      },
      run(command) {
        const handler = handlers.current.get(command);
        if (!handler) return false;
        handler();
        return true;
      },
      on(event, listener) {
        const set = listeners.current.get(event) || new Set();
        set.add(listener);
        listeners.current.set(event, set);
        return () => set.delete(listener);
      },
      emit(event) {
        listeners.current.get(event)?.forEach((fn) => fn());
      },
      setFabBlocker(key, blocking) {
        if (blocking) blockers.current.add(key);
        else blockers.current.delete(key);
        onFabChange.current(blockers.current.size > 0);
      },
    }),
    []
  );

  return <ChromeContext.Provider value={api}>{children}</ChromeContext.Provider>;
}

/** Registers the page's handler for a shell command while the page is mounted. */
export function useCrmCommand(command: CrmCommand, handler: () => void) {
  const { register } = useChrome();
  const latest = React.useRef(handler);
  React.useEffect(() => {
    latest.current = handler;
  }, [handler]);
  React.useEffect(() => register(command, () => latest.current()), [register, command]);
}

/** Runs a shell command; returns false when no page handles it. */
export function useRunCrmCommand() {
  return useChrome().run;
}

export function useCrmEvent(event: CrmEvent, listener: () => void) {
  const { on } = useChrome();
  const latest = React.useRef(listener);
  React.useEffect(() => {
    latest.current = listener;
  }, [listener]);
  React.useEffect(() => on(event, () => latest.current()), [on, event]);
}

export function useEmitCrmEvent() {
  return useChrome().emit;
}

/** Hides the shell's floating action button while `hidden` is true (e.g. a bulk-action bar is up). */
export function useHideCrmFab(hidden: boolean) {
  const { setFabBlocker } = useChrome();
  const key = React.useId();
  React.useEffect(() => {
    setFabBlocker(key, hidden);
    return () => setFabBlocker(key, false);
  }, [setFabBlocker, key, hidden]);
}
