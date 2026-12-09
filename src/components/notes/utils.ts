"use client";

import * as React from "react";
import { CheckCircle2, CircleDashed, Eye, type LucideIcon } from "lucide-react";
import type { ColorName } from "@/components/crm/theme";
import type { Category, LibraryFilter, Note } from "./types";

/* ------------------------------------------------------------------ */
/* Text & dates                                                        */
/* ------------------------------------------------------------------ */

// Strip HTML tags for card previews (safe on both server and client).
export function stripHtml(html: string) {
  return (html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

export function formatNoteDate(value: string) {
  if (!value || value === "Just now") return value || "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

export function formatFullDate(value: string) {
  if (!value || value === "Just now") return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** "Just now", "5m ago", "3h ago", "2d ago", "Dec 3" – `now` comes from useNow(). */
export function relativeTime(value: string, now: number) {
  if (!value || value === "Just now") return "Just now";
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return value;
  if (!now) return new Date(t).toLocaleDateString();
  const diff = Math.max(0, now - t);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const date = new Date(t);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

export function greetingFor(now: number) {
  if (!now) return "Welcome back";
  const hour = new Date(now).getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function todayLabel(now: number) {
  if (!now) return "";
  return new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

export function dayLabel(value: string, now: number) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  if (now) {
    const today = new Date(now);
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if (t === startToday) return "Today";
    if (t === startToday - 86400000) return "Yesterday";
  }
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function wordCount(html: string) {
  const text = stripHtml(html);
  return text ? text.split(/\s+/).length : 0;
}

export function capitalize(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export const norm = (value?: string | null) => (value || "").toLowerCase().trim();
export const sameUser = (a?: string | null, b?: string | null) => !!a && !!b && norm(a) === norm(b);

export function unreadCountFor(note: Note, username: string) {
  const me = norm(username);
  if (!me || !note.comments || note.comments.length === 0) return 0;
  return note.comments.filter((c) => norm(c.username) !== me && !c.isDeleted && !(c.readBy || []).some((u) => u && norm(u) === me)).length;
}

export const isPersistedId = (id: string) => /^[0-9a-fA-F]{24}$/.test(id);

/* ------------------------------------------------------------------ */
/* Colours (full class strings so Tailwind can see them)               */
/* ------------------------------------------------------------------ */

/** Soft tiles: tinted background + coloured icon/letter. */
export const TONE_SOFT: Record<string, string> = {
  slate: "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300",
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
  violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
  pink: "bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  orange: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  lime: "bg-lime-50 text-lime-600 dark:bg-lime-500/15 dark:text-lime-300",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  teal: "bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300",
  cyan: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-300",
};

/** Solid marks: accent bars, dots. */
export const TONE_GLOW: Record<string, string> = {
  slate: "bg-slate-400",
  blue: "bg-blue-500",
  sky: "bg-sky-500",
  indigo: "bg-indigo-500",
  violet: "bg-violet-500",
  pink: "bg-pink-500",
  rose: "bg-rose-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  lime: "bg-lime-500",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  cyan: "bg-cyan-500",
};

const CATEGORY_PALETTE: ColorName[] = ["blue", "violet", "emerald", "amber", "rose", "sky", "teal", "pink", "indigo", "orange", "cyan", "lime"];

export function categoryColor(categoryId?: string): ColorName {
  if (!categoryId || categoryId === "general") return "slate";
  let hash = 0;
  for (let i = 0; i < categoryId.length; i++) hash = (hash * 31 + categoryId.charCodeAt(i)) >>> 0;
  return CATEGORY_PALETTE[hash % CATEGORY_PALETTE.length];
}

export function categoryName(categoryId: string | undefined, categories: Category[]) {
  if (!categoryId || categoryId === "general") return "General";
  return categories.find((c) => c.id === categoryId)?.name || "General";
}

export const STATUS_META: Record<string, { color: ColorName; icon: LucideIcon; hint: string }> = {
  Pending: { color: "blue", icon: CircleDashed, hint: "Waiting to start" },
  "In Review": { color: "amber", icon: Eye, hint: "Needs a look" },
  Done: { color: "emerald", icon: CheckCircle2, hint: "Completed" },
};

export function statusMeta(status?: string) {
  return STATUS_META[status || "Pending"] || { color: "slate" as ColorName, icon: CircleDashed, hint: "" };
}

export const noteStatus = (note: Note) => note.status || "Pending";

/** Colour used for a card accent: status in business, category in personal. */
export function noteTone(note: Note, isBusiness: boolean): ColorName {
  if (isBusiness) return statusMeta(noteStatus(note)).color;
  return categoryColor(note.categoryId);
}

export function isLibraryFilter(value: string): value is LibraryFilter {
  return value === "all" || value === "pinned" || value === "locked" || value === "trash";
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

// One shared 30s clock for relative times (keeps render pure and avoids per-card timers).
let nowValue = 0;
let ticker: ReturnType<typeof setInterval> | undefined;
const nowListeners = new Set<() => void>();

function subscribeNow(listener: () => void) {
  nowListeners.add(listener);
  if (!ticker) {
    nowValue = Date.now();
    ticker = setInterval(() => {
      nowValue = Date.now();
      nowListeners.forEach((fn) => fn());
    }, 30000);
  }
  return () => {
    nowListeners.delete(listener);
    if (nowListeners.size === 0 && ticker) {
      clearInterval(ticker);
      ticker = undefined;
    }
  };
}

function getNow() {
  if (!nowValue) nowValue = Date.now();
  return nowValue;
}

/** Current time (ms), refreshed every 30s. 0 during SSR/hydration. */
export function useNow() {
  return React.useSyncExternalStore(subscribeNow, getNow, () => 0);
}

/** Media query as a hook (false during SSR). */
export function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    [query]
  );
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

export const DESKTOP_QUERY = "(min-width: 1024px)";

export function isDesktopViewport() {
  return typeof window !== "undefined" && window.matchMedia(DESKTOP_QUERY).matches;
}

const noopSubscribe = () => () => {};

/** True on Apple platforms (for ⌘ vs Ctrl hints). */
export function useIsMac() {
  return React.useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent),
    () => false
  );
}

/** Long-press (touch) helper: returns pointer handlers and whether the last press fired. */
export function useLongPress(onLongPress: () => void, delay = 480) {
  const state = React.useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const fired = React.useRef(false);
  const pointerType = React.useRef<string>("mouse");

  const clear = React.useCallback(() => {
    if (state.current) clearTimeout(state.current.timer);
    state.current = null;
  }, []);

  React.useEffect(() => clear, [clear]);

  return {
    /** True when the last press came from touch/pen (long-press owns the context menu then). */
    wasTouch: () => pointerType.current !== "mouse",
    /** Read in onClick: true when the click is the tail of a long-press (and resets). */
    consumeFired: () => {
      const was = fired.current;
      fired.current = false;
      return was;
    },
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        fired.current = false;
        pointerType.current = e.pointerType;
        if (e.pointerType === "mouse") return;
        clear();
        const x = e.clientX;
        const y = e.clientY;
        state.current = {
          x,
          y,
          timer: setTimeout(() => {
            fired.current = true;
            state.current = null;
            if (typeof navigator !== "undefined" && "vibrate" in navigator) {
              try {
                navigator.vibrate(12);
              } catch {
                // Vibration is optional.
              }
            }
            onLongPress();
          }, delay),
        };
      },
      onPointerMove: (e: React.PointerEvent) => {
        const s = state.current;
        if (s && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)) clear();
      },
      onPointerUp: clear,
      onPointerCancel: clear,
      onPointerLeave: clear,
    },
  };
}

/** Keeps the last non-null value (so dialogs keep their content during the exit animation). */
export function useSticky<T>(value: T | null): T | null {
  const [last, setLast] = React.useState<T | null>(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
