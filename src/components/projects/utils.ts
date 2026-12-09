// Shared, server-safe helpers for the Projects module (no "use client": the public
// showcase server components import these too).
import type { CSSProperties } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  Apple,
  AppWindow,
  BookOpen,
  Bot,
  Boxes,
  Cloud,
  Code2,
  Database,
  FileCode2,
  FlaskConical,
  Globe,
  LayoutTemplate,
  Link2,
  Monitor,
  MonitorPlay,
  PenTool,
  Play,
  PlayCircle,
  Plug,
  Server,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  PROJECT_STATUSES,
  type FeatureStatus,
  type LinkKind,
  type MilestoneStatus,
  type ProjectAccent,
  type ProjectDTO,
  type ProjectLink,
  type ProjectStats,
  type ProjectStatus,
  type ProjectType,
  type TechGroup,
} from "@/lib/projects/types";

export function cx(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ------------------------------------------------------------------ */
/* Accent palette                                                      */
/* ------------------------------------------------------------------ */

export interface AccentStyle {
  /** Three hex stops for the gradient mesh. */
  hex: [string, string, string];
  /** `bg-gradient-to-*` stops. */
  gradient: string;
  text: string;
  soft: string;
  ring: string;
  /** Coloured drop shadow for buttons / tiles. */
  shadow: string;
  dot: string;
}

// Full class strings so Tailwind can see them at build time.
export const ACCENTS: Record<ProjectAccent, AccentStyle> = {
  blue: {
    hex: ["#2563eb", "#6366f1", "#06b6d4"],
    gradient: "from-blue-500 via-indigo-500 to-cyan-500",
    text: "text-blue-600 dark:text-blue-400",
    soft: "bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/20",
    ring: "ring-blue-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(37,99,235,0.75)]",
    dot: "bg-blue-500",
  },
  indigo: {
    hex: ["#4f46e5", "#8b5cf6", "#3b82f6"],
    gradient: "from-indigo-500 via-violet-500 to-blue-500",
    text: "text-indigo-600 dark:text-indigo-400",
    soft: "bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/20",
    ring: "ring-indigo-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(79,70,229,0.75)]",
    dot: "bg-indigo-500",
  },
  violet: {
    hex: ["#7c3aed", "#d946ef", "#6366f1"],
    gradient: "from-violet-500 via-fuchsia-500 to-indigo-500",
    text: "text-violet-600 dark:text-violet-400",
    soft: "bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/20",
    ring: "ring-violet-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(124,58,237,0.75)]",
    dot: "bg-violet-500",
  },
  fuchsia: {
    hex: ["#c026d3", "#ec4899", "#8b5cf6"],
    gradient: "from-fuchsia-500 via-pink-500 to-violet-500",
    text: "text-fuchsia-600 dark:text-fuchsia-400",
    soft: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/15 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:ring-fuchsia-400/20",
    ring: "ring-fuchsia-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(192,38,211,0.75)]",
    dot: "bg-fuchsia-500",
  },
  rose: {
    hex: ["#e11d48", "#fb923c", "#ec4899"],
    gradient: "from-rose-500 via-pink-500 to-orange-400",
    text: "text-rose-600 dark:text-rose-400",
    soft: "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/20",
    ring: "ring-rose-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(225,29,72,0.7)]",
    dot: "bg-rose-500",
  },
  orange: {
    hex: ["#ea580c", "#f59e0b", "#f43f5e"],
    gradient: "from-orange-500 via-amber-500 to-rose-500",
    text: "text-orange-600 dark:text-orange-400",
    soft: "bg-orange-50 text-orange-700 ring-orange-600/15 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/20",
    ring: "ring-orange-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(234,88,12,0.7)]",
    dot: "bg-orange-500",
  },
  amber: {
    hex: ["#d97706", "#f97316", "#eab308"],
    gradient: "from-amber-400 via-orange-500 to-yellow-500",
    text: "text-amber-600 dark:text-amber-400",
    soft: "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20",
    ring: "ring-amber-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(217,119,6,0.7)]",
    dot: "bg-amber-500",
  },
  emerald: {
    hex: ["#059669", "#14b8a6", "#84cc16"],
    gradient: "from-emerald-500 via-teal-500 to-lime-500",
    text: "text-emerald-600 dark:text-emerald-400",
    soft: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20",
    ring: "ring-emerald-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(5,150,105,0.75)]",
    dot: "bg-emerald-500",
  },
  teal: {
    hex: ["#0d9488", "#06b6d4", "#10b981"],
    gradient: "from-teal-500 via-cyan-500 to-emerald-500",
    text: "text-teal-600 dark:text-teal-400",
    soft: "bg-teal-50 text-teal-700 ring-teal-600/15 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/20",
    ring: "ring-teal-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(13,148,136,0.75)]",
    dot: "bg-teal-500",
  },
  cyan: {
    hex: ["#0891b2", "#3b82f6", "#14b8a6"],
    gradient: "from-cyan-500 via-sky-500 to-blue-500",
    text: "text-cyan-600 dark:text-cyan-400",
    soft: "bg-cyan-50 text-cyan-700 ring-cyan-600/15 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-400/20",
    ring: "ring-cyan-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(8,145,178,0.75)]",
    dot: "bg-cyan-500",
  },
  slate: {
    hex: ["#334155", "#64748b", "#0f172a"],
    gradient: "from-slate-600 via-slate-500 to-slate-800",
    text: "text-slate-700 dark:text-slate-300",
    soft: "bg-slate-100 text-slate-700 ring-slate-500/15 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/20",
    ring: "ring-slate-500/40",
    shadow: "shadow-[0_14px_32px_-12px_rgba(51,65,85,0.75)]",
    dot: "bg-slate-500",
  },
};

export function accentOf(accent: string | undefined): AccentStyle {
  return ACCENTS[(accent as ProjectAccent) || "blue"] || ACCENTS.blue;
}

/** The accent's base colour as a hex string (for inline styles). */
export function accentHex(accent: string | undefined): string {
  return accentOf(accent).hex[0];
}

/**
 * Calm cover used inside the app when a project has no cover image: a light tint of the
 * accent (`base`) plus a faint dot pattern (`pattern`, put it on an overlay so it can be masked).
 * The vivid gradient mesh below is kept for the public client showcase only.
 */
export function softCover(accent: string | undefined): { base: CSSProperties; pattern: CSSProperties } {
  const c = accentHex(accent);
  return {
    base: { backgroundColor: `color-mix(in srgb, ${c} 8%, var(--app-surface))` },
    pattern: {
      backgroundImage: `radial-gradient(color-mix(in srgb, ${c} 24%, transparent) 1px, transparent 1.6px)`,
      backgroundSize: "14px 14px",
    },
  };
}

/** Inline style for the layered "gradient mesh" (public showcase hero). */
export function meshStyle(accent: string | undefined): CSSProperties {
  const [a, b, c] = accentOf(accent).hex;
  return {
    backgroundColor: a,
    backgroundImage: [
      `radial-gradient(at 8% 12%, ${c} 0px, transparent 52%)`,
      `radial-gradient(at 92% 8%, ${b} 0px, transparent 48%)`,
      `radial-gradient(at 82% 92%, ${c}cc 0px, transparent 50%)`,
      `radial-gradient(at 14% 96%, ${b}e6 0px, transparent 46%)`,
      `radial-gradient(at 50% 50%, rgba(255,255,255,0.14) 0px, transparent 60%)`,
      `linear-gradient(135deg, ${a} 0%, ${b} 100%)`,
    ].join(", "),
  };
}

/* ------------------------------------------------------------------ */
/* Status, types, links, tech                                          */
/* ------------------------------------------------------------------ */

export const STATUS_TONE: Record<ProjectStatus, { dot: string; soft: string; text: string }> = {
  planning: { dot: "bg-sky-500", soft: "bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/20", text: "text-sky-600 dark:text-sky-400" },
  in_progress: { dot: "bg-blue-500", soft: "bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/20", text: "text-blue-600 dark:text-blue-400" },
  testing: { dot: "bg-violet-500", soft: "bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/20", text: "text-violet-600 dark:text-violet-400" },
  live: { dot: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20", text: "text-emerald-600 dark:text-emerald-400" },
  maintenance: { dot: "bg-amber-500", soft: "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20", text: "text-amber-600 dark:text-amber-400" },
  on_hold: { dot: "bg-orange-500", soft: "bg-orange-50 text-orange-700 ring-orange-600/15 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/20", text: "text-orange-600 dark:text-orange-400" },
  archived: { dot: "bg-slate-400", soft: "bg-slate-100 text-slate-700 ring-slate-500/15 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/20", text: "text-slate-500 dark:text-slate-400" },
};

export const TYPE_ICON: Record<ProjectType, LucideIcon> = {
  web_app: AppWindow,
  mobile_app: Smartphone,
  saas: Cloud,
  website: Globe,
  ecommerce: ShoppingBag,
  desktop: Monitor,
  api: Server,
  ai: Bot,
  other: Boxes,
};

export const LINK_ICON: Record<LinkKind, LucideIcon> = {
  live: Globe,
  staging: FlaskConical,
  demo: MonitorPlay,
  admin: ShieldCheck,
  repository: Code2,
  design: PenTool,
  docs: BookOpen,
  api: FileCode2,
  android: Play,
  ios: Apple,
  video: PlayCircle,
  other: Link2,
};

/** Soft icon tiles for link cards: the brand blue for the links that open the product, neutral for the rest. */
const LINK_TILE_BRAND = "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300";
const LINK_TILE_NEUTRAL = "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300";
export const LINK_TONE: Record<LinkKind, string> = {
  live: LINK_TILE_BRAND,
  staging: LINK_TILE_NEUTRAL,
  demo: LINK_TILE_BRAND,
  admin: LINK_TILE_NEUTRAL,
  repository: LINK_TILE_NEUTRAL,
  design: LINK_TILE_NEUTRAL,
  docs: LINK_TILE_NEUTRAL,
  api: LINK_TILE_NEUTRAL,
  android: LINK_TILE_BRAND,
  ios: LINK_TILE_BRAND,
  video: LINK_TILE_NEUTRAL,
  other: LINK_TILE_NEUTRAL,
};

export const TECH_ICON: Record<TechGroup, LucideIcon> = {
  frontend: LayoutTemplate,
  backend: Server,
  database: Database,
  mobile: Smartphone,
  cloud: Cloud,
  integrations: Plug,
  tools: Wrench,
};

export const FEATURE_STATUS_META: Record<FeatureStatus, { label: string; soft: string; dot: string }> = {
  done: { label: "Shipped", soft: STATUS_TONE.live.soft, dot: "bg-emerald-500" },
  in_progress: { label: "In progress", soft: STATUS_TONE.maintenance.soft, dot: "bg-amber-500" },
  planned: { label: "Planned", soft: STATUS_TONE.archived.soft, dot: "bg-slate-400" },
};

export const MILESTONE_STATUS_META: Record<MilestoneStatus, { label: string; soft: string; dot: string }> = {
  done: { label: "Done", soft: STATUS_TONE.live.soft, dot: "bg-emerald-500" },
  in_progress: { label: "In progress", soft: STATUS_TONE.in_progress.soft, dot: "bg-blue-500" },
  upcoming: { label: "Upcoming", soft: STATUS_TONE.archived.soft, dot: "bg-slate-400" },
};

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

/** "2025-03-14" → "Mar 14, 2025" (local, no timezone shift). */
export function fmtDate(value: string | undefined | null, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m) return "";
  return new Date(y, m - 1, d || 1).toLocaleDateString("en-US", opts);
}

export function fmtMonth(value: string | undefined | null) {
  return fmtDate(value, { month: "short", year: "numeric" });
}

/** ISO timestamp → "Mar 14, 2025". */
export function fmtTimestamp(iso: string | undefined | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function fmtMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

export function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
}

/** Adds https:// to bare domains; leaves mailto:/tel:/relative URLs alone. */
export function normalizeUrl(raw: string) {
  const value = raw.trim();
  if (!value) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("/")) return value;
  return `https://${value}`;
}

/** Mirrors the API rule: http(s) only, and a real host (has a dot, a port, or is localhost). */
export function isValidUrl(raw: string) {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return false;
  try {
    const u = new URL(normalizeUrl(value));
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    return u.hostname.includes(".") || u.hostname === "localhost" || !!u.port;
  } catch {
    return false;
  }
}

export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "P";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Project helpers                                                     */
/* ------------------------------------------------------------------ */

const CTA_ORDER: LinkKind[] = ["live", "demo", "ios", "android", "staging", "video"];

/** Links worth a big button (live site, demo, store pages…), best first. */
export function ctaLinks(links: ProjectLink[], max = 3) {
  return links
    .filter((l) => l.url && CTA_ORDER.includes(l.kind))
    .sort((a, b) => CTA_ORDER.indexOf(a.kind) - CTA_ORDER.indexOf(b.kind))
    .slice(0, max);
}

/** The single link "Open live" should use: live → demo → staging. */
export function liveLinkOf(links: ProjectLink[]) {
  return links.find((l) => l.kind === "live" && l.url) || links.find((l) => l.kind === "demo" && l.url) || null;
}

export function ctaLabel(link: ProjectLink) {
  switch (link.kind) {
    case "live":
      return "Open live";
    case "demo":
      return "Try the demo";
    case "ios":
      return "App Store";
    case "android":
      return "Google Play";
    case "staging":
      return "Staging";
    case "video":
      return "Watch video";
    default:
      return link.label || "Open";
  }
}

export function computeStats(projects: ProjectDTO[]): ProjectStats {
  const byStatus = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0])) as Record<ProjectStatus, number>;
  let featured = 0;
  let shared = 0;
  for (const p of projects) {
    byStatus[p.status] = (byStatus[p.status] || 0) + 1;
    if (p.featured) featured++;
    if (p.share?.enabled && p.share.token) shared++;
  }
  return { total: projects.length, byStatus, featured, shared };
}

export function isShared(p: Pick<ProjectDTO, "share">) {
  return !!(p.share?.enabled && p.share.token);
}

/** How "complete" a project write-up is — drives the completeness meter on the detail page. */
export function completenessOf(p: ProjectDTO) {
  const checks: { key: string; label: string; done: boolean }[] = [
    { key: "basics", label: "Tagline & summary", done: !!(p.tagline && p.summary) },
    { key: "story", label: "Client story", done: !!(p.overview.problem || p.overview.solution || p.overview.results) },
    { key: "features", label: "Features", done: p.features.length > 0 },
    { key: "tech", label: "Tech stack", done: p.tech.length > 0 },
    { key: "links", label: "Links", done: p.links.length > 0 },
    { key: "metrics", label: "Key metrics", done: p.metrics.length > 0 },
    { key: "media", label: "Cover or screenshots", done: !!(p.coverUrl || p.gallery.length) },
    { key: "timeline", label: "Timeline", done: p.milestones.length > 0 },
  ];
  const done = checks.filter((c) => c.done).length;
  return { checks, percent: Math.round((done / checks.length) * 100) };
}
