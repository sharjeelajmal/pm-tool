"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Delete, FileText, Hash, KeyRound, Lock, LockOpen, Pin, Search, ShieldCheck, Tag, Trash2, User, Users } from "lucide-react";
import { Avatar, Badge, Button, Input, Modal, Spinner, cn } from "@/components/crm/ui";
import { CategorySelect } from "@/components/CategorySelect";
import { StatusSelect } from "@/components/StatusSelect";
import { UserAssignSelect } from "@/components/UserAssignSelect";
import type { Category, DeleteDialogState, Note, WorkspaceUser } from "./types";
import { TONE_SOFT, formatFullDate, noteTone, relativeTime, stripHtml, useSticky, wordCount } from "./utils";

function DangerIllustration({ icon: Icon = Trash2 }: { icon?: typeof Trash2 }) {
  return (
    <motion.div
      initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.05 }}
      className="relative mx-auto w-16 h-16"
    >
      <span className="absolute inset-0 rounded-full bg-rose-500/10 animate-ping [animation-duration:2.4s]" />
      <span className="absolute inset-1 rounded-[20px] rotate-6 bg-rose-50 dark:bg-rose-500/15" />
      <span className="absolute inset-1 rounded-[20px] flex items-center justify-center">
        <Icon className="w-7 h-7 text-rose-600 dark:text-rose-300" />
      </span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Delete notes                                                        */
/* ------------------------------------------------------------------ */

export function DeleteNotesDialog({
  dialog,
  busy,
  onCancel,
  onConfirm,
}: {
  dialog: DeleteDialogState | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const shown = useSticky(dialog);
  const many = (shown?.noteIds.length || 0) > 1;
  return (
    <Modal
      open={!!dialog}
      onClose={() => !busy && onCancel()}
      title={shown?.permanent ? "Delete permanently" : "Move to trash"}
      size="sm"
      footer={
        <>
          <Button onClick={onCancel} disabled={busy}>
            {many ? "Keep notes" : "Keep note"}
          </Button>
          <Button variant="danger" icon={Trash2} loading={busy} onClick={onConfirm}>
            {busy ? "Deleting…" : shown?.permanent ? "Delete forever" : "Move to trash"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center gap-4 py-2">
        <DangerIllustration />
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{shown?.title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">{shown?.subtitle}</p>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Delete category                                                     */
/* ------------------------------------------------------------------ */

export function DeleteCategoryDialog({
  category,
  busy,
  onCancel,
  onConfirm,
}: {
  category: { id: string; name: string; noteCount: number } | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const shown = useSticky(category);
  const count = shown?.noteCount || 0;
  return (
    <Modal
      open={!!category}
      onClose={() => !busy && onCancel()}
      title="Delete category"
      size="sm"
      footer={
        <>
          <Button onClick={onCancel} disabled={busy}>
            Keep category
          </Button>
          <Button variant="danger" icon={Trash2} loading={busy} onClick={onConfirm}>
            {busy ? "Deleting…" : count > 0 ? "Delete all" : "Delete"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center gap-4 py-2">
        <DangerIllustration />
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">Delete “{shown?.name}”?</h3>
          {count > 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This category has{" "}
              <span className="inline-flex px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold">
                {count} note{count === 1 ? "" : "s"}
              </span>{" "}
              — they will be deleted together with it.
            </p>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-300">This category is empty.</p>
          )}
          <p className="text-xs text-slate-400 dark:text-slate-500">This permanently removes the category{count > 0 ? " and all of its notes" : ""}.</p>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* PIN keypad                                                          */
/* ------------------------------------------------------------------ */

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinPadDialog({
  open,
  value,
  error,
  verifying,
  noteTitle,
  onDigit,
  onBackspace,
  onCancel,
}: {
  open: boolean;
  value: string;
  error: string;
  verifying: boolean;
  noteTitle?: string;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onCancel: () => void;
}) {
  // Physical keyboard input (digits + backspace). Escape is handled by the modal.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9") onDigit(e.key);
      else if (e.key === "Backspace") onBackspace();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onDigit, onBackspace]);

  const keyClass =
    "h-14 sm:h-[52px] rounded-2xl text-xl font-bold text-slate-800 dark:text-slate-100 bg-slate-100/80 dark:bg-white/[0.06] hover:bg-slate-200/70 dark:hover:bg-white/10 active:scale-95 active:bg-blue-100 dark:active:bg-blue-500/20 transition-all cursor-pointer disabled:opacity-50 select-none";

  return (
    <Modal open={open} onClose={onCancel} title="Unlock note" description={noteTitle ? `“${noteTitle}” is protected with a PIN` : "This note is protected with a PIN"} size="sm">
      <div className="flex flex-col items-center gap-5">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 20 }}
          className="w-14 h-14 rounded-[18px] bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center"
        >
          {verifying ? <Spinner className="w-6 h-6 text-amber-600 dark:text-amber-300" /> : <KeyRound className="w-6 h-6" />}
        </motion.div>

        <motion.div
          key={error || "ok"}
          animate={error ? { x: [0, -10, 10, -7, 7, -3, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
          className="flex items-center gap-4"
          aria-label={`${value.length} of 4 digits entered`}
        >
          {[0, 1, 2, 3].map((i) => {
            const filled = value.length > i;
            return (
              <motion.span
                key={i}
                animate={filled ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "w-3.5 h-3.5 rounded-full border-2 transition-colors duration-150",
                  error ? "border-rose-400" : filled ? "bg-blue-600 border-blue-600 dark:bg-blue-500 dark:border-blue-500" : "border-slate-300 dark:border-slate-600"
                )}
              />
            );
          })}
        </motion.div>

        <div className="h-4 -my-1">
          <AnimatePresence mode="wait">
            {error && (
              <motion.p key={error} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs font-bold text-rose-500 text-center">
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[280px]">
          {KEYPAD.map((d) => (
            <button key={d} type="button" onClick={() => onDigit(d)} disabled={verifying} className={keyClass}>
              {d}
            </button>
          ))}
          <button type="button" onClick={onCancel} disabled={verifying} className="h-14 sm:h-[52px] rounded-2xl text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={() => onDigit("0")} disabled={verifying} className={keyClass}>
            0
          </button>
          <button
            type="button"
            onClick={onBackspace}
            disabled={verifying || value.length === 0}
            aria-label="Delete digit"
            className="h-14 sm:h-[52px] rounded-2xl flex items-center justify-center text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Lock settings                                                       */
/* ------------------------------------------------------------------ */

export function LockSettingsDialog({
  open,
  hasPin,
  value,
  error,
  onChange,
  onApply,
  onRemove,
  onClose,
}: {
  open: boolean;
  hasPin: boolean;
  value: string;
  error: string;
  onChange: (value: string) => void;
  onApply: () => Promise<void> | void;
  onRemove: () => Promise<void> | void;
  onClose: () => void;
}) {
  const [busy, setBusy] = React.useState<"apply" | "remove" | null>(null);
  const run = async (kind: "apply" | "remove") => {
    setBusy(kind);
    try {
      await (kind === "apply" ? onApply() : onRemove());
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title={hasPin ? "Change note PIN" : "Lock this note"}
      description={hasPin ? "Set a new 4-digit PIN or remove the lock." : "You will need the PIN to open this note again."}
      icon={Lock}
      size="sm"
      footer={
        <>
          {hasPin && (
            <Button variant="ghost" icon={LockOpen} loading={busy === "remove"} disabled={!!busy} onClick={() => void run("remove")} className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10">
              Remove lock
            </Button>
          )}
          <Button variant="primary" icon={ShieldCheck} loading={busy === "apply"} disabled={!!busy} onClick={() => void run("apply")}>
            {hasPin ? "Update PIN" : "Apply lock"}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void run("apply");
        }}
        className="flex flex-col gap-3"
      >
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{hasPin ? "New 4-digit PIN" : "4-digit PIN"}</label>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          autoFocus
          placeholder="••••"
          value={value}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length <= 4) onChange(v);
          }}
          className={cn(
            "w-full h-14 rounded-2xl text-center font-mono text-2xl tracking-[0.6em] pl-[0.6em] bg-slate-50 dark:bg-[#0B1120]/60 border text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 outline-none transition-[border-color,box-shadow] focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500",
            error ? "border-rose-400" : "border-slate-200 dark:border-white/10"
          )}
        />
        <div className="flex items-center justify-center gap-2" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("h-1 w-8 rounded-full transition-colors", value.length > i ? "bg-blue-500" : "bg-slate-200 dark:bg-white/10")} />
          ))}
        </div>
        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="text-xs font-bold text-rose-500 text-center">
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Note details (mobile home of the metadata controls)                 */
/* ------------------------------------------------------------------ */

function InfoRow({ icon: Icon, label, children }: { icon: typeof User; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 min-h-[52px] py-2">
      <span className="w-8 h-8 rounded-[10px] bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </span>
      <span className="w-24 shrink-0 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      <div className="flex-1 min-w-0 flex justify-end">{children}</div>
    </div>
  );
}

export function NoteInfoSheet({
  open,
  onClose,
  note,
  isBusiness,
  categories,
  usersList,
  collaborators,
  now,
  onPatientIdChange,
  onCategoryChange,
  onStatusChange,
  onAssignedChange,
}: {
  open: boolean;
  onClose: () => void;
  note: Note | undefined;
  isBusiness: boolean;
  categories: Category[];
  usersList: WorkspaceUser[];
  collaborators: string[];
  now: number;
  onPatientIdChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onAssignedChange: (value: string[]) => void;
}) {
  return (
    <Modal open={open && !!note} onClose={onClose} title="Note details" description={note?.title || "Untitled note"} icon={FileText} size="md">
      {note && (
        <div className="flex flex-col divide-y divide-slate-100 dark:divide-white/[0.06] -my-2">
          <InfoRow icon={Tag} label="Category">
            <CategorySelect categories={categories} value={note.categoryId || "general"} onChange={onCategoryChange} />
          </InfoRow>
          {isBusiness && (
            <InfoRow icon={ShieldCheck} label="Status">
              <StatusSelect value={note.status || "Pending"} onChange={onStatusChange} />
            </InfoRow>
          )}
          {isBusiness && usersList.length > 0 && (
            <InfoRow icon={Users} label="Assigned">
              <UserAssignSelect users={usersList} selectedUsernames={note.assignedTo || []} onChange={onAssignedChange} />
            </InfoRow>
          )}
          <InfoRow icon={Hash} label="Reference">
            <Input
              value={note.patientId || ""}
              onChange={(e) => onPatientIdChange(e.target.value)}
              placeholder="Add a reference ID"
              className="h-9 max-w-[220px] font-mono text-base sm:text-sm text-right"
            />
          </InfoRow>
          <InfoRow icon={User} label="Created by">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
              <Avatar name={note.createdBy || (isBusiness ? "System" : "You")} size="xs" />
              {note.createdBy || (isBusiness ? "System" : "You")}
            </span>
          </InfoRow>
          <InfoRow icon={FileText} label="Updated">
            <span className="text-sm text-slate-700 dark:text-slate-200 text-right">
              {relativeTime(note.updatedAt, now)}
              <span className="block text-[11px] text-slate-400">{formatFullDate(note.updatedAt)}</span>
            </span>
          </InfoRow>
          <InfoRow icon={Pin} label="Length">
            <span className="text-sm text-slate-700 dark:text-slate-200 tabular-nums">{wordCount(note.content)} words</span>
          </InfoRow>
          {collaborators.length > 0 && (
            <InfoRow icon={Users} label="Live now">
              <span className="flex items-center gap-1.5 flex-wrap justify-end">
                {collaborators.map((c) => (
                  <Badge key={c} color="emerald" dot>
                    {c}
                  </Badge>
                ))}
              </span>
            </InfoRow>
          )}
          {(note.tags || []).length > 0 && (
            <InfoRow icon={Tag} label="Tags">
              <span className="flex items-center gap-1.5 flex-wrap justify-end">
                {note.tags.map((t, i) => (
                  <Badge key={`${t}-${i}`} color="indigo">
                    {t}
                  </Badge>
                ))}
              </span>
            </InfoRow>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Note switcher (mobile)                                              */
/* ------------------------------------------------------------------ */

export function NoteSwitcherSheet({
  open,
  onClose,
  notes,
  activeId,
  isBusiness,
  now,
  onSwitch,
}: {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  activeId: string;
  isBusiness: boolean;
  now: number;
  onSwitch: (note: Note) => void;
}) {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const list = q ? notes.filter((n) => (n.title || "").toLowerCase().includes(q) || stripHtml(n.content).toLowerCase().includes(q)) : notes;

  return (
    <Modal open={open} onClose={onClose} title="Switch note" description={`${notes.length} note${notes.length === 1 ? "" : "s"} in this view`} size="md" bodyClassName="px-3 sm:px-4 pt-3">
      <div className="relative mb-2 px-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a note…"
          className="w-full h-11 pl-10 pr-3 rounded-xl bg-slate-100/80 dark:bg-white/[0.05] text-base sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </div>
      <div className="flex flex-col gap-1">
        {list.map((note) => {
          const active = note.id === activeId;
          const locked = !!note.pin && !note.content;
          const tone = noteTone(note, isBusiness);
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => {
                onClose();
                onSwitch(note);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-2.5 py-2.5 min-h-[56px] rounded-2xl text-left transition-colors cursor-pointer",
                active ? "bg-blue-50 dark:bg-blue-500/15 ring-1 ring-inset ring-blue-200/70 dark:ring-blue-400/20" : "hover:bg-slate-50 dark:hover:bg-white/[0.04] active:bg-slate-100"
              )}
            >
              <span className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-sm font-extrabold shrink-0", locked ? TONE_SOFT.amber : TONE_SOFT[tone] || TONE_SOFT.blue)}>
                {locked ? <Lock className="w-4 h-4" /> : (note.title || "U").charAt(0).toUpperCase()}
              </span>
              <span className="flex-1 min-w-0">
                <span className={cn("block text-sm font-bold truncate", active ? "text-blue-700 dark:text-blue-300" : "text-slate-800 dark:text-slate-100")}>{note.title || "Untitled note"}</span>
                <span className="block text-xs text-slate-400 truncate">{locked ? "Protected with a PIN" : stripHtml(note.content) || "Empty"}</span>
              </span>
              <span className="text-[11px] text-slate-400 shrink-0">{relativeTime(note.updatedAt, now)}</span>
            </button>
          );
        })}
        {list.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No notes match “{query}”.</p>}
      </div>
    </Modal>
  );
}
