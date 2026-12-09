"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownUp,
  Boxes,
  Code2,
  FolderKanban,
  Globe,
  KeyRound,
  LayoutGrid,
  MonitorPlay,
  Plus,
  RefreshCw,
  Rocket,
  Rows3,
  Search,
  Star,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import { ChipTabs, type ChipTabItem } from "@/components/shell";
import { AnimatedNumber, Button, Dropdown, EASE_OUT, EmptyState, Input, SPRING, cn, useFeedback, type DropdownOption } from "@/components/crm/ui";
import { projectsApi } from "@/lib/projects/client";
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, PROJECT_TYPES, PROJECT_TYPE_LABEL, type ProjectDTO, type ProjectStatus, type ProjectType } from "@/lib/projects/types";
import { useProjects } from "@/components/projects/ProjectsProvider";
import { ProjectCard, ProjectCardSkeleton, ProjectRow, ProjectRowSkeleton } from "@/components/projects/ProjectCard";
import { useProjectActions } from "@/components/projects/useProjectActions";
import { STATUS_TONE, TYPE_ICON, isShared } from "@/components/projects/utils";

type Layout = "grid" | "list";
type SortKey = "recent" | "name" | "launch";
type ViewFilter = "" | "featured" | "shared";

/* ------------------------------------------------------------------ */
/* Grid / list preference (localStorage, shared across tabs)           */
/* ------------------------------------------------------------------ */

const LAYOUT_KEY = "pmtool.projects.layout";
const layoutListeners = new Set<() => void>();
function subscribeLayout(fn: () => void) {
  layoutListeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    layoutListeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
function readLayout(): Layout {
  try {
    return window.localStorage.getItem(LAYOUT_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}
function writeLayout(value: Layout) {
  try {
    window.localStorage.setItem(LAYOUT_KEY, value);
  } catch {
    // private mode: keep the in-memory choice for this page only
  }
  layoutListeners.forEach((fn) => fn());
}
function useLayoutPref() {
  return React.useSyncExternalStore(subscribeLayout, readLayout, () => "grid" as Layout);
}

function LayoutToggle({ value, onChange }: { value: Layout; onChange: (value: Layout) => void }) {
  const options: { value: Layout; label: string; icon: LucideIcon }[] = [
    { value: "grid", label: "Grid view", icon: LayoutGrid },
    { value: "list", label: "List view", icon: Rows3 },
  ];
  return (
    <div role="group" aria-label="Layout" className="shrink-0 inline-flex items-center gap-0.5 h-11 p-1 rounded-2xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06]">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-label={opt.label}
            aria-pressed={active}
            title={opt.label}
            className={cn(
              "relative w-10 h-full rounded-xl flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
              active ? "text-slate-900 dark:text-white" : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
            )}
          >
            {active && <motion.span layoutId="pj-layout-toggle" transition={SPRING} className="absolute inset-0 rounded-xl bg-white dark:bg-[#1E293B] shadow-sm ring-1 ring-slate-200/60 dark:ring-white/10" />}
            <opt.icon className="relative w-4 h-4" />
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Filtering                                                           */
/* ------------------------------------------------------------------ */

function matches(p: ProjectDTO, needle: string) {
  if (!needle) return true;
  const hay = [p.name, p.tagline, p.summary, p.industry, p.client.name, p.client.company, ...p.tags, ...p.tech.map((t) => t.name)]
    .join(" ")
    .toLowerCase();
  return needle
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

function sortProjects(list: ProjectDTO[], sort: SortKey) {
  const copy = list.slice();
  if (sort === "name") copy.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  else if (sort === "launch")
    copy.sort((a, b) => {
      if (!a.launchDate && !b.launchDate) return b.updatedAt.localeCompare(a.updatedAt);
      if (!a.launchDate) return 1;
      if (!b.launchDate) return -1;
      return b.launchDate.localeCompare(a.launchDate);
    });
  else copy.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return copy;
}

const SORT_OPTIONS: DropdownOption<SortKey>[] = [
  { value: "recent", label: "Recently updated" },
  { value: "name", label: "Name A–Z" },
  { value: "launch", label: "Launch date" },
];

/* ------------------------------------------------------------------ */
/* Header + KPI cards                                                  */
/* ------------------------------------------------------------------ */

type KpiKey = "all" | "live" | "dev" | "shared";

/** Soft icon tiles: neutral for the total, the status colour for the rest (matches the status dots). */
const KPI_TONE: Record<KpiKey, string> = {
  all: "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300",
  live: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  dev: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300",
  shared: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
};

function KpiCard({
  kpi,
  icon: Icon,
  label,
  short,
  value,
  caption,
  active,
  onClick,
  index,
  loading,
}: {
  kpi: KpiKey;
  icon: LucideIcon;
  label: string;
  /** Label used on phones, where tiles are narrow. */
  short: string;
  value: number;
  caption: string;
  active: boolean;
  onClick: () => void;
  index: number;
  loading: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={active && kpi !== "all" ? "Click again to show all projects" : `Show ${label.toLowerCase()}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.08 + index * 0.05 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "group relative text-left rounded-2xl p-3 sm:p-4 cursor-pointer transition-[background-color,box-shadow,transform] duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60",
        active
          ? "bg-white dark:bg-white/[0.06] ring-2 ring-blue-500 dark:ring-blue-400 shadow-[0_10px_28px_-18px_rgba(37,99,235,0.7)]"
          : "bg-slate-50 dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.07] hover:bg-white dark:hover:bg-white/[0.05] hover:ring-slate-300 dark:hover:ring-white/[0.14] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-20px_rgba(15,23,42,0.45)]"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={cn("w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-[10px] flex items-center justify-center", KPI_TONE[kpi])}>
          <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </span>
        <span className={cn("text-[12.5px] font-semibold leading-tight truncate", active ? "text-blue-700 dark:text-blue-300" : "text-slate-600 dark:text-slate-300")}>
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </span>
      </div>
      <div className="mt-2.5 sm:mt-3 text-[24px] sm:text-[30px] font-extrabold tracking-tight leading-none tabular-nums text-slate-900 dark:text-white">
        {loading ? <span className="inline-block w-10 h-7 rounded-lg bg-slate-200/70 dark:bg-white/10 animate-pulse align-middle" /> : <AnimatedNumber value={value} />}
      </div>
      <div className="mt-1.5 text-[11.5px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{caption}</div>
    </motion.button>
  );
}

function GalleryHero({
  loading,
  stats,
  current,
  onKpi,
}: {
  loading: boolean;
  stats: ReturnType<typeof useProjects>["stats"];
  current: { status: string; view: ViewFilter };
  onKpi: (key: KpiKey) => void;
}) {
  const dev = stats.byStatus.in_progress || 0;
  const qa = stats.byStatus.testing || 0;
  const kpis: { key: KpiKey; icon: LucideIcon; label: string; short: string; value: number; caption: string; active: boolean }[] = [
    { key: "all", icon: FolderKanban, label: "All projects", short: "All", value: stats.total, caption: stats.featured ? `${stats.featured} featured` : "Your whole portfolio", active: !current.status && !current.view },
    { key: "live", icon: Rocket, label: "Live", short: "Live", value: stats.byStatus.live || 0, caption: "In production", active: current.status === "live" },
    { key: "dev", icon: Code2, label: "In development", short: "In dev", value: dev, caption: qa ? `+${qa} in testing / QA` : "Being built now", active: current.status === "in_progress" },
    { key: "shared", icon: Globe, label: "Shared with clients", short: "Shared", value: stats.shared, caption: "Public showcase links", active: current.view === "shared" },
  ];
  return (
    <section className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="surface-card rounded-[24px] p-3 sm:p-6 lg:p-7"
      >
        <div className="hidden sm:flex items-center gap-4">
          <span className="flex w-12 h-12 shrink-0 rounded-2xl bg-blue-600 text-white items-center justify-center shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)]">
            <FolderKanban className="w-6 h-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">Projects</h1>
            <p className="mt-1 text-[13px] sm:text-sm text-slate-500 dark:text-slate-400">Live links, demo logins and a client-ready showcase for every project.</p>
          </div>
        </div>
        <div className="sm:mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          {kpis.map((k, i) => (
            <KpiCard key={k.key} kpi={k.key} index={i} icon={k.icon} label={k.label} short={k.short} value={k.value} caption={k.caption} active={k.active} onClick={() => onKpi(k.key)} loading={loading} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* First-run empty state                                               */
/* ------------------------------------------------------------------ */

function SketchCard({ className }: { className?: string }) {
  return (
    <div className={cn("absolute w-32 h-24 rounded-2xl bg-white dark:bg-[#1E293B] ring-1 ring-slate-200 dark:ring-white/10 shadow-sm p-3 flex flex-col gap-2", className)}>
      <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-white/10" />
      <span className="h-2 w-3/4 rounded-full bg-slate-100 dark:bg-white/10" />
      <span className="h-2 w-1/2 rounded-full bg-slate-100 dark:bg-white/10" />
    </div>
  );
}

function FirstRun({ onSample, sampling }: { onSample: () => void; sampling: boolean }) {
  const reduce = useReducedMotion();
  const bullets = [
    { icon: Globe, text: "Live, demo & store links that open the project" },
    { icon: KeyRound, text: "Demo logins with one-tap copy" },
    { icon: MonitorPlay, text: "A client showcase page you can present" },
  ];
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="relative overflow-hidden rounded-[24px] surface-card px-5 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-center"
    >
      <div className="relative w-48 h-32 mb-7" aria-hidden>
        <motion.div initial={reduce ? false : { rotate: -4, x: -12, opacity: 0 }} animate={{ rotate: -9, x: -30, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.15 }} className="absolute inset-0">
          <SketchCard className="left-1/2 top-3 -ml-16" />
        </motion.div>
        <motion.div initial={reduce ? false : { rotate: 4, x: 12, opacity: 0 }} animate={{ rotate: 9, x: 30, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.22 }} className="absolute inset-0">
          <SketchCard className="left-1/2 top-3 -ml-16" />
        </motion.div>
        <motion.div
          initial={reduce ? false : { y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.3 }}
          className="absolute left-1/2 top-2 -ml-[76px] w-38 h-28 rounded-2xl bg-white dark:bg-[#1E293B] ring-1 ring-slate-200 dark:ring-white/10 shadow-[0_20px_40px_-20px_rgba(15,23,42,0.4)] p-3.5 flex flex-col items-start gap-2"
        >
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-[0_6px_14px_-6px_rgba(37,99,235,0.8)]">
            <Rocket className="w-[18px] h-[18px]" />
          </span>
          <span className="h-2 w-24 rounded-full bg-slate-200 dark:bg-white/15" />
          <span className="h-2 w-16 rounded-full bg-slate-100 dark:bg-white/10" />
          <span className="mt-auto inline-flex items-center gap-1 h-4 px-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="h-1 w-6 rounded-full bg-emerald-200 dark:bg-emerald-400/30" />
          </span>
        </motion.div>
      </div>
      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Build your project portfolio</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md">
        Record every product you ship — with the links that open it, the story behind it and everything a client wants to see.
      </p>
      <ul className="mt-6 grid gap-2 text-left">
        {bullets.map((b) => (
          <li key={b.text} className="flex items-center gap-2.5 text-[13px] font-medium text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center shrink-0">
              <b.icon className="w-3.5 h-3.5" />
            </span>
            {b.text}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
        <Link
          href="/projects/new"
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Create project
        </Link>
        <Button onClick={onSample} loading={sampling} icon={Wand2} className="h-11 rounded-xl px-5">
          Add sample project
        </Button>
      </div>
      <p className="mt-3 text-[11.5px] text-slate-400">The sample shows what a complete entry looks like — edit or delete it any time.</p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Gallery                                                             */
/* ------------------------------------------------------------------ */

export function ProjectsGallery() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { projects, stats, error, refresh, upsert } = useProjects();
  const actions = useProjectActions();
  const { toast } = useFeedback();
  const layout = useLayoutPref();
  const searchRef = React.useRef<HTMLInputElement>(null);

  const statusParam = params.get("status") || "";
  const status = (PROJECT_STATUSES as readonly string[]).includes(statusParam) ? (statusParam as ProjectStatus) : "";
  const viewParam = params.get("view") || "";
  const view: ViewFilter = viewParam === "featured" || viewParam === "shared" ? viewParam : "";

  const [q, setQ] = React.useState("");
  const [type, setType] = React.useState<"" | ProjectType>("");
  const [sort, setSort] = React.useState<SortKey>("recent");
  const [sampling, setSampling] = React.useState(false);
  const loading = projects === null;

  const setUrl = React.useCallback(
    (next: { status?: string; view?: string }) => {
      const sp = new URLSearchParams();
      if (next.view) sp.set("view", next.view);
      if (next.status) sp.set("status", next.status);
      const text = sp.toString();
      router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  // "/" focuses search (like most pro tools).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t?.closest("input, textarea, [contenteditable=true]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const addSample = async () => {
    setSampling(true);
    try {
      const { project } = await projectsApi.sample();
      upsert(project);
      toast("Sample project added — this is what a complete entry looks like");
      router.push(`/projects/${project.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't add the sample project", "error");
    } finally {
      setSampling(false);
    }
  };

  const needle = q.trim().toLowerCase();
  const base = React.useMemo(() => {
    const list = projects ?? [];
    return list.filter((p) => (view === "featured" ? p.featured : view === "shared" ? isShared(p) : true)).filter((p) => !type || p.type === type).filter((p) => matches(p, needle));
  }, [projects, view, type, needle]);

  const statusCounts = React.useMemo(() => {
    const counts = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0])) as Record<ProjectStatus, number>;
    for (const p of base) counts[p.status]++;
    return counts;
  }, [base]);

  const visible = React.useMemo(() => sortProjects(status ? base.filter((p) => p.status === status) : base, sort), [base, status, sort]);

  const chipItems: ChipTabItem<string>[] = [
    { value: "", label: "All", count: base.length },
    ...PROJECT_STATUSES.filter((s) => statusCounts[s] > 0 || s === status).map((s) => ({
      value: s,
      label: PROJECT_STATUS_LABEL[s],
      count: statusCounts[s],
      dotClassName: STATUS_TONE[s].dot,
    })),
  ];

  const typeOptions: DropdownOption<"" | ProjectType>[] = [
    { value: "", label: "All types", icon: Boxes },
    ...PROJECT_TYPES.map((t) => ({ value: t, label: PROJECT_TYPE_LABEL[t], icon: TYPE_ICON[t] })),
  ];

  const hasFilters = !!(needle || type || status || view);
  const clearFilters = () => {
    setQ("");
    setType("");
    setUrl({});
  };

  const onKpi = (key: KpiKey) => {
    if (key === "all") setUrl({});
    else if (key === "live") setUrl({ status: status === "live" ? "" : "live" });
    else if (key === "dev") setUrl({ status: status === "in_progress" ? "" : "in_progress" });
    else setUrl({ view: view === "shared" ? "" : "shared" });
  };

  const empty = !loading && (projects?.length ?? 0) === 0;

  return (
    <div className="pb-6">
      <GalleryHero loading={loading} stats={stats} current={{ status, view }} onKpi={onKpi} />

      <div className="px-4 sm:px-6 lg:px-8 mt-5 sm:mt-6 flex flex-col gap-4">
        {error && !loading && (
          <div className="flex items-center gap-3 rounded-2xl px-4 py-3 bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20 text-sm">
            <span className="flex-1 min-w-0">{error}</span>
            <Button size="sm" icon={RefreshCw} onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        )}

        {empty && !error ? (
          <FirstRun onSample={addSample} sampling={sampling} />
        ) : (
          <>
            {/* Toolbar */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row md:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <Input
                    ref={searchRef}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search projects, clients, tech…"
                    aria-label="Search projects"
                    className="h-11 pl-10 pr-10 rounded-2xl text-base sm:text-sm shadow-sm"
                  />
                  {q ? (
                    <button
                      type="button"
                      onClick={() => setQ("")}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <kbd className="hidden lg:flex absolute right-3 top-1/2 -translate-y-1/2 h-6 px-2 items-center rounded-md text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/[0.06]">/</kbd>
                  )}
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <Dropdown value={type} onChange={setType} options={typeOptions} label="Filter by type" className="h-11 rounded-2xl flex-1 md:flex-none md:w-48 min-w-0" />
                  <Dropdown value={sort} onChange={setSort} options={SORT_OPTIONS} icon={ArrowDownUp} label="Sort projects" className="h-11 rounded-2xl flex-1 md:flex-none md:w-48 min-w-0" />
                  <LayoutToggle value={layout} onChange={writeLayout} />
                </div>
              </div>
              <ChipTabs items={chipItems} value={status} onChange={(s) => setUrl({ status: s, view })} className="-mx-4 px-4 sm:mx-0 sm:px-0" />
            </div>

            {/* Result summary */}
            <div className="flex items-center gap-2 flex-wrap min-h-7 -mt-1">
              <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400" aria-live="polite">
                {loading ? "Loading projects…" : `${visible.length} ${visible.length === 1 ? "project" : "projects"}`}
              </span>
              {view && (
                <button
                  type="button"
                  onClick={() => setUrl({ status })}
                  className="inline-flex items-center gap-1.5 h-7 pl-2.5 pr-2 rounded-full text-xs font-bold bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 cursor-pointer"
                >
                  {view === "featured" ? <Star className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                  {view === "featured" ? "Featured" : "Shared with clients"}
                  <X className="w-3.5 h-3.5 opacity-70" />
                  <span className="sr-only">Remove filter</span>
                </button>
              )}
              {hasFilters && (
                <button type="button" onClick={clearFilters} className="text-xs font-bold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer px-1">
                  Clear all
                </button>
              )}
            </div>

            {/* Results */}
            {loading ? (
              layout === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProjectCardSkeleton key={i} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProjectRowSkeleton key={i} />
                  ))}
                </div>
              )
            ) : visible.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No projects match"
                description="Try a different search, status or type."
                action={
                  <Button size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
                className="surface-card rounded-3xl"
              />
            ) : layout === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
                <AnimatePresence mode="popLayout">
                  {visible.map((p, i) => (
                    <motion.div key={p.id} layout="position" exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}>
                      <ProjectCard project={p} actions={actions} index={i} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="hidden md:flex items-center gap-4 px-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <span className="flex-1">Project</span>
                  <span className="hidden xl:block w-40">Type</span>
                  <span className="w-44">Tech</span>
                  <span className="w-32">Status</span>
                  <span className="hidden lg:block w-28">Launch</span>
                  <span className="w-[76px]" />
                </div>
                <AnimatePresence mode="popLayout">
                  {visible.map((p, i) => (
                    <motion.div key={p.id} layout="position" exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                      <ProjectRow project={p} actions={actions} index={i} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
