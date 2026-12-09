"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArchiveRestore,
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronLeft,
  Hash,
  Info,
  Loader2,
  Lock,
  LockOpen,
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Avatar, EASE_OUT, Menu, cn, type MenuItem as UiMenuItem } from "@/components/crm/ui";
import { Editor } from "@/components/Editor";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CategorySelect } from "@/components/CategorySelect";
import { StatusSelect } from "@/components/StatusSelect";
import { UserAssignSelect } from "@/components/UserAssignSelect";
import type { Category, Note, WorkspaceUser } from "./types";
import { DESKTOP_QUERY, TONE_GLOW, noteTone, relativeTime, stripHtml, useIsMac, useMediaQuery } from "./utils";
import { NoteInfoSheet, NoteSwitcherSheet } from "./NoteDialogs";

export interface NoteEditorProps {
  note: Note;
  notes: Note[];
  isBusiness: boolean;
  categories: Category[];
  usersList: WorkspaceUser[];
  saveStatus: "idle" | "saving" | "saved";
  isDirty: boolean;
  collaborators: string[];
  remoteTypingUser: string | null;
  remoteUploadingUser: string | null;
  collaborativeUpdateKey: number;
  now: number;
  showChat: boolean;
  chatUnread: number;
  renderChat: (variant: "panel" | "sheet") => React.ReactNode;
  onToggleChat: (open: boolean) => void;
  onClose: () => void;
  onSave: () => void;
  onTogglePin: () => void;
  onOpenLock: () => void;
  onDelete: () => void;
  /** Shown for trashed notes. */
  onRestore?: () => void;
  onSwitchNote: (note: Note) => void;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onPatientIdChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onAssignedChange: (value: string[]) => void;
  onStatusChange: (value: string) => void;
  onUploadStatusChange: (isUploading: boolean, fileType?: string) => void;
}

function SaveIndicator({ status, dirty, updatedAt, now }: { status: NoteEditorProps["saveStatus"]; dirty: boolean; updatedAt: string; now: number }) {
  const state = status === "saving" ? "saving" : status === "saved" ? "saved" : dirty ? "dirty" : "idle";
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={state}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -3 }}
        transition={{ duration: 0.15 }}
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-semibold leading-none",
          state === "saved" ? "text-emerald-600 dark:text-emerald-400" : state === "dirty" ? "text-amber-600 dark:text-amber-400" : "text-slate-400"
        )}
      >
        {state === "saving" && <Loader2 className="w-3 h-3 animate-spin" />}
        {state === "saved" && <Check className="w-3 h-3" strokeWidth={3} />}
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "dirty" ? "Unsaved changes" : `Edited ${relativeTime(updatedAt, now).toLowerCase()}`}
      </motion.span>
    </AnimatePresence>
  );
}

export function NoteEditor(props: NoteEditorProps) {
  const {
    note,
    notes,
    isBusiness,
    categories,
    usersList,
    saveStatus,
    isDirty,
    collaborators,
    remoteTypingUser,
    remoteUploadingUser,
    collaborativeUpdateKey,
    now,
    showChat,
    chatUnread,
    renderChat,
    onToggleChat,
    onClose,
    onSave,
    onTogglePin,
    onOpenLock,
    onDelete,
    onRestore,
    onSwitchNote,
    onTitleChange,
    onContentChange,
    onPatientIdChange,
    onCategoryChange,
    onAssignedChange,
    onStatusChange,
    onUploadStatusChange,
  } = props;
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const saveShortcut = useIsMac() ? "⌘S" : "Ctrl S";
  const [infoOpen, setInfoOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const chatVisible = isBusiness && showChat;

  const menuItems: (UiMenuItem | "divider")[] = [
    { label: note.isPinned ? "Unpin note" : "Pin note", icon: note.isPinned ? PinOff : Pin, onClick: onTogglePin },
    { label: note.pin ? "Change or remove PIN" : "Lock with PIN", icon: note.pin ? LockOpen : Lock, onClick: onOpenLock },
    { label: "Save now", icon: Save, onClick: onSave, hint: saveShortcut },
    { label: "Note details", icon: Info, onClick: () => setInfoOpen(true) },
    { label: "Switch note", icon: ArrowLeftRight, onClick: () => setSwitcherOpen(true) },
    "divider",
    ...(note.isTrashed && onRestore ? [{ label: "Restore from trash", icon: ArchiveRestore, onClick: onRestore }] : []),
    { label: note.isTrashed ? "Delete forever" : "Move to trash", icon: Trash2, onClick: onDelete, danger: true },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24, transition: { duration: 0.2 } }}
      transition={{ duration: 0.36, ease: EASE_OUT }}
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[var(--app-bg)] text-slate-900 dark:text-slate-100 font-sans"
      role="dialog"
      aria-modal="true"
      aria-label={note.title || "Untitled note"}
    >
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 app-dot-grid opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_60%)]" />
        <div className="absolute -top-40 right-[8%] w-[30rem] h-[30rem] rounded-full bg-blue-400/[0.10] dark:bg-blue-500/[0.07] blur-3xl" />
      </div>

      {/* Top bar */}
      <header className="relative z-20 shrink-0 pt-safe glass border-b border-slate-200/70 dark:border-white/[0.07]">
        <div className="h-[60px] flex items-center gap-1.5 sm:gap-2 px-2 sm:px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to notes"
            title="Back to notes"
            className="h-10 pl-1.5 pr-2 sm:pr-3 rounded-xl flex items-center gap-0.5 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Notes</span>
          </button>

          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="group flex-1 min-w-0 text-left px-1.5 py-1 rounded-xl hover:bg-slate-100/70 dark:hover:bg-white/[0.04] transition-colors cursor-pointer lg:cursor-default lg:hover:bg-transparent lg:pointer-events-none"
            aria-label="Switch note"
          >
            <span className="flex items-center gap-1 min-w-0">
              <span className="text-[15px] font-extrabold tracking-tight truncate text-slate-900 dark:text-white">{note.title || "Untitled note"}</span>
              <ChevronDown className="w-4 h-4 shrink-0 text-slate-400 lg:hidden" />
            </span>
            <span className="block mt-1">
              <SaveIndicator status={saveStatus} dirty={isDirty} updatedAt={note.updatedAt} now={now} />
            </span>
          </button>

          {collaborators.length > 0 && (
            <div className="hidden sm:flex items-center pr-1" title={`Editing now: ${collaborators.join(", ")}`}>
              {collaborators.slice(0, 3).map((c, i) => (
                <span key={c} className={cn("relative", i > 0 && "-ml-2")}>
                  <Avatar name={c} size="sm" className="ring-2 ring-emerald-400 dark:ring-emerald-500" />
                </span>
              ))}
              <span className="ml-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          )}

          {isBusiness && (
            <button
              type="button"
              onClick={() => onToggleChat(!showChat)}
              title={showChat ? "Hide team chat" : "Open team chat"}
              aria-pressed={showChat}
              className={cn(
                "relative h-10 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-[12.5px] font-bold transition-all cursor-pointer active:scale-95",
                showChat
                  ? "text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/10 hover:text-blue-600"
              )}
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Chat</span>
              {chatUnread > 0 && !showChat && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#0F172A]"
                >
                  {chatUnread > 99 ? "99+" : chatUnread}
                </motion.span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onSave}
            title={`Save (${saveShortcut})`}
            aria-label="Save note"
            className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
          </button>

          <div className="hidden md:block">
            <ThemeToggle />
          </div>

          <Menu
            width={228}
            items={menuItems}
            trigger={(p) => (
              <button
                {...p}
                type="button"
                aria-label="Note actions"
                title="More"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] aria-expanded:bg-slate-100 dark:aria-expanded:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            )}
          />
        </div>
      </header>

      {/* Body */}
      <div className="relative z-10 flex-1 min-h-0 flex">
        {/* Notes rail (desktop) */}
        <aside className="hidden lg:flex w-[264px] xl:w-[288px] shrink-0 flex-col border-r border-slate-200/70 dark:border-white/[0.07] bg-white/55 dark:bg-[#0F172A]/55 backdrop-blur-xl">
          <div className="h-12 shrink-0 px-5 flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Notes</span>
            <span className="text-[11px] font-bold tabular-nums text-slate-400">{notes.length}</span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-2.5 pb-4 flex flex-col gap-0.5">
            {notes.map((n) => {
              const active = n.id === note.id;
              const locked = !!n.pin && !n.content;
              const tone = noteTone(n, isBusiness);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSwitchNote(n)}
                  className={cn("relative w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer", active ? "" : "hover:bg-slate-100/80 dark:hover:bg-white/[0.04]")}
                >
                  {active && (
                    <motion.span
                      layoutId="editor-rail-active"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-white/[0.06] ring-1 ring-blue-200/80 dark:ring-blue-400/25 shadow-[0_8px_20px_-14px_rgba(37,99,235,0.6)]"
                    />
                  )}
                  <span className="relative flex items-center gap-2 min-w-0">
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", TONE_GLOW[tone] || TONE_GLOW.blue)} />
                    <span className={cn("flex-1 text-[13px] font-bold truncate", active ? "text-blue-700 dark:text-blue-300" : "text-slate-800 dark:text-slate-100")}>{n.title || "Untitled note"}</span>
                    {n.isPinned && <Pin className="w-3 h-3 text-blue-500 fill-current shrink-0" />}
                    {(n.pin || n.isLocked) && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                  </span>
                  <span className="relative block mt-0.5 pl-3.5 text-[11.5px] text-slate-400 dark:text-slate-500 truncate">
                    {locked ? "Protected with a PIN" : stripHtml(n.content) || "Empty note"}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Writing surface */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex flex-col gap-3 px-3 sm:px-6 pt-4 sm:pt-6 pb-[calc(10px+env(safe-area-inset-bottom,0px))] sm:pb-5">
            <input
              type="text"
              value={note.title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled note"
              aria-label="Note title"
              className="w-full shrink-0 bg-transparent border-none outline-none p-0 text-[24px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-700"
            />

            <div className="shrink-0 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <CategorySelect categories={categories} value={note.categoryId || "general"} onChange={onCategoryChange} />
              {isBusiness && <StatusSelect value={note.status || "Pending"} onChange={onStatusChange} />}
              {isBusiness && usersList.length > 0 && <UserAssignSelect users={usersList} selectedUsernames={note.assignedTo || []} onChange={onAssignedChange} />}
              <label className="hidden lg:inline-flex items-center gap-1.5 h-8 pl-2.5 pr-2 rounded-xl bg-white dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/90 dark:ring-white/10 focus-within:ring-2 focus-within:ring-blue-500/50 text-[12.5px] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium text-slate-400">Ref</span>
                <input
                  type="text"
                  value={note.patientId || ""}
                  onChange={(e) => onPatientIdChange(e.target.value)}
                  placeholder="—"
                  className="w-28 bg-transparent outline-none font-mono font-semibold text-slate-700 dark:text-blue-300 placeholder:text-slate-300"
                />
              </label>
              <span className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-[12px] text-slate-500 dark:text-slate-400" title="Author of this note">
                <Avatar name={note.createdBy || (isBusiness ? "System" : "You")} size="xs" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">{note.createdBy || (isBusiness ? "System" : "You")}</span>
              </span>
              {collaborators.length > 0 && (
                <span className="inline-flex items-center gap-1.5 h-9 lg:h-8 px-2.5 rounded-xl text-[12px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-200/70 dark:ring-emerald-400/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="truncate max-w-[180px]">{collaborators.join(", ")}</span>
                </span>
              )}
              {(note.tags || []).map((t, i) => (
                <span key={`${t}-${i}`} className="hidden sm:inline-flex items-center h-7 px-2 rounded-lg text-[11px] font-bold bg-blue-500/10 text-blue-700 dark:text-blue-300">
                  {t}
                </span>
              ))}
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-[12.5px] font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/90 dark:ring-white/10 active:scale-95 transition-transform cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 opacity-70" />
                Details
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <Editor
                key={note.id}
                content={note.content}
                onChange={onContentChange}
                remoteTypingUser={remoteTypingUser}
                remoteUploadingUser={remoteUploadingUser}
                collaborativeUpdateKey={collaborativeUpdateKey}
                onUploadStatusChange={onUploadStatusChange}
              />
            </div>
          </div>
        </main>

        {/* Chat: side panel on desktop */}
        {isDesktop && (
          <AnimatePresence initial={false}>
            {chatVisible && (
              <motion.aside
                key="chat-panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 380, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE_OUT }}
                className="shrink-0 overflow-hidden border-l border-slate-200/70 dark:border-white/[0.07]"
              >
                <div className="w-[380px] h-full">{renderChat("panel")}</div>
              </motion.aside>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Chat: full-screen sheet on mobile */}
      {!isDesktop && (
        <AnimatePresence>
          {chatVisible && (
            <motion.div
              key="chat-sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              className="fixed inset-0 z-[70] shadow-[0_-20px_60px_-20px_rgba(15,23,42,0.5)]"
            >
              {renderChat("sheet")}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <NoteInfoSheet
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        note={note}
        isBusiness={isBusiness}
        categories={categories}
        usersList={usersList}
        collaborators={collaborators}
        now={now}
        onPatientIdChange={onPatientIdChange}
        onCategoryChange={onCategoryChange}
        onStatusChange={onStatusChange}
        onAssignedChange={onAssignedChange}
      />
      <NoteSwitcherSheet
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        notes={notes}
        activeId={note.id}
        isBusiness={isBusiness}
        now={now}
        onSwitch={onSwitchNote}
      />
    </motion.div>
  );
}
