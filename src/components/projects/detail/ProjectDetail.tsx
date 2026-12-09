"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CircleCheck,
  Circle,
  CopyPlus,
  Eye,
  FolderSearch,
  Globe,
  ImageIcon,
  Layers,
  Link2,
  ListChecks,
  Lock,
  MapPin,
  Milestone as MilestoneIcon,
  MonitorPlay,
  MoreHorizontal,
  Pencil,
  Share2,
  Star,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PROJECT_TYPE_LABEL, type ProjectDTO, type ProjectShare } from "@/lib/projects/types";
import { showcaseUrl } from "@/lib/projects/client";
import { ChipTabs, useShell, type ChipTabItem } from "@/components/shell";
import { EASE_OUT, Menu, Skeleton, useFeedback } from "@/components/crm/ui";
import { useProject } from "@/components/projects/ProjectsProvider";
import { useProjectActions } from "@/components/projects/useProjectActions";
import { Img, LogoMark, StatusPill } from "@/components/projects/visuals";
import { CopyButton, copyText } from "@/components/projects/widgets";
import { LINK_ICON, TYPE_ICON, accentHex, completenessOf, ctaLabel, ctaLinks, cx, fmtDate, fmtTimestamp, hostOf, isShared, softCover } from "@/components/projects/utils";
import {
  FeaturesSection,
  GallerySection,
  InternalSection,
  LinksSection,
  MetricsBand,
  OverviewSection,
  Panel,
  TeamSection,
  TechSection,
  TimelineSection,
} from "@/components/projects/detail/DetailSections";
import { ShareSheet } from "@/components/projects/detail/ShareSheet";

type TabKey = "overview" | "features" | "tech" | "links" | "timeline" | "gallery" | "team" | "internal";

const TAB_META: Record<TabKey, { label: string; icon: LucideIcon }> = {
  overview: { label: "Overview", icon: Eye },
  features: { label: "Features", icon: ListChecks },
  tech: { label: "Tech stack", icon: Layers },
  links: { label: "Links & access", icon: Link2 },
  timeline: { label: "Timeline", icon: MilestoneIcon },
  gallery: { label: "Gallery", icon: ImageIcon },
  team: { label: "Team", icon: Users },
  internal: { label: "Internal", icon: Lock },
};

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function heroButton(primary: boolean) {
  return cx(
    "inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-4 sm:px-5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] cursor-pointer",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F172A]",
    primary
      ? "bg-blue-600 text-white hover:bg-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)]"
      : "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-200 dark:ring-white/10 dark:hover:bg-white/[0.08] dark:hover:text-white"
  );
}

function Hero({
  project,
  onPresent,
  onShare,
  menu,
}: {
  project: ProjectDTO;
  onPresent: () => void;
  onShare: () => void;
  menu: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const ctas = ctaLinks(project.links, 3);
  const TypeIcon = TYPE_ICON[project.type] || TYPE_ICON.other;
  const fade = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, ease: EASE_OUT, delay } });
  const chip = "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11.5px] font-semibold bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300";
  const soft = softCover(project.accent);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="surface-card rounded-[24px] overflow-hidden"
    >
      {/* Banner: the cover image, or a light tint of the project's accent */}
      <div className="relative h-24 sm:h-36 lg:h-40 overflow-hidden" style={project.coverUrl ? undefined : soft.base}>
        {project.coverUrl ? (
          <Img src={project.coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div aria-hidden className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_95%)]" style={soft.pattern} />
        )}
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4">{menu}</div>
      </div>

      <div className="relative px-4 pb-5 sm:px-8 sm:pb-8">
        <motion.div {...fade(0.05)} className="-mt-9 sm:-mt-11 w-fit rounded-[26px] ring-4 ring-[var(--app-surface)]">
          <LogoMark name={project.name} logoUrl={project.logoUrl} accent={project.accent} size={80} />
        </motion.div>

        <motion.div {...fade(0.1)} className="mt-4 flex flex-wrap items-center gap-1.5">
          <StatusPill status={project.status} />
          {project.featured && (
            <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20 text-[11.5px] font-bold">
              <Star className="w-3.5 h-3.5 fill-current" /> Featured
            </span>
          )}
          <span className={chip}>
            <TypeIcon className="w-3.5 h-3.5" />
            {PROJECT_TYPE_LABEL[project.type]}
          </span>
          {project.industry && <span className={chip}>{project.industry}</span>}
        </motion.div>

        <div className="mt-3 flex flex-col gap-4">
          <motion.div {...fade(0.14)} className="min-w-0">
            <h1 className="text-[26px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white break-words">{project.name}</h1>
            {project.tagline && <p className="mt-2 text-[15px] sm:text-[17px] leading-relaxed text-slate-500 dark:text-slate-400 max-w-3xl">{project.tagline}</p>}
          </motion.div>

          <motion.div {...fade(0.2)} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400 [&_svg]:text-slate-400">
            {(project.startDate || project.launchDate) && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" />
                {project.startDate ? fmtDate(project.startDate) : "—"}
                <span className="text-slate-300 dark:text-slate-600">→</span>
                {project.launchDate ? fmtDate(project.launchDate) : "ongoing"}
              </span>
            )}
            {(project.client.company || project.client.name) && (
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Building2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{project.client.company || project.client.name}</span>
              </span>
            )}
            {project.client.country && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {project.client.country}
              </span>
            )}
          </motion.div>

          <motion.div {...fade(0.26)} className="mt-1 flex flex-wrap gap-2">
            {ctas.map((link, i) => {
              const Icon = LINK_ICON[link.kind];
              return (
                <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className={heroButton(i === 0)}>
                  <Icon className="w-4 h-4" />
                  {ctaLabel(link)}
                  <ArrowUpRight className="w-4 h-4 opacity-70" />
                </a>
              );
            })}
            <button type="button" onClick={onPresent} className={heroButton(ctas.length === 0)}>
              <MonitorPlay className="w-4 h-4" /> Present to client
            </button>
            <button type="button" onClick={onShare} className={heroButton(false)} aria-label="Share settings">
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Side panels                                                         */
/* ------------------------------------------------------------------ */

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 dark:border-white/[0.05] last:border-0">
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-[13px] font-semibold text-right text-slate-800 dark:text-slate-100 min-w-0 break-words">{value}</span>
    </div>
  );
}

function SharePanel({ project, onManage, onPresent }: { project: ProjectDTO; onManage: () => void; onPresent: () => void }) {
  const { toast } = useFeedback();
  const shared = isShared(project);
  return (
    <Panel title="Client showcase" icon={Globe}>
      {shared && project.share.token ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex w-2.5 h-2.5">
              <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-60 motion-reduce:animate-none" />
              <span className="relative w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[13px] font-bold text-slate-900 dark:text-white">Link is live</span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              <Eye className="w-3.5 h-3.5" /> {project.views.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex-1 min-w-0 truncate h-10 leading-10 px-3 rounded-xl bg-slate-50 dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/70 dark:ring-white/[0.07] text-xs font-semibold text-slate-600 dark:text-slate-300">
              {hostOf(showcaseUrl(project.share.token))}/showcase/…
            </span>
            <CopyButton value={showcaseUrl(project.share.token)} label="Copy client link" onCopied={() => toast("Client link copied")} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPresent}
              className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <MonitorPlay className="w-4 h-4" /> Present
            </button>
            <button
              type="button"
              onClick={onManage}
              className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.1] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <Share2 className="w-4 h-4" /> Settings
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-slate-500 dark:text-slate-400">Sharing is off. Turn it on to send your client a beautiful, read-only showcase of this project.</p>
          <button
            type="button"
            onClick={onManage}
            className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
          >
            <Share2 className="w-4 h-4" /> Share with client
          </button>
        </div>
      )}
    </Panel>
  );
}

function CompletenessPanel({ project }: { project: ProjectDTO }) {
  const { checks, percent } = completenessOf(project);
  const r = 22;
  const circ = 2 * Math.PI * r;
  const anchors: Record<string, string> = { basics: "basics", story: "story", features: "features", tech: "tech", links: "links", metrics: "metrics", media: "media", timeline: "timeline" };
  return (
    <Panel title="Showcase readiness" icon={CircleCheck}>
      <div className="flex items-center gap-4">
        <div className="relative w-14 h-14 shrink-0">
          <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90">
            <circle cx="28" cy="28" r={r} className="fill-none stroke-slate-100 dark:stroke-white/[0.07]" strokeWidth="6" />
            <motion.circle
              cx="28"
              cy="28"
              r={r}
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              className={percent === 100 ? "stroke-emerald-500" : "stroke-blue-500"}
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ - (circ * percent) / 100 }}
              transition={{ duration: 1, ease: EASE_OUT }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">{percent}%</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{percent === 100 ? "Everything a client wants to see is here." : "Fill the gaps to make the showcase shine."}</p>
      </div>
      <ul className="mt-3 flex flex-col">
        {checks.map((c) => (
          <li key={c.key}>
            <Link
              href={`/projects/${project.id}/edit#${anchors[c.key]}`}
              className="flex items-center gap-2.5 h-9 px-1.5 -mx-1.5 rounded-lg text-[13px] font-semibold hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors"
            >
              {c.done ? <CircleCheck className="w-4 h-4 text-emerald-500 shrink-0" /> : <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />}
              <span className={c.done ? "text-slate-500 dark:text-slate-400" : "text-slate-800 dark:text-slate-100"}>{c.label}</span>
              {!c.done && <span className="ml-auto text-[11px] font-bold text-blue-600 dark:text-blue-400">Add</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Loading / not found                                                 */
/* ------------------------------------------------------------------ */

function DetailSkeleton() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6 lg:pt-8 flex flex-col gap-5" aria-busy="true" aria-label="Loading project">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-[300px] sm:h-[360px] rounded-[24px]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}

function NotFoundState({ error }: { error: string | null }) {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-10 flex justify-center">
      <div className="surface-card max-w-md w-full p-8 text-center flex flex-col items-center">
        <span className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-400 flex items-center justify-center mb-4">
          <FolderSearch className="w-7 h-7" />
        </span>
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Project not found</h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{error || "It may have been deleted, or the link is wrong."}</p>
        <Link
          href="/projects"
          className="mt-6 inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> All projects
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function ProjectDetail({ id }: { id: string }) {
  const router = useRouter();
  const { scrollRef } = useShell();
  const { project, loading, error, setProject } = useProject(id);
  const actions = useProjectActions();
  const { toast } = useFeedback();
  const [tab, setTab] = React.useState<TabKey>("overview");
  const [sheet, setSheet] = React.useState<null | "share" | "present">(null);
  const anchorRef = React.useRef<HTMLDivElement>(null);
  const closeSheet = React.useCallback(() => setSheet(null), []);

  if (loading) return <DetailSkeleton />;
  if (!project) return <NotFoundState error={error} />;

  const p = project;
  const editHref = `/projects/${p.id}/edit`;

  const tabs: ChipTabItem<TabKey>[] = (
    [
      ["overview", undefined],
      ["features", p.features.length],
      ["tech", p.tech.length],
      ["links", p.links.length + p.credentials.length],
      ["timeline", p.milestones.length],
      ["gallery", p.gallery.length],
      ["team", p.team.length],
      ["internal", undefined],
    ] as [TabKey, number | undefined][]
  ).map(([key, count]) => ({ value: key, label: TAB_META[key].label, icon: TAB_META[key].icon, count: count || undefined }));

  const changeTab = (next: TabKey) => {
    setTab(next);
    // If the tab bar is stuck to the top, bring the new tab's content into view from its start.
    const container = scrollRef.current;
    const anchor = anchorRef.current;
    if (container && anchor) {
      const top = anchor.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
      if (container.scrollTop > top) container.scrollTo({ top, behavior: "smooth" });
    }
  };

  const onShareChange = (share: ProjectShare) => setProject({ ...p, share });
  const present = () => {
    if (isShared(p)) actions.present(p);
    else setSheet("present");
  };

  const menu = (
    <Menu
      width={220}
      items={[
        { label: "Edit project", icon: Pencil, onClick: () => router.push(editHref) },
        { label: "Share settings", icon: Share2, onClick: () => setSheet("share") },
        {
          label: "Copy page link",
          icon: Link2,
          onClick: () => void copyText(window.location.href).then((ok) => toast(ok ? "Page link copied" : "Couldn't copy", ok ? "success" : "error")),
        },
        { label: "Duplicate", icon: CopyPlus, onClick: () => void actions.duplicate(p, { open: true }) },
        ...(p.canManage ? (["divider", { label: "Delete project", icon: Trash2, danger: true, onClick: () => void actions.remove(p, { redirect: true }) }] as const) : []),
      ]}
      trigger={(props) => (
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href={editHref}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-white/95 text-slate-700 ring-1 ring-black/5 shadow-sm backdrop-blur-md hover:bg-white hover:text-slate-900 dark:bg-slate-900/85 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </Link>
          <button
            {...props}
            type="button"
            aria-label="More actions"
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/95 text-slate-700 ring-1 ring-black/5 shadow-sm backdrop-blur-md hover:bg-white hover:text-slate-900 dark:bg-slate-900/85 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-slate-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
          >
            <MoreHorizontal className="w-[18px] h-[18px]" />
          </button>
        </div>
      )}
    />
  );

  return (
    <div className="pb-6">
      <div className="px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6 lg:pt-8 flex flex-col gap-4 sm:gap-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-[13px] font-semibold">
          <Link href="/projects" className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 h-8 pr-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> All projects
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="truncate text-slate-800 dark:text-slate-200">{p.name}</span>
          <Link
            href={editHref}
            className="sm:hidden ml-auto shrink-0 inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold bg-white dark:bg-white/[0.05] ring-1 ring-slate-200 dark:ring-white/10 text-slate-700 dark:text-slate-200"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </Link>
        </nav>

        <Hero project={p} onPresent={present} onShare={() => setSheet("share")} menu={menu} />

        <MetricsBand metrics={p.metrics} accent={p.accent} />

        <div ref={anchorRef} />
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-6 items-start">
          {/* Main column */}
          <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
            <div className="sticky top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 py-2.5 lg:py-0 bg-white/75 dark:bg-[#0F172A]/75 backdrop-blur-xl backdrop-saturate-150 lg:bg-transparent lg:dark:bg-transparent lg:backdrop-blur-none lg:backdrop-saturate-100 border-b border-slate-200/70 dark:border-white/[0.07] lg:border-0 lg:static">
              <ChipTabs items={tabs} value={tab} onChange={changeTab} />
            </div>
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} role="tabpanel" aria-label={TAB_META[tab].label}>
              {tab === "overview" && <OverviewSection project={p} editHref={editHref} />}
              {tab === "features" && <FeaturesSection features={p.features} editHref={editHref} />}
              {tab === "tech" && <TechSection tech={p.tech} editHref={editHref} />}
              {tab === "links" && <LinksSection project={p} editHref={editHref} />}
              {tab === "timeline" && <TimelineSection milestones={p.milestones} editHref={editHref} />}
              {tab === "gallery" && <GallerySection project={p} editHref={editHref} />}
              {tab === "team" && <TeamSection team={p.team} editHref={editHref} />}
              {tab === "internal" && <InternalSection project={p} editHref={editHref} />}
            </motion.div>
          </div>

          {/* Side column (desktop: always; mobile: under Overview only) */}
          <aside className={cx("w-full lg:w-[320px] xl:w-[340px] shrink-0 flex-col gap-4", tab === "overview" ? "flex" : "hidden lg:flex")}>
            <SharePanel project={p} onManage={() => setSheet("share")} onPresent={present} />
            <Panel title="Quick facts" icon={Layers}>
              <div>
                <Fact label="Type" value={PROJECT_TYPE_LABEL[p.type]} />
                <Fact label="Industry" value={p.industry} />
                <Fact label="Client" value={p.client.company || p.client.name} />
                <Fact label="Started" value={fmtDate(p.startDate)} />
                <Fact label="Launched" value={fmtDate(p.launchDate)} />
                <Fact label="Updated" value={`${fmtTimestamp(p.updatedAt)}${p.updatedBy ? ` · ${p.updatedBy}` : ""}`} />
                <Fact
                  label="Accent"
                  value={
                    <span className="inline-flex items-center gap-1.5 capitalize">
                      <span className="w-3 h-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: accentHex(p.accent) }} />
                      {p.accent}
                    </span>
                  }
                />
              </div>
            </Panel>
            <CompletenessPanel project={p} />
          </aside>
        </div>
      </div>

      <ShareSheet open={sheet !== null} mode={sheet ?? "share"} project={p} onClose={closeSheet} onChange={onShareChange} />
    </div>
  );
}
