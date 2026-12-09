"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CircleCheck,
  Eye,
  Globe,
  ImageIcon,
  KeyRound,
  Layers,
  Lightbulb,
  Link2,
  ListChecks,
  Lock,
  Mail,
  MapPin,
  Milestone as MilestoneIcon,
  Pencil,
  Phone,
  ShieldAlert,
  StickyNote,
  Tag,
  Target,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  FEATURE_STATUSES,
  TECH_GROUPS,
  TECH_GROUP_LABEL,
  type ProjectDTO,
  type ProjectFeature,
  type ProjectMember,
  type ProjectMetric,
  type ProjectMilestone,
  type ProjectTech,
} from "@/lib/projects/types";
import { Avatar, EASE_OUT } from "@/components/crm/ui";
import { CredentialCard, GalleryGrid, LinkCard } from "@/components/projects/widgets";
import { FEATURE_STATUS_META, MILESTONE_STATUS_META, TECH_ICON, accentHex, cx, fmtDate, fmtMoney, fmtTimestamp, hostOf } from "@/components/projects/utils";

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

export function Panel({ title, icon: Icon, action, children, className }: { title?: string; icon?: LucideIcon; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("surface-card p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="flex items-center gap-2 mb-3.5">
          {Icon && <Icon className="w-4 h-4 text-slate-400" />}
          <h3 className="flex-1 min-w-0 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SectionEmpty({ icon: Icon, title, text, editHref, canEdit = true }: { icon: LucideIcon; title: string; text: string; editHref: string; canEdit?: boolean }) {
  return (
    <div className="surface-card px-5 py-10 flex flex-col items-center text-center">
      <span className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-400 flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </span>
      <h3 className="text-sm font-bold text-slate-800 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">{text}</p>
      {canEdit && (
        <Link
          href={editHref}
          className="mt-4 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
        >
          <Pencil className="w-3.5 h-3.5" /> Add it now
        </Link>
      )}
    </div>
  );
}

function useStagger() {
  const reduce = useReducedMotion();
  return (i: number) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: EASE_OUT, delay: Math.min(i, 12) * 0.04 } };
}

/* ------------------------------------------------------------------ */
/* Metrics band                                                        */
/* ------------------------------------------------------------------ */

export function MetricsBand({ metrics, accent }: { metrics: ProjectMetric[]; accent: string }) {
  const stagger = useStagger();
  if (metrics.length === 0) return null;
  return (
    <div className={cx("grid gap-2.5 sm:gap-3", metrics.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : metrics.length === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2")}>
      {metrics.map((m, i) => (
        <motion.div key={m.id} {...stagger(i)} className="surface-card px-4 py-4 sm:px-5 sm:py-5">
          <span aria-hidden className="block w-6 h-1 rounded-full mb-3" style={{ backgroundColor: accentHex(accent) }} />
          <div className="text-[24px] sm:text-[30px] font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">{m.value}</div>
          <div className="mt-2 text-[12px] sm:text-[13px] font-semibold text-slate-500 dark:text-slate-400">{m.label}</div>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

const STORY: { key: "problem" | "solution" | "results"; label: string; icon: LucideIcon; tone: string }[] = [
  { key: "problem", label: "The challenge", icon: Target, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" },
  { key: "solution", label: "What we built", icon: Lightbulb, tone: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300" },
  { key: "results", label: "The results", icon: TrendingUp, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
];

export function OverviewSection({ project, editHref }: { project: ProjectDTO; editHref: string }) {
  const stagger = useStagger();
  const story = STORY.filter((s) => project.overview[s.key]?.trim());
  const nothing = !project.summary && story.length === 0 && project.tags.length === 0;
  if (nothing) {
    return <SectionEmpty icon={Lightbulb} title="Tell the story" text="Add a summary and the client's challenge, your solution and the results — it's what clients remember." editHref={`${editHref}#story`} />;
  }
  return (
    <div className="flex flex-col gap-4">
      {project.summary && (
        <motion.div {...stagger(0)} className="surface-card p-5 sm:p-6">
          <p className="text-[15px] sm:text-base leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">{project.summary}</p>
        </motion.div>
      )}
      {story.length > 0 && (
        <div className="relative flex flex-col gap-3">
          {story.map((s, i) => (
            <motion.div key={s.key} {...stagger(i + 1)} className="relative surface-card p-5 sm:p-6 flex gap-4">
              <div className="flex flex-col items-center">
                <span className={cx("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0", s.tone)}>
                  <s.icon className="w-5 h-5" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-bold tabular-nums text-slate-400">0{i + 1}</span>
                  <h3 className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">{s.label}</h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">{project.overview[s.key]}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      {project.tags.length > 0 && (
        <motion.div {...stagger(5)} className="flex flex-wrap items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
          {project.tags.map((t) => (
            <span key={t} className="h-7 px-2.5 rounded-full inline-flex items-center text-xs font-semibold bg-white dark:bg-white/[0.05] ring-1 ring-slate-200/80 dark:ring-white/[0.08] text-slate-600 dark:text-slate-300">
              #{t}
            </span>
          ))}
        </motion.div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Features                                                            */
/* ------------------------------------------------------------------ */

export function FeaturesSection({ features, editHref }: { features: ProjectFeature[]; editHref: string }) {
  const stagger = useStagger();
  if (features.length === 0) {
    return <SectionEmpty icon={ListChecks} title="No features listed" text="List what the product does — clients scan this first." editHref={`${editHref}#features`} />;
  }
  const counts = Object.fromEntries(FEATURE_STATUSES.map((s) => [s, features.filter((f) => f.status === s).length])) as Record<(typeof FEATURE_STATUSES)[number], number>;
  const pct = Math.round((counts.done / features.length) * 100);
  return (
    <div className="flex flex-col gap-4">
      <div className="surface-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap text-xs font-semibold text-slate-500 dark:text-slate-400">
            {FEATURE_STATUSES.map((s) =>
              counts[s] ? (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <span className={cx("w-2 h-2 rounded-full", FEATURE_STATUS_META[s].dot)} />
                  {counts[s]} {FEATURE_STATUS_META[s].label.toLowerCase()}
                </span>
              ) : null
            )}
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">{pct}% shipped</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden flex">
          <motion.span initial={{ width: 0 }} animate={{ width: `${(counts.done / features.length) * 100}%` }} transition={{ duration: 0.9, ease: EASE_OUT }} className="h-full bg-emerald-500" />
          <motion.span initial={{ width: 0 }} animate={{ width: `${(counts.in_progress / features.length) * 100}%` }} transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.1 }} className="h-full bg-amber-400" />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {features.map((f, i) => {
          const meta = FEATURE_STATUS_META[f.status] || FEATURE_STATUS_META.done;
          return (
            <motion.div key={f.id} {...stagger(i)} className="surface-card p-4 flex gap-3">
              <span className={cx("mt-0.5 w-8 h-8 shrink-0 rounded-xl flex items-center justify-center", f.status === "done" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400")}>
                <CircleCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2 justify-between">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{f.title}</h4>
                  {f.status !== "done" && <span className={cx("shrink-0 h-5 px-1.5 rounded-md text-[10px] font-bold ring-1 ring-inset inline-flex items-center", meta.soft)}>{meta.label}</span>}
                </div>
                {f.description && <p className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">{f.description}</p>}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tech stack                                                          */
/* ------------------------------------------------------------------ */

export function groupTech(tech: ProjectTech[]) {
  return TECH_GROUPS.map((g) => ({ group: g, items: tech.filter((t) => t.group === g) })).filter((g) => g.items.length > 0);
}

export function TechSection({ tech, editHref }: { tech: ProjectTech[]; editHref: string }) {
  const stagger = useStagger();
  if (tech.length === 0) {
    return <SectionEmpty icon={Layers} title="No tech stack yet" text="Add the frameworks, databases and services this project runs on." editHref={`${editHref}#tech`} />;
  }
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {groupTech(tech).map(({ group, items }, i) => {
        const Icon = TECH_ICON[group];
        return (
          <motion.div key={group} {...stagger(i)} className="surface-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{TECH_GROUP_LABEL[group]}</h4>
              <span className="ml-auto text-[11px] font-bold text-slate-400 tabular-nums">{items.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {items.map((t) => (
                <span key={t.id} className="h-8 px-3 rounded-xl inline-flex items-center text-[13px] font-semibold bg-slate-50 dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/[0.07] text-slate-700 dark:text-slate-200">
                  {t.name}
                </span>
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Links & access                                                      */
/* ------------------------------------------------------------------ */

export function LinksSection({ project, editHref }: { project: ProjectDTO; editHref: string }) {
  const stagger = useStagger();
  const { links, credentials } = project;
  if (links.length === 0 && credentials.length === 0) {
    return <SectionEmpty icon={Link2} title="No links or logins yet" text="Add the live site, demo, admin panel, repo and demo logins so anyone can open the project." editHref={`${editHref}#links`} />;
  }
  return (
    <div className="flex flex-col gap-5">
      {links.length > 0 && (
        <div>
          <h3 className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500 flex items-center gap-2">
            <Globe className="w-3.5 h-3.5" /> Links <span className="tabular-nums">{links.length}</span>
          </h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {links.map((l, i) => (
              <motion.div key={l.id} {...stagger(i)}>
                <LinkCard link={l} showVisibility />
              </motion.div>
            ))}
          </div>
        </div>
      )}
      {credentials.length > 0 && (
        <div>
          <h3 className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500 flex items-center gap-2">
            <KeyRound className="w-3.5 h-3.5" /> Access & logins <span className="tabular-nums">{credentials.length}</span>
          </h3>
          <div className="grid md:grid-cols-2 gap-2.5">
            {credentials.map((c, i) => (
              <motion.div key={c.id} {...stagger(i)}>
                <CredentialCard credential={c} showVisibility />
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */

export function Timeline({ milestones }: { milestones: ProjectMilestone[] }) {
  const stagger = useStagger();
  return (
    <ol className="relative flex flex-col">
      {milestones.map((m, i) => {
        const meta = MILESTONE_STATUS_META[m.status] || MILESTONE_STATUS_META.upcoming;
        const last = i === milestones.length - 1;
        return (
          <motion.li key={m.id} {...stagger(i)} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && (
              <span
                aria-hidden
                className={cx("absolute left-[15px] top-9 bottom-0 w-0.5 rounded-full", m.status === "done" ? "bg-emerald-300 dark:bg-emerald-500/40" : "bg-slate-200 dark:bg-white/10")}
              />
            )}
            <span className="relative w-8 h-8 shrink-0 flex items-center justify-center">
              {m.status === "in_progress" && <span className="absolute inset-0 rounded-full bg-blue-500/25 animate-ping motion-reduce:animate-none" />}
              <span
                className={cx(
                  "relative w-8 h-8 rounded-full flex items-center justify-center ring-4 ring-[var(--app-bg)]",
                  m.status === "done"
                    ? "bg-emerald-500 text-white"
                    : m.status === "in_progress"
                      ? "bg-blue-600 text-white"
                      : "bg-white dark:bg-[#0F172A] border-2 border-dashed border-slate-300 dark:border-white/20 text-slate-400"
                )}
              >
                {m.status === "done" ? <CircleCheck className="w-4 h-4" /> : <MilestoneIcon className="w-4 h-4" />}
              </span>
            </span>
            <div className="flex-1 min-w-0 surface-card p-4">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{m.title}</h4>
                <span className={cx("h-5 px-1.5 rounded-md text-[10px] font-bold ring-1 ring-inset inline-flex items-center", meta.soft)}>{meta.label}</span>
              </div>
              {m.date && (
                <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                  <CalendarDays className="w-3.5 h-3.5" /> {fmtDate(m.date)}
                </div>
              )}
              {m.description && <p className="mt-2 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">{m.description}</p>}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

export function TimelineSection({ milestones, editHref }: { milestones: ProjectMilestone[]; editHref: string }) {
  if (milestones.length === 0) {
    return <SectionEmpty icon={MilestoneIcon} title="No milestones yet" text="Map kickoff, MVP, launch and what's next — a timeline builds trust." editHref={`${editHref}#timeline`} />;
  }
  return <Timeline milestones={milestones} />;
}

/* ------------------------------------------------------------------ */
/* Gallery & team                                                      */
/* ------------------------------------------------------------------ */

export function GallerySection({ project, editHref }: { project: ProjectDTO; editHref: string }) {
  if (project.gallery.length === 0) {
    return <SectionEmpty icon={ImageIcon} title="No screenshots yet" text="Upload screenshots — they make the showcase page shine." editHref={`${editHref}#media`} />;
  }
  return <GalleryGrid images={project.gallery} title={project.name} />;
}

export function TeamGrid({ team }: { team: ProjectMember[] }) {
  const stagger = useStagger();
  return (
    <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {team.map((m, i) => (
        <motion.div key={m.id} {...stagger(i)} className="surface-card p-3.5 flex items-center gap-3">
          <Avatar name={m.name} size="md" className="w-11 h-11 text-sm" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{m.name}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.role || "Team member"}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export function TeamSection({ team, editHref }: { team: ProjectMember[]; editHref: string }) {
  if (team.length === 0) {
    return <SectionEmpty icon={Users} title="No team listed" text="Credit the people who built it — names and roles." editHref={`${editHref}#team`} />;
  }
  return <TeamGrid team={team} />;
}

/* ------------------------------------------------------------------ */
/* Internal                                                            */
/* ------------------------------------------------------------------ */

function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-100 dark:border-white/[0.05] last:border-0">
      <Icon className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
      <span className="w-24 shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      <span className="flex-1 min-w-0 text-[13px] font-semibold text-slate-800 dark:text-slate-100 break-words">{children}</span>
    </div>
  );
}

export function InternalSection({ project, editHref }: { project: ProjectDTO; editHref: string }) {
  const c = project.client;
  const hasClient = !!(c.name || c.company || c.country || c.email || c.phone || c.website);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-2xl px-4 py-3.5 bg-amber-50 ring-1 ring-amber-200/80 text-amber-900 dark:bg-amber-500/10 dark:ring-amber-400/20 dark:text-amber-200">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="text-[13px]">
          <b>Internal only.</b> Client contact details, budget and notes are never shown on the client showcase.
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Panel title="Client contact" icon={Building2} action={<Link href={`${editHref}#client`} className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">Edit</Link>}>
          {hasClient ? (
            <div>
              {c.name && <InfoRow icon={UserRound} label="Contact">{c.name}</InfoRow>}
              {c.company && <InfoRow icon={Building2} label="Company">{c.company}</InfoRow>}
              {c.country && <InfoRow icon={MapPin} label="Country">{c.country}</InfoRow>}
              {c.email && (
                <InfoRow icon={Mail} label="Email">
                  <a href={`mailto:${c.email}`} className="text-blue-600 dark:text-blue-400 hover:underline">{c.email}</a>
                </InfoRow>
              )}
              {c.phone && (
                <InfoRow icon={Phone} label="Phone">
                  <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="text-blue-600 dark:text-blue-400 hover:underline">{c.phone}</a>
                </InfoRow>
              )}
              {c.website && (
                <InfoRow icon={Globe} label="Website">
                  <a href={c.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline">
                    {hostOf(c.website)} <ArrowUpRight className="w-3 h-3" />
                  </a>
                </InfoRow>
              )}
            </div>
          ) : (
            <p className="text-[13px] text-slate-400">No client details yet.</p>
          )}
        </Panel>

        <Panel title="Budget" icon={Wallet}>
          {project.budget && project.budget.amount > 0 ? (
            <div>
              <div className="text-[30px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">{fmtMoney(project.budget.amount, project.budget.currency)}</div>
              <div className="mt-1.5 text-xs font-semibold text-slate-400">{project.budget.currency || "USD"} · contract value</div>
            </div>
          ) : (
            <p className="text-[13px] text-slate-400">No budget recorded.</p>
          )}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.05]">
            <InfoRow icon={Eye} label="Showcase views">
              <span className="tabular-nums">{project.views.toLocaleString()}</span>
            </InfoRow>
            <InfoRow icon={UserRound} label="Created">
              {project.createdBy || "—"} · {fmtTimestamp(project.createdAt)}
            </InfoRow>
            <InfoRow icon={Pencil} label="Updated">
              {project.updatedBy || "—"} · {fmtTimestamp(project.updatedAt)}
            </InfoRow>
          </div>
        </Panel>
      </div>

      <Panel title="Internal notes" icon={StickyNote}>
        {project.internalNotes ? (
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">{project.internalNotes}</p>
        ) : (
          <p className="text-[13px] text-slate-400 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" /> Nothing yet — hosting details, renewals, handover notes…
          </p>
        )}
      </Panel>
    </div>
  );
}
