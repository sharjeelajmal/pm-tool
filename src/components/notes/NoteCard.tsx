"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Clock, Hash, Lock, MoreHorizontal, Pin, Trash2 } from "lucide-react";
import { Avatar, Checkbox, Menu, Skeleton, cn } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import type { Note, NoteAction } from "./types";
import { TONE_GLOW, TONE_SOFT, categoryColor, relativeTime, statusMeta, noteStatus, stripHtml, useLongPress, wordCount } from "./utils";

export interface NoteCardProps {
  note: Note;
  index: number;
  isBusiness: boolean;
  categoryName: string;
  assignees: string[];
  unread: number;
  now: number;
  tone: string;
  selectionMode: boolean;
  selected: boolean;
  actions: NoteAction[];
  onOpen: (note: Note) => void;
  onToggleSelect: (noteId: string) => void;
  onTogglePin: (note: Note) => void;
  onLongPress: (note: Note) => void;
  onContextMenu: (note: Note, position: { x: number; y: number }) => void;
  ref?: React.Ref<HTMLElement>;
}

export function NoteCard({
  note,
  index,
  isBusiness,
  categoryName,
  assignees,
  unread,
  now,
  tone,
  selectionMode,
  selected,
  actions,
  onOpen,
  onToggleSelect,
  onTogglePin,
  onLongPress,
  onContextMenu,
  ref,
}: NoteCardProps) {
  const locked = !!note.isLocked || !!note.pin;
  const lockedHidden = locked && !note.content;
  const preview = lockedHidden ? "" : stripHtml(note.content);
  const words = lockedHidden ? 0 : wordCount(note.content);
  const status = noteStatus(note);
  const sMeta = statusMeta(status);
  const catTone = categoryColor(note.categoryId);
  const press = useLongPress(() => onLongPress(note));
  const title = note.title || "Untitled note";

  const handleClick = () => {
    if (press.consumeFired()) return;
    if (selectionMode) onToggleSelect(note.id);
    else onOpen(note);
  };

  return (
    <motion.article
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
      transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(index, 12) * 0.025 }}
      className={cn(
        "group relative flex flex-col min-w-0 rounded-[22px] bg-white dark:bg-[#0F172A] border transition-[transform,box-shadow,border-color,background-color] duration-300 select-none",
        "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-18px_rgba(15,23,42,0.28)] dark:shadow-[0_14px_32px_-18px_rgba(0,0,0,0.75)]",
        "lg:hover:-translate-y-1 lg:hover:shadow-[0_24px_44px_-22px_rgba(37,99,235,0.38)] active:scale-[0.985]",
        selected
          ? "border-blue-500/70 ring-2 ring-blue-500/40 bg-blue-50/40 dark:bg-blue-500/[0.07]"
          : "border-slate-200/70 dark:border-white/[0.07] lg:hover:border-blue-200/80 dark:lg:hover:border-blue-500/30",
        note.isTrashed && "opacity-[0.88]"
      )}
    >
      {/* Accent bar */}
      <span aria-hidden className={cn("pointer-events-none absolute left-0 top-5 bottom-5 w-[3px] rounded-r-full", TONE_GLOW[tone] || TONE_GLOW.blue)} />

      {/* Whole-card hit area (keeps nested buttons valid & accessible) */}
      <button
        type="button"
        aria-label={selectionMode ? `${selected ? "Deselect" : "Select"} ${title}` : `Open ${title}`}
        aria-pressed={selectionMode ? selected : undefined}
        onClick={handleClick}
        onContextMenu={(e) => {
          if (selectionMode) return;
          e.preventDefault();
          // Touch long-press is handled by useLongPress (Android also fires contextmenu).
          if (press.wasTouch()) return;
          onContextMenu(note, { x: e.clientX, y: e.clientY });
        }}
        {...press.handlers}
        className="absolute inset-0 z-0 rounded-[22px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 [-webkit-touch-callout:none]"
      />

      <div className="relative z-[1] pointer-events-none flex flex-col flex-1 gap-3 p-4 sm:p-[18px]">
        {/* Header */}
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "shrink-0 w-10 h-10 rounded-[14px] flex items-center justify-center text-[15px] font-extrabold",
              note.isTrashed ? TONE_SOFT.slate : locked ? TONE_SOFT.amber : TONE_SOFT[tone] || TONE_SOFT.blue
            )}
          >
            {note.isTrashed ? <Trash2 className="w-4 h-4" /> : locked ? <Lock className="w-4 h-4" /> : title.charAt(0).toUpperCase()}
          </span>

          <div className="flex-1 min-w-0 pt-0.5">
            <h3 className="text-[15px] font-bold tracking-tight leading-snug text-slate-900 dark:text-white truncate">{title}</h3>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-slate-400 dark:text-slate-500 min-w-0">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="shrink-0">{relativeTime(note.updatedAt, now)}</span>
              {isBusiness && note.createdBy && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="truncate font-medium text-slate-500 dark:text-slate-400">{note.createdBy}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 -mr-1.5 -mt-1 shrink-0">
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center"
                title={`${unread} unread message${unread === 1 ? "" : "s"}`}
              >
                {unread > 99 ? "99+" : unread}
              </motion.span>
            )}
            {note.isPinned && !selectionMode && (
              <button
                type="button"
                onClick={() => onTogglePin(note)}
                title="Unpin"
                aria-label="Unpin note"
                className="pointer-events-auto w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5 fill-current" />
              </button>
            )}
            {selectionMode ? (
              <span className="pointer-events-auto w-8 h-8 flex items-center justify-center">
                <Checkbox checked={selected} onChange={() => onToggleSelect(note.id)} label={selected ? "Deselect note" : "Select note"} className="w-5 h-5" />
              </span>
            ) : (
              <Menu
                width={210}
                items={actions.flatMap((a) => [
                  ...(a.dividerBefore ? (["divider"] as const) : []),
                  { label: a.label, icon: a.icon, onClick: a.onSelect, danger: a.danger },
                ])}
                trigger={(p) => (
                  <button
                    {...p}
                    type="button"
                    aria-label="Note actions"
                    title="More actions"
                    className="pointer-events-auto w-9 h-9 lg:w-8 lg:h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-all cursor-pointer lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 aria-expanded:bg-slate-100 dark:aria-expanded:bg-white/10"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                )}
              />
            )}
          </div>
        </div>

        {/* Preview */}
        {lockedHidden ? (
          <div className="relative overflow-hidden rounded-xl px-3 py-2.5 bg-amber-50/80 dark:bg-amber-500/[0.08] ring-1 ring-inset ring-amber-200/60 dark:ring-amber-400/15">
            <div className="flex flex-col gap-1.5 blur-[3px] opacity-60" aria-hidden>
              <span className="h-2 rounded-full bg-amber-300/70 dark:bg-amber-400/30 w-11/12" />
              <span className="h-2 rounded-full bg-amber-300/70 dark:bg-amber-400/30 w-3/4" />
            </div>
            <span className="absolute inset-0 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-amber-700 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              Protected with a PIN
            </span>
          </div>
        ) : (
          <p className={cn("text-[13px] leading-relaxed line-clamp-3 break-words", preview ? "text-slate-500 dark:text-slate-400" : "text-slate-400/80 dark:text-slate-500 italic")}>
            {preview || "No content yet…"}
          </p>
        )}

        {/* Footer */}
        <div className="mt-auto pt-1 flex items-end justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-h-[52px] overflow-hidden">
            {isBusiness && (
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ring-1 ring-inset whitespace-nowrap", color(sMeta.color).soft)}>
                <sMeta.icon className="w-3 h-3" />
                {status}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300 whitespace-nowrap max-w-[140px]">
              <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", color(catTone).dot)} />
              <span className="truncate">{categoryName}</span>
            </span>
            {!locked && note.patientId && (
              <span className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-mono font-bold bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300 whitespace-nowrap max-w-[120px]">
                <Hash className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{note.patientId}</span>
              </span>
            )}
            {(note.tags || []).slice(0, 2).map((t, i) => (
              <span key={`${t}-${i}`} className="inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300 whitespace-nowrap">
                {t}
              </span>
            ))}
          </div>

          {isBusiness && assignees.length > 0 ? (
            <div className="flex items-center shrink-0 pl-1" title={`Assigned: ${assignees.join(", ")}`}>
              {assignees.slice(0, 3).map((u, i) => (
                <Avatar key={u} name={u} size="sm" className={cn("w-6 h-6 text-[9px] ring-2 ring-white dark:ring-[#0F172A]", i > 0 && "-ml-2")} />
              ))}
              {assignees.length > 3 && (
                <span className="-ml-2 w-6 h-6 rounded-full bg-slate-100 dark:bg-white/10 ring-2 ring-white dark:ring-[#0F172A] text-[9px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center">
                  +{assignees.length - 3}
                </span>
              )}
            </div>
          ) : words > 0 ? (
            <span className="shrink-0 text-[10.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums">{words} words</span>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}

export function NoteCardSkeleton({ i = 0 }: { i?: number }) {
  return (
    <div
      className="rounded-[22px] border border-slate-200/70 dark:border-white/[0.07] bg-white/80 dark:bg-[#0F172A]/80 p-4 sm:p-[18px] flex flex-col gap-3.5 animate-fade-up"
      style={{ animationDelay: `${i * 60}ms` }}
    >
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 rounded-[14px]" />
        <div className="flex-1 flex flex-col gap-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-2.5 w-1/3" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-2.5 w-full" />
        <Skeleton className="h-2.5 w-11/12" />
        <Skeleton className="h-2.5 w-3/5" />
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
    </div>
  );
}
