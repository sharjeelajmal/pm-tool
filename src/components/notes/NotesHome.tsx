"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpDown,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  CircleAlert,
  FileText,
  FolderOpen,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { AnimatedNumber, Button, EASE_OUT, EmptyState, Menu, Segmented, cn } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import { ChipTabs, useShell } from "@/components/shell";
import { NOTE_STATUSES, type Note, type SortMode } from "./types";
import { NoteCardSkeleton } from "./NoteCard";
import { STATUS_META, TONE_SOFT, greetingFor, noteStatus, todayLabel } from "./utils";

export interface HomeStats {
  total: number;
  pinned: number;
  locked: number;
  categories: number;
  unread: number;
  byStatus: Record<string, number>;
}

export interface NotesHomeProps {
  isBusiness: boolean;
  displayName: string;
  now: number;
  isMac: boolean;
  isLoading: boolean;
  syncError: string;
  onRetry: () => void;
  notes: Note[];
  stats: HomeStats;
  filter: string;
  onFilter: (filter: string) => void;
  viewLabel: string;
  viewIcon: LucideIcon;
  viewTone: string;
  statusFilter: string;
  onStatusFilter: (status: string) => void;
  statusCounts: Record<string, number>;
  sortMode: SortMode;
  onSortMode: (mode: SortMode) => void;
  searchQuery: string;
  onSearchQuery: (value: string) => void;
  mobileSearchOpen: boolean;
  onMobileSearchOpen: (open: boolean) => void;
  desktopSearchRef: React.RefObject<HTMLInputElement | null>;
  selectionMode: boolean;
  selectedCount: number;
  onToggleSelectionMode: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  renderCard: (note: Note, index: number) => React.ReactNode;
  onCreateNote: () => void;
}

const SORT_LABEL: Record<SortMode, string> = { recent: "Recent", title: "Title A–Z", unread: "Unread first" };

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

function StatCard({
  i,
  label,
  value,
  hint,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  i: number;
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? !!active : undefined}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.05 + i * 0.05 }}
      className={cn(
        "group relative shrink-0 snap-start w-[46%] min-w-[148px] sm:w-[30%] md:w-[23%] lg:w-auto text-left rounded-[20px] p-3.5 sm:p-4 flex flex-col gap-2.5",
        "bg-white dark:bg-[#0F172A] border shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-18px_rgba(15,23,42,0.25)] dark:shadow-[0_14px_32px_-18px_rgba(0,0,0,0.7)]",
        onClick && "cursor-pointer transition-[transform,box-shadow,border-color] duration-300 lg:hover:-translate-y-0.5 lg:hover:shadow-[0_20px_40px_-22px_rgba(15,23,42,0.4)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60",
        active ? "border-transparent ring-2 ring-blue-500 dark:ring-blue-400" : "border-slate-200/70 dark:border-white/[0.07] lg:hover:border-slate-300 dark:lg:hover:border-white/[0.14]"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={cn("w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0", tone)}>
          <Icon className="w-4 h-4" />
        </span>
        <span className={cn("text-[12.5px] font-semibold leading-tight truncate", active ? "text-blue-700 dark:text-blue-300" : "text-slate-600 dark:text-slate-300")}>{label}</span>
      </div>
      <div className="mt-0.5 text-[26px] sm:text-[28px] leading-none font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white">
        <AnimatedNumber value={value} />
      </div>
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{hint}</div>
    </Tag>
  );
}

/* ------------------------------------------------------------------ */
/* Search field                                                        */
/* ------------------------------------------------------------------ */

function SearchField({
  value,
  onChange,
  inputRef,
  autoFocus,
  shortcut,
  className,
  onEscape,
}: {
  value: string;
  onChange: (value: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  autoFocus?: boolean;
  shortcut?: string;
  className?: string;
  onEscape?: () => void;
}) {
  return (
    <div className={cn("relative group", className)}>
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) onChange("");
            else onEscape?.();
            (e.target as HTMLInputElement).blur();
          }
        }}
        placeholder="Search notes…"
        aria-label="Search notes"
        enterKeyHint="search"
        className="w-full h-11 pl-10 pr-16 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/10 text-base lg:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 outline-none shadow-[0_1px_2px_rgba(15,23,42,0.05)] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition-[border-color,box-shadow] [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          shortcut && (
            <kbd className="hidden lg:inline-flex items-center h-6 px-1.5 rounded-md text-[10.5px] font-sans font-bold text-slate-500 bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10">
              {shortcut}
            </kbd>
          )
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export function NotesHome(props: NotesHomeProps) {
  const {
    isBusiness,
    displayName,
    now,
    isMac,
    isLoading,
    syncError,
    onRetry,
    notes,
    stats,
    filter,
    onFilter,
    viewLabel,
    viewIcon: ViewIcon,
    viewTone,
    statusFilter,
    onStatusFilter,
    statusCounts,
    sortMode,
    onSortMode,
    searchQuery,
    onSearchQuery,
    mobileSearchOpen,
    onMobileSearchOpen,
    desktopSearchRef,
    selectionMode,
    selectedCount,
    onToggleSelectionMode,
    onSelectAll,
    onClearSelection,
    onBulkDelete,
    renderCard,
    onCreateNote,
  } = props;
  const { scrollRef } = useShell();
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());

  // New view → start at the top.
  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [filter, statusFilter, scrollRef]);

  const query = searchQuery.trim();
  const greeting = greetingFor(now);
  const date = todayLabel(now);
  const subtitle = isBusiness
    ? `${stats.total} note${stats.total === 1 ? "" : "s"} · ${stats.unread} unread message${stats.unread === 1 ? "" : "s"} · ${stats.byStatus["Pending"] || 0} pending`
    : `You have ${stats.total} note${stats.total === 1 ? "" : "s"} in your notebook`;

  const toggleGroup = (status: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });

  const trashView = filter === "trash";
  const statusOptions = ["All", ...NOTE_STATUSES].map((s) => ({
    value: s,
    label: s,
    count: s === "All" ? Object.values(statusCounts).reduce((a, b) => a + b, 0) : statusCounts[s] || 0,
  }));

  const empty = (() => {
    if (query) return { icon: SearchX, title: "No matches", description: `Nothing matches “${query}” in ${viewLabel.toLowerCase()}.`, action: <Button size="sm" onClick={() => onSearchQuery("")}>Clear search</Button> };
    if (trashView) return { icon: Trash2, title: "Trash is empty", description: "Notes you move to the trash show up here before they are deleted for good." };
    if (filter === "pinned") return { icon: Pin, title: "No pinned notes", description: "Pin important notes from the ⋯ menu to keep them on top." };
    if (filter === "locked") return { icon: Lock, title: "No locked notes", description: "Open a note and choose “Lock with PIN” to protect it." };
    if (isBusiness && statusFilter !== "All") return { icon: STATUS_META[statusFilter]?.icon || FileText, title: `No ${statusFilter.toLowerCase()} notes`, description: "Try another status or create a new note." };
    if (filter !== "all") return { icon: FolderOpen, title: "This category is empty", description: "New notes you create here are filed in this category.", action: <Button size="sm" variant="primary" icon={Plus} onClick={onCreateNote}>New note</Button> };
    return { icon: FileText, title: "Your notebook is empty", description: "Capture ideas, tasks and meeting notes — they sync everywhere.", action: <Button size="sm" variant="primary" icon={Plus} onClick={onCreateNote}>Create your first note</Button> };
  })();

  const grid = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5";

  const renderGrid = (list: Note[]) => (
    <div className={grid}>
      <AnimatePresence mode="popLayout" initial={false}>
        {list.map((n, i) => renderCard(n, i))}
      </AnimatePresence>
    </div>
  );

  const groups = isBusiness
    ? (statusFilter === "All" ? [...NOTE_STATUSES] : [statusFilter]).map((status) => ({ status, list: notes.filter((n) => noteStatus(n) === status) })).filter((g) => g.list.length > 0)
    : [];

  return (
    <div className="relative mx-auto w-full max-w-[1680px] px-4 sm:px-6 lg:px-8 pb-6">
      {/* Mobile search (opens from the top bar) */}
      <AnimatePresence initial={false}>
        {(mobileSearchOpen || !!searchQuery) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="lg:hidden sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 glass border-b border-slate-200/70 dark:border-white/[0.07] overflow-hidden"
          >
            <div className="flex items-center gap-2 py-2.5">
              <SearchField value={searchQuery} onChange={onSearchQuery} autoFocus={mobileSearchOpen && !searchQuery} className="flex-1" onEscape={() => onMobileSearchOpen(false)} />
              <button
                type="button"
                onClick={() => {
                  onSearchQuery("");
                  onMobileSearchOpen(false);
                }}
                className="h-11 px-2 text-sm font-bold text-blue-600 dark:text-blue-400 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Greeting */}
      <header className="pt-5 sm:pt-7 lg:pt-9 flex flex-col lg:flex-row lg:items-end gap-4 lg:gap-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE_OUT }} className="flex-1 min-w-0">
          <p className="h-4 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">{date}</p>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] lg:text-[36px] font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white">
            {greeting}
            {displayName ? (
              <>
                , <span className="text-blue-600 dark:text-blue-400">{displayName}</span>
              </>
            ) : null}{" "}
            <motion.span
              aria-hidden
              className="inline-block origin-[70%_70%]"
              animate={{ rotate: [0, 16, -8, 14, -4, 10, 0] }}
              transition={{ duration: 1.6, delay: 0.6, ease: "easeInOut" }}
            >
              👋
            </motion.span>
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.08 }} className="hidden lg:block w-[340px] xl:w-[380px]">
          <SearchField value={searchQuery} onChange={onSearchQuery} inputRef={desktopSearchRef} shortcut={isMac ? "⌘K" : "Ctrl K"} />
        </motion.div>
      </header>

      {/* KPIs */}
      <div
        className={cn(
          "mt-6 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 pb-1 lg:pb-0 lg:grid lg:overflow-visible lg:gap-4",
          isBusiness ? "lg:grid-cols-5" : "lg:grid-cols-4"
        )}
      >
        <StatCard i={0} label="All notes" value={stats.total} hint={stats.total ? "Across your workspace" : "Start writing"} icon={FileText} tone={TONE_SOFT.blue} active={filter === "all" && statusFilter === "All"} onClick={() => { onFilter("all"); onStatusFilter("All"); }} />
        {isBusiness ? (
          <>
            <StatCard i={1} label="Unread" value={stats.unread} hint={stats.unread ? "New team messages" : "You're all caught up"} icon={MessageSquare} tone={TONE_SOFT.rose} active={sortMode === "unread"} onClick={() => onSortMode(sortMode === "unread" ? "recent" : "unread")} />
            {NOTE_STATUSES.map((s, idx) => (
              <StatCard
                key={s}
                i={2 + idx}
                label={s}
                value={stats.byStatus[s] || 0}
                hint={STATUS_META[s].hint}
                icon={STATUS_META[s].icon}
                tone={TONE_SOFT[STATUS_META[s].color]}
                active={statusFilter === s}
                onClick={() => onStatusFilter(statusFilter === s ? "All" : s)}
              />
            ))}
          </>
        ) : (
          <>
            <StatCard i={1} label="Pinned" value={stats.pinned} hint="Kept on top" icon={Pin} tone={TONE_SOFT.sky} active={filter === "pinned"} onClick={() => onFilter(filter === "pinned" ? "all" : "pinned")} />
            <StatCard i={2} label="Locked" value={stats.locked} hint="PIN protected" icon={Lock} tone={TONE_SOFT.amber} active={filter === "locked"} onClick={() => onFilter(filter === "locked" ? "all" : "locked")} />
            <StatCard i={3} label="Categories" value={stats.categories} hint="Ways to organise" icon={FolderOpen} tone={TONE_SOFT.violet} />
          </>
        )}
      </div>

      {/* Sync error */}
      <AnimatePresence>
        {syncError && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-rose-200/80 dark:border-rose-500/25 bg-rose-50/90 dark:bg-rose-500/[0.08] px-4 py-3">
              <CircleAlert className="w-5 h-5 text-rose-500 shrink-0" />
              <div className="flex-1 min-w-0 text-[13px] text-rose-700 dark:text-rose-300">
                <strong className="font-bold">Couldn’t sync with the database.</strong> <span className="opacity-90">{syncError}</span>
              </div>
              <Button size="sm" icon={RefreshCw} onClick={onRetry}>
                Retry
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      <div className="mt-7 flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0", viewTone)}>
            <ViewIcon className="w-4 h-4" />
          </span>
          <h2 className="text-[16px] sm:text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate">{viewLabel}</h2>
          <span className="shrink-0 h-6 min-w-[24px] px-2 rounded-full bg-slate-200/70 dark:bg-white/[0.07] text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300 flex items-center justify-center">
            {isLoading ? "–" : notes.length}
          </span>
        </div>

        {isBusiness && <Segmented className="hidden lg:inline-flex" size="sm" value={statusFilter} onChange={onStatusFilter} options={statusOptions} />}

        <Menu
          width={200}
          header="Sort by"
          items={(["recent", "title", ...(isBusiness ? (["unread"] as const) : [])] as SortMode[]).map((m) => ({
            label: SORT_LABEL[m],
            onClick: () => onSortMode(m),
            active: sortMode === m,
          }))}
          trigger={(p) => (
            <button
              {...p}
              type="button"
              aria-label="Sort notes"
              title="Sort notes"
              className="shrink-0 h-10 lg:h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 shadow-sm cursor-pointer transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{SORT_LABEL[sortMode]}</span>
            </button>
          )}
        />

        <button
          type="button"
          onClick={onToggleSelectionMode}
          aria-pressed={selectionMode}
          className={cn(
            "shrink-0 h-10 lg:h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold border shadow-sm cursor-pointer transition-colors",
            selectionMode
              ? "text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 border-blue-300/80 dark:border-blue-400/30"
              : "text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.04] border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
          )}
        >
          {selectionMode ? <X className="w-3.5 h-3.5" /> : <CheckSquare className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{selectionMode ? "Done" : "Select"}</span>
        </button>
      </div>

      {isBusiness && (
        <ChipTabs className="lg:hidden mt-3 -mx-4 px-4 sm:-mx-6 sm:px-6" items={statusOptions.map((o) => ({ ...o, dotClassName: o.value === "All" ? undefined : color(STATUS_META[o.value].color).dot }))} value={statusFilter} onChange={onStatusFilter} />
      )}

      <AnimatePresence initial={false}>
        {query && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <p className="pt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
              <Search className="w-3.5 h-3.5" />
              {notes.length} result{notes.length === 1 ? "" : "s"} for <span className="font-bold text-slate-700 dark:text-slate-200">“{query}”</span>
              <button type="button" onClick={() => onSearchQuery("")} className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                Clear
              </button>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notes */}
      <div className="mt-4 sm:mt-5">
        {isLoading ? (
          <div className={grid}>
            {Array.from({ length: 6 }, (_, i) => (
              <NoteCardSkeleton key={i} i={i} />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-slate-300/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.02]">
            <EmptyState icon={empty.icon} title={empty.title} description={empty.description} action={empty.action} />
          </div>
        ) : isBusiness ? (
          <div className="flex flex-col gap-7">
            {groups.map(({ status, list }) => {
              const meta = STATUS_META[status];
              const isCollapsed = collapsed.has(status);
              return (
                <motion.section key={status} layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE_OUT }}>
                  <button type="button" onClick={() => toggleGroup(status)} aria-expanded={!isCollapsed} className="group w-full flex items-center gap-3 mb-3.5 cursor-pointer">
                    <span className={cn("w-7 h-7 rounded-lg flex items-center justify-center", TONE_SOFT[meta?.color || "slate"])}>
                      {meta ? <meta.icon className="w-3.5 h-3.5" /> : null}
                    </span>
                    <span className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">{status}</span>
                    <span className={cn("h-5 min-w-[22px] px-1.5 rounded-full text-[10.5px] font-bold tabular-nums flex items-center justify-center ring-1 ring-inset", color(meta?.color || "slate").soft)}>{list.length}</span>
                    <span className="flex-1 h-px bg-gradient-to-r from-slate-200 via-slate-200/60 to-transparent dark:from-white/10 dark:via-white/5" />
                    <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-300 group-hover:text-slate-600", isCollapsed && "-rotate-90")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28, ease: EASE_OUT }} className="overflow-hidden -m-2 p-2">
                        {renderGrid(list)}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.section>
              );
            })}
          </div>
        ) : (
          renderGrid(notes)
        )}
      </div>

      {/* Bulk actions */}
      <AnimatePresence>
        {selectionMode && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="fixed z-[45] inset-x-0 lg:left-[var(--shell-sidebar-w)] bottom-[calc(var(--app-bottom-space)+4px)] lg:bottom-6 flex justify-center px-3 pointer-events-none"
          >
            <div className="pointer-events-auto max-w-full flex items-center gap-1 sm:gap-1.5 p-1.5 pl-4 rounded-[20px] bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 shadow-[0_24px_50px_-18px_rgba(15,23,42,0.7)] ring-1 ring-white/10 dark:ring-slate-900/10 backdrop-blur-xl">
              <span className="text-sm font-extrabold tabular-nums">{selectedCount}</span>
              <span className="text-xs font-semibold opacity-70 mr-1 sm:mr-2">selected</span>
              <button
                type="button"
                onClick={selectedCount === notes.length && notes.length > 0 ? onClearSelection : onSelectAll}
                className="h-10 px-3 rounded-[14px] inline-flex items-center gap-1.5 text-xs font-bold hover:bg-white/10 dark:hover:bg-slate-900/10 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span className="hidden min-[380px]:inline">{selectedCount === notes.length && notes.length > 0 ? "Clear" : "All"}</span>
              </button>
              <button
                type="button"
                onClick={onBulkDelete}
                disabled={selectedCount === 0}
                className="h-10 px-3.5 rounded-[14px] inline-flex items-center gap-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm disabled:opacity-40 disabled:shadow-none disabled:hover:bg-rose-600 transition-[background-color,opacity] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {trashView ? "Delete" : "Trash"}
              </button>
              <button
                type="button"
                onClick={onToggleSelectionMode}
                aria-label="Exit selection"
                className="w-10 h-10 rounded-[14px] flex items-center justify-center hover:bg-white/10 dark:hover:bg-slate-900/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
