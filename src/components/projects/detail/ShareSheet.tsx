"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Building2, Eye, Globe, KeyRound, Link2, Lock, MonitorPlay, RefreshCw, Share2, Users, Milestone as MilestoneIcon, type LucideIcon } from "lucide-react";
import { projectsApi, showcaseUrl } from "@/lib/projects/client";
import type { ProjectDTO, ProjectShare, ShareInput } from "@/lib/projects/types";
import { Button, Modal, Toggle, cn, useFeedback } from "@/components/crm/ui";
import { CopyButton } from "@/components/projects/widgets";

type ShareKey = keyof Omit<ShareInput, "regenerate">;

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled,
  busy,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3 py-3", disabled && "opacity-60")}>
      <span className="w-9 h-9 shrink-0 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-300 flex items-center justify-center">
        <Icon className="w-4 h-4" />
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] font-bold text-slate-900 dark:text-white">{title}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">{description}</div>
      </div>
      <div className={cn(busy && "animate-pulse", (disabled || busy) && "pointer-events-none")}>
        <Toggle checked={checked} onChange={onChange} label={title} />
      </div>
    </div>
  );
}

/**
 * Manage the public client showcase link. In "present" mode the footer offers to enable
 * sharing and open the showcase in one step (popup-safe: the tab opens on click).
 */
export function ShareSheet({
  open,
  mode,
  project,
  onClose,
  onChange,
}: {
  open: boolean;
  mode: "share" | "present";
  project: ProjectDTO;
  onClose: () => void;
  onChange: (share: ProjectShare) => void;
}) {
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = React.useState<string | null>(null);
  const share = project.share;
  const enabled = !!(share.enabled && share.token);
  const url = share.token ? showcaseUrl(share.token) : "";
  const canManage = project.canManage;

  const publicLinks = project.links.filter((l) => l.isPublic).length;
  const publicLogins = project.credentials.filter((c) => c.isPublic).length;

  const update = async (key: string, data: ShareInput) => {
    if (!canManage) {
      toast("Only the project's creator or an admin can change sharing", "info");
      return null;
    }
    setBusy(key);
    try {
      const res = await projectsApi.share(project.id, data);
      onChange(res.share);
      return res.share;
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update sharing", "error");
      return null;
    } finally {
      setBusy(null);
    }
  };

  const setFlag = (key: ShareKey, value: boolean) => void update(key, { [key]: value });

  const regenerate = async () => {
    const ok = await confirm({
      title: "Create a new link?",
      message: "The current link stops working immediately. Anyone you sent it to will need the new one.",
      confirmLabel: "Create new link",
      danger: true,
    });
    if (!ok) return;
    const next = await update("regenerate", { regenerate: true, enabled: true });
    if (next) toast("New client link created");
  };

  const present = async () => {
    if (enabled && share.token) {
      window.open(`/showcase/${share.token}`, "_blank", "noopener");
      onClose();
      return;
    }
    // Open the tab during the click so popup blockers allow it, then point it at the showcase.
    const win = window.open("about:blank", "_blank");
    const next = await update("enabled", { enabled: true });
    if (next?.token && win) {
      win.opener = null;
      win.location.href = `/showcase/${next.token}`;
      toast("Sharing enabled — showcase opened in a new tab");
      onClose();
    } else {
      win?.close();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={mode === "present" ? MonitorPlay : Share2}
      title={mode === "present" ? "Present to your client" : "Share with your client"}
      description="A polished, read-only showcase page — no login needed. Budgets, internal notes, client contact details and internal links or logins are never shown."
      size="md"
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            {mode === "present" ? "Cancel" : "Done"}
          </Button>
          {mode === "present" ? (
            <Button size="sm" variant="primary" icon={MonitorPlay} loading={busy === "enabled"} disabled={!enabled && !canManage} onClick={() => void present()}>
              {enabled ? "Present now" : "Enable sharing & present"}
            </Button>
          ) : (
            enabled && (
              <a
                href={`/showcase/${share.token}`}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                Open showcase <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!canManage && (
          <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 bg-slate-50 dark:bg-white/[0.04] ring-1 ring-slate-200/70 dark:ring-white/[0.07] text-xs text-slate-600 dark:text-slate-300">
            <Lock className="w-4 h-4 shrink-0 mt-px" />
            Only the project&apos;s creator or an admin can change sharing.
          </div>
        )}

        <div
          className={cn(
            "rounded-2xl p-4 ring-1 transition-colors",
            enabled ? "bg-blue-50/70 ring-blue-200/80 dark:bg-blue-500/10 dark:ring-blue-400/20" : "bg-slate-50 ring-slate-200/70 dark:bg-white/[0.03] dark:ring-white/[0.07]"
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "w-10 h-10 shrink-0 rounded-xl flex items-center justify-center",
                enabled ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-slate-300"
              )}
            >
              {enabled ? <Globe className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">{enabled ? "Public link is on" : "Sharing is off"}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{enabled ? "Anyone with the link can view the showcase." : "Turn on to get a link you can send or present."}</div>
            </div>
            <div className={cn((!canManage || busy === "enabled") && "pointer-events-none", !canManage && "opacity-60", busy === "enabled" && "animate-pulse")}>
              <Toggle checked={enabled} onChange={(v) => void update("enabled", { enabled: v })} label="Public showcase link" />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {enabled && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="pt-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 h-10 px-3 rounded-xl bg-white dark:bg-[#0B1120]/60 ring-1 ring-slate-200 dark:ring-white/10">
                      <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate text-[13px] font-semibold text-slate-700 dark:text-slate-200 select-all">{url}</span>
                    </div>
                    <CopyButton value={url} label="Copy link" showLabel onCopied={() => toast("Client link copied")} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
                      <Eye className="w-3.5 h-3.5" /> {project.views.toLocaleString()} {project.views === 1 ? "view" : "views"}
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void regenerate()}
                        disabled={busy === "regenerate"}
                        className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className={cn("w-3.5 h-3.5", busy === "regenerate" && "animate-spin")} /> New link
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div>
          <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">On the showcase</h3>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            <ToggleRow
              icon={Building2}
              title="Client name & company"
              description="Show who the project was built for"
              checked={share.showClient}
              onChange={(v) => setFlag("showClient", v)}
              disabled={!canManage}
              busy={busy === "showClient"}
            />
            <ToggleRow
              icon={Users}
              title="Team"
              description="Credit the people who built it"
              checked={share.showTeam}
              onChange={(v) => setFlag("showTeam", v)}
              disabled={!canManage}
              busy={busy === "showTeam"}
            />
            <ToggleRow
              icon={MilestoneIcon}
              title="Timeline"
              description="Show milestones and dates"
              checked={share.showTimeline}
              onChange={(v) => setFlag("showTimeline", v)}
              disabled={!canManage}
              busy={busy === "showTimeline"}
            />
          </div>
        </div>

        <div className="rounded-2xl px-4 py-3 bg-slate-50 dark:bg-white/[0.03] ring-1 ring-slate-200/70 dark:ring-white/[0.07] flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="flex-1 min-w-0">
            <b className="tabular-nums">{publicLinks}</b> of {project.links.length} links and <b className="tabular-nums">{publicLogins}</b> of {project.credentials.length} logins are public.
          </span>
          <Link href={`/projects/${project.id}/edit#links`} className="shrink-0 font-bold text-blue-600 dark:text-blue-400 hover:underline">
            Change
          </Link>
        </div>
      </div>
    </Modal>
  );
}
