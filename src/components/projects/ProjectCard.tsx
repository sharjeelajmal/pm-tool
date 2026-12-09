"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CopyPlus,
  Eye,
  Globe,
  Link2,
  MonitorPlay,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { PROJECT_TYPE_LABEL, type ProjectDTO } from "@/lib/projects/types";
import { EASE_OUT, Menu, SPRING, Skeleton, type MenuItem } from "@/components/crm/ui";
import { LogoMark, ProjectCover, StatusPill } from "@/components/projects/visuals";
import { TYPE_ICON, accentOf, cx, fmtMonth, fmtTimestamp, isShared, liveLinkOf } from "@/components/projects/utils";
import type { ProjectActions } from "@/components/projects/useProjectActions";

/** Fields a card needs — the editor's live preview passes an unsaved draft. */
export type CardProject = Pick<
  ProjectDTO,
  "name" | "tagline" | "summary" | "status" | "type" | "industry" | "accent" | "logoUrl" | "coverUrl" | "featured" | "tech" | "links" | "launchDate" | "startDate"
> &
  Partial<Pick<ProjectDTO, "id" | "share" | "updatedAt" | "canManage">>;

function dateLine(p: CardProject) {
  if (p.launchDate) return `Launched ${fmtMonth(p.launchDate)}`;
  if (p.startDate) return `Started ${fmtMonth(p.startDate)}`;
  if (p.updatedAt) return `Updated ${fmtTimestamp(p.updatedAt)}`;
  return "Not dated yet";
}

export function TechChips({ tech, max = 4, size = "md" }: { tech: CardProject["tech"]; max?: number; size?: "sm" | "md" }) {
  if (tech.length === 0) return null;
  const shown = tech.slice(0, max);
  const rest = tech.length - shown.length;
  const chip = cx(
    "inline-flex items-center rounded-lg font-semibold whitespace-nowrap bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300",
    size === "sm" ? "h-6 px-2 text-[10.5px]" : "h-6 px-2 text-[11px]"
  );
  return (
    <div className="flex flex-wrap gap-1.5 min-w-0">
      {shown.map((t) => (
        <span key={t.id || t.name} className={cx(chip, "max-w-[9rem] truncate")}>
          {t.name}
        </span>
      ))}
      {rest > 0 && (
        <span className={cx(chip, "bg-slate-200/70 dark:bg-white/[0.1]")} title={tech.slice(max).map((t) => t.name).join(", ")}>
          +{rest}
        </span>
      )}
    </div>
  );
}

function menuItems(p: ProjectDTO, actions: ProjectActions, router: ReturnType<typeof useRouter>): (MenuItem | "divider")[] {
  const live = liveLinkOf(p.links);
  const shared = isShared(p);
  const items: (MenuItem | "divider")[] = [{ label: "Open project", icon: Eye, onClick: () => router.push(`/projects/${p.id}`) }];
  if (live) items.push({ label: live.kind === "live" ? "Open live site" : "Open demo", icon: ArrowUpRight, onClick: () => actions.openLive(p) });
  if (shared) {
    items.push({ label: "Present to client", icon: MonitorPlay, onClick: () => actions.present(p) });
    items.push({ label: "Copy client link", icon: Link2, onClick: () => void actions.copyClientLink(p) });
  }
  items.push("divider");
  items.push({ label: "Edit", icon: Pencil, onClick: () => router.push(`/projects/${p.id}/edit`) });
  items.push({ label: "Duplicate", icon: CopyPlus, onClick: () => void actions.duplicate(p), disabled: actions.busy === p.id });
  if (p.canManage) {
    items.push("divider");
    items.push({ label: "Delete", icon: Trash2, danger: true, onClick: () => void actions.remove(p) });
  }
  return items;
}

function CardMenu({ project, actions, className }: { project: ProjectDTO; actions: ProjectActions; className?: string }) {
  const router = useRouter();
  return (
    <Menu
      width={220}
      header={project.name}
      items={menuItems(project, actions, router)}
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={`Actions for ${project.name}`}
          className={cx(
            "w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:opacity-100 aria-expanded:opacity-100",
            className
          )}
        >
          <MoreHorizontal className="w-[18px] h-[18px]" />
        </button>
      )}
    />
  );
}

/** Subtle 3D tilt that follows a mouse pointer (desktop only, off for reduced motion). */
function useTilt(enabled: boolean) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 200, damping: 20 });
  const sy = useSpring(my, { stiffness: 200, damping: 20 });
  const rotateY = useTransform(sx, [0, 1], [-5, 5]);
  const rotateX = useTransform(sy, [0, 1], [4, -4]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(520px circle at ${gx} ${gy}, rgba(255,255,255,0.16), transparent 42%)`;
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!enabled || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onPointerLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };
  return { rotateX, rotateY, glare, onPointerMove, onPointerLeave };
}

export function ProjectCard({
  project,
  actions,
  index = 0,
  preview,
}: {
  project: CardProject;
  actions?: ProjectActions;
  index?: number;
  /** Editor live preview: no links or menu. */
  preview?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const tilt = useTilt(!reduce && !preview);
  const p = project;
  const full = !preview && p.id && actions ? (p as ProjectDTO) : null;
  const TypeIcon = TYPE_ICON[p.type] || TYPE_ICON.other;
  const live = liveLinkOf(p.links);
  const shared = !!p.share && isShared(p as ProjectDTO);
  const accent = accentOf(p.accent);

  return (
    <motion.article
      initial={reduce || preview ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT, delay: Math.min(index, 10) * 0.05 }}
      className="group relative h-full [perspective:1000px]"
    >
      <motion.div
        style={reduce || preview ? undefined : { rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        whileHover={reduce || preview ? undefined : { y: -6 }}
        transition={SPRING}
        className={cx(
          "relative h-full flex flex-col rounded-[26px] bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.07]",
          "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_36px_-22px_rgba(15,23,42,0.35)] transition-shadow duration-300",
          !preview && "hover:shadow-[0_34px_64px_-30px_rgba(15,23,42,0.5)] dark:hover:shadow-[0_34px_64px_-30px_rgba(0,0,0,0.9)] focus-within:ring-2 focus-within:ring-blue-500/40"
        )}
      >
        {/* Cover */}
        <div className="relative p-2 pb-0">
          <ProjectCover
            name={p.name || "Untitled project"}
            accent={p.accent}
            logoUrl={p.logoUrl}
            coverUrl={p.coverUrl}
            markSize={64}
            className="aspect-[16/10] rounded-[20px] [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]"
          />
          {p.coverUrl && (
            <span className="absolute left-5 bottom-3">
              <LogoMark name={p.name} logoUrl={p.logoUrl} accent={p.accent} size={42} />
            </span>
          )}
          {shared && (
            <span className="absolute right-5 bottom-3.5 inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-bold bg-white/90 text-slate-800 dark:bg-slate-950/70 dark:text-white backdrop-blur-md shadow-sm">
              <Globe className="w-3 h-3 text-blue-600 dark:text-blue-400" /> Shared
            </span>
          )}
          <div className="absolute inset-x-5 top-5 z-10 flex items-start justify-between gap-2 pointer-events-none">
            <StatusPill status={p.status} onMedia size="sm" />
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {p.featured && (
                <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-white/90 text-slate-800 dark:bg-slate-950/70 dark:text-white backdrop-blur-md ring-1 ring-black/5 dark:ring-white/10 text-[10.5px] font-bold shadow-sm" title="Featured project">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                  <span className="hidden sm:inline">Featured</span>
                </span>
              )}
              {full && actions && (
                <CardMenu
                  project={full}
                  actions={actions}
                  className="-mt-1.5 bg-white/90 text-slate-700 dark:bg-slate-950/70 dark:text-white backdrop-blur-md shadow-sm hover:bg-white dark:hover:bg-slate-900 lg:pointer-fine:opacity-0 lg:pointer-fine:group-hover:opacity-100 lg:pointer-fine:group-focus-within:opacity-100 lg:pointer-fine:focus-visible:opacity-100 lg:pointer-fine:aria-expanded:opacity-100"
                />
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col gap-2 p-4 sm:p-5 pt-3.5 sm:pt-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 min-w-0">
            <TypeIcon className={cx("w-3.5 h-3.5 shrink-0", accent.text)} />
            <span className="truncate">
              {PROJECT_TYPE_LABEL[p.type]}
              {p.industry ? ` · ${p.industry}` : ""}
            </span>
          </div>
          <h3 className="text-[17px] font-extrabold tracking-tight leading-snug text-slate-900 dark:text-white truncate">
            {full ? (
              <Link
                href={`/projects/${full.id}`}
                className="focus-visible:outline-none after:absolute after:inset-0 after:rounded-[26px] after:z-[1]"
              >
                {p.name}
              </Link>
            ) : (
              p.name || "Untitled project"
            )}
          </h3>
          <p className="text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2.6em]">
            {p.tagline || p.summary || <span className="italic text-slate-400">No tagline yet</span>}
          </p>
          <TechChips tech={p.tech} />
          <div className="mt-auto pt-3.5 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06]">
            <span className="flex items-center gap-1.5 min-w-0 text-[11.5px] font-semibold text-slate-400">
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{dateLine(p)}</span>
            </span>
            <div className="ml-auto relative z-10 flex items-center gap-1.5">
              {full && shared && actions && (
                <button
                  type="button"
                  onClick={() => void actions.copyClientLink(full)}
                  aria-label="Copy client link"
                  title="Copy client link"
                  className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100/80 hover:bg-slate-200/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] cursor-pointer transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
                >
                  <Link2 className="w-4 h-4" />
                </button>
              )}
              {live && (
                <a
                  href={preview ? undefined : live.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={preview || undefined}
                  className={cx(
                    "inline-flex items-center gap-1 h-10 sm:h-9 px-3 rounded-xl text-xs font-bold transition-colors active:scale-95",
                    "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500 dark:hover:text-white",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                  )}
                >
                  {live.kind === "live" ? "Open live" : "Demo"}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {!reduce && !preview && (
          <motion.div
            aria-hidden
            style={{ backgroundImage: tilt.glare }}
            className="pointer-events-none absolute inset-0 rounded-[26px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 mix-blend-soft-light"
          />
        )}
      </motion.div>
    </motion.article>
  );
}

export function ProjectRow({ project, actions, index = 0 }: { project: ProjectDTO; actions: ProjectActions; index?: number }) {
  const reduce = !!useReducedMotion();
  const p = project;
  const live = liveLinkOf(p.links);
  const TypeIcon = TYPE_ICON[p.type] || TYPE_ICON.other;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT, delay: Math.min(index, 12) * 0.035 }}
      className="group relative flex items-center gap-3 sm:gap-4 p-2 pr-2.5 sm:pr-3 rounded-2xl bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.07] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_18px_36px_-22px_rgba(15,23,42,0.45)] hover:-translate-y-px transition-all duration-300 focus-within:ring-2 focus-within:ring-blue-500/40"
    >
      <ProjectCover
        name={p.name}
        accent={p.accent}
        logoUrl={p.logoUrl}
        coverUrl={p.coverUrl}
        markSize={30}
        className="w-[72px] h-[54px] sm:w-[92px] sm:h-[62px] rounded-xl shrink-0"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link
            href={`/projects/${p.id}`}
            className="truncate text-[14.5px] font-extrabold tracking-tight text-slate-900 dark:text-white focus-visible:outline-none after:absolute after:inset-0 after:rounded-2xl after:z-[1]"
          >
            {p.name}
          </Link>
          {p.featured && <Star className="w-3.5 h-3.5 shrink-0 text-amber-500 fill-amber-400" aria-label="Featured" />}
          {isShared(p) && <Globe className="w-3.5 h-3.5 shrink-0 text-blue-500" aria-label="Shared with clients" />}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{p.tagline || p.summary || PROJECT_TYPE_LABEL[p.type]}</p>
        <div className="mt-1.5 flex items-center gap-2 sm:hidden">
          <StatusPill status={p.status} size="sm" />
        </div>
      </div>
      <div className="hidden xl:flex items-center gap-1.5 w-40 shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400 min-w-0">
        <TypeIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{PROJECT_TYPE_LABEL[p.type]}</span>
      </div>
      <div className="hidden md:block w-44 shrink-0">
        <TechChips tech={p.tech} max={2} size="sm" />
      </div>
      <div className="hidden sm:flex w-32 shrink-0">
        <StatusPill status={p.status} size="sm" />
      </div>
      <div className="hidden lg:block w-28 shrink-0 text-xs font-semibold text-slate-400 truncate">{p.launchDate ? fmtMonth(p.launchDate) : "—"}</div>
      <div className="relative z-10 flex items-center justify-end gap-1 shrink-0 md:w-[76px]">
        {live && (
          <a
            href={live.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${p.name} live`}
            title="Open live"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
          >
            <ArrowUpRight className="w-4 h-4" />
          </a>
        )}
        <CardMenu project={p} actions={actions} className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] rounded-xl" />
      </div>
    </motion.div>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="rounded-[26px] bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.07] p-2" aria-hidden>
      <Skeleton className="aspect-[16/10] rounded-[20px]" />
      <div className="p-3 sm:p-4 flex flex-col gap-3">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <div className="flex gap-1.5">
          <Skeleton className="h-6 w-14" />
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-12" />
        </div>
        <Skeleton className="h-9 w-full mt-2" />
      </div>
    </div>
  );
}

export function ProjectRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-2 rounded-2xl bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.07]" aria-hidden>
      <Skeleton className="w-[72px] h-[54px] sm:w-[92px] sm:h-[62px] rounded-xl" />
      <div className="flex-1 flex flex-col gap-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <Skeleton className="hidden sm:block h-6 w-24 rounded-full" />
    </div>
  );
}
