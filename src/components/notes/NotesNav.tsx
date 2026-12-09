"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckSquare, FileText, Loader2, Lock, Pencil, Pin, Plus, Search, Trash2, Users, X, type LucideIcon } from "lucide-react";
import { cn } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import { MenuItem, MenuSection, SidebarItem, SidebarSection, useShell } from "@/components/shell";
import type { Category, LibraryFilter } from "./types";
import { TONE_SOFT, categoryColor } from "./utils";

export interface NavCounts {
  all: number;
  pinned: number;
  locked: number;
  trash: number;
  general: number;
  byCategory: Record<string, number>;
}

export const LIBRARY_ITEMS: { id: LibraryFilter; label: string; icon: LucideIcon; tone: string }[] = [
  { id: "all", label: "All notes", icon: FileText, tone: TONE_SOFT.blue },
  { id: "pinned", label: "Pinned", icon: Pin, tone: TONE_SOFT.sky },
  { id: "locked", label: "Locked", icon: Lock, tone: TONE_SOFT.amber },
  { id: "trash", label: "Trash", icon: Trash2, tone: TONE_SOFT.slate },
];

export interface CategoryNavProps {
  filter: string;
  onFilter: (filter: string) => void;
  counts: NavCounts;
  categories: Category[];
  onCreateCategory: (name: string) => Promise<boolean>;
  onRenameCategory: (id: string, name: string) => Promise<void>;
  onDeleteCategory: (category: Category) => void;
}

/* ------------------------------------------------------------------ */
/* Inline category name field (add + rename)                           */
/* ------------------------------------------------------------------ */

function CategoryNameField({
  initial = "",
  placeholder = "Category name",
  onSubmit,
  onCancel,
  large,
}: {
  initial?: string;
  placeholder?: string;
  onSubmit: (value: string) => Promise<unknown> | void;
  onCancel: () => void;
  large?: boolean;
}) {
  const [value, setValue] = React.useState(initial);
  const [busy, setBusy] = React.useState(false);

  const submit = async () => {
    const v = value.trim();
    if (!v) {
      onCancel();
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await onSubmit(v);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div
        className={cn(
          "flex items-center gap-1 rounded-xl bg-white dark:bg-[#0B1120] ring-2 ring-blue-500/40 dark:ring-blue-400/30 shadow-sm",
          large ? "h-12 pl-3 pr-1.5 my-1" : "h-9 pl-2 pr-1 my-0.5"
        )}
      >
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            }
          }}
          placeholder={placeholder}
          disabled={busy}
          className={cn(
            "flex-1 min-w-0 bg-transparent outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400",
            large ? "text-base" : "text-base lg:text-[13px] font-medium"
          )}
        />
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy}
          aria-label="Save category"
          className={cn("rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 cursor-pointer", large ? "w-10 h-10" : "w-7 h-7")}
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Cancel"
          className={cn("rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer", large ? "w-10 h-10" : "w-7 h-7")}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

function useCategoryEditing(onCreateCategory: CategoryNavProps["onCreateCategory"], onRenameCategory: CategoryNavProps["onRenameCategory"]) {
  const [adding, setAdding] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const create = async (name: string) => {
    const ok = await onCreateCategory(name);
    if (ok) setAdding(false);
  };
  const rename = async (id: string, name: string) => {
    await onRenameCategory(id, name);
    setEditingId(null);
  };
  return { adding, setAdding, editingId, setEditingId, create, rename };
}

/* ------------------------------------------------------------------ */
/* Desktop sidebar                                                     */
/* ------------------------------------------------------------------ */

export function NotesSidebar({ filter, onFilter, counts, categories, onCreateCategory, onRenameCategory, onDeleteCategory }: CategoryNavProps) {
  const edit = useCategoryEditing(onCreateCategory, onRenameCategory);

  return (
    <>
      <SidebarSection title="Library">
        {LIBRARY_ITEMS.map((item) => (
          <SidebarItem
            key={item.id}
            group="notes-filter"
            icon={item.icon}
            label={item.label}
            count={counts[item.id]}
            active={filter === item.id}
            onClick={() => onFilter(item.id)}
          />
        ))}
      </SidebarSection>

      <SidebarSection
        title="Categories"
        action={
          <button
            type="button"
            onClick={() => {
              edit.setEditingId(null);
              edit.setAdding(true);
            }}
            title="New category"
            aria-label="New category"
            className="w-6 h-6 -mr-1.5 rounded-md flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        }
      >
        <AnimatePresence initial={false}>
          {edit.adding && <CategoryNameField key="add" placeholder="New category" onSubmit={edit.create} onCancel={() => edit.setAdding(false)} />}
        </AnimatePresence>

        <SidebarItem
          group="notes-filter"
          dotClassName={color("slate").dot}
          label="General"
          count={counts.general}
          active={filter === "general"}
          onClick={() => onFilter("general")}
        />

        {categories.map((cat) =>
          edit.editingId === cat.id ? (
            <CategoryNameField
              key={`edit-${cat.id}`}
              initial={cat.name}
              onSubmit={(name) => edit.rename(cat.id, name)}
              onCancel={() => edit.setEditingId(null)}
            />
          ) : (
            <SidebarItem
              key={cat.id}
              group="notes-filter"
              dotClassName={color(categoryColor(cat.id)).dot}
              label={cat.name}
              title={cat.name}
              count={counts.byCategory[cat.id] || 0}
              active={filter === cat.id}
              onClick={() => onFilter(cat.id)}
              trailing={
                <>
                  <button
                    type="button"
                    onClick={() => {
                      edit.setAdding(false);
                      edit.setEditingId(cat.id);
                    }}
                    title="Rename category"
                    aria-label={`Rename ${cat.name}`}
                    className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat)}
                    title="Delete category"
                    aria-label={`Delete ${cat.name}`}
                    className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              }
            />
          )
        )}

        {categories.length === 0 && !edit.adding && (
          <button
            type="button"
            onClick={() => edit.setAdding(true)}
            className="mt-1 mx-0 flex items-center gap-2 h-9 px-3 rounded-xl border border-dashed border-slate-300/80 dark:border-white/10 text-[12px] font-semibold text-slate-400 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-500/40 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add a category
          </button>
        )}
      </SidebarSection>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile menu sheet section(s)                                        */
/* ------------------------------------------------------------------ */

function MobileCategoryRow({
  label,
  dot,
  count,
  active,
  onSelect,
  onRename,
  onDelete,
}: {
  label: string;
  dot: string;
  count: number;
  active: boolean;
  onSelect: () => void;
  onRename?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className={cn("flex items-center pr-1.5 min-h-[52px] transition-colors", active && "bg-blue-50/60 dark:bg-blue-500/[0.08]")}>
      <button type="button" onClick={onSelect} className="flex-1 min-w-0 flex items-center gap-3 pl-3 py-2 text-left active:opacity-70 cursor-pointer">
        <span className="w-8 h-8 flex items-center justify-center shrink-0">
          <span className={cn("w-2.5 h-2.5 rounded-full", dot)} />
        </span>
        <span className={cn("flex-1 min-w-0 truncate text-[14px] font-semibold", active ? "text-blue-600 dark:text-blue-400" : "text-slate-800 dark:text-slate-100")}>{label}</span>
        <span className="text-xs font-bold tabular-nums text-slate-400 pr-1">{count}</span>
      </button>
      {onRename && (
        <button
          type="button"
          onClick={onRename}
          aria-label={`Rename ${label}`}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 active:bg-slate-100 dark:active:bg-white/10 cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${label}`}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 active:bg-rose-50 dark:active:bg-rose-500/10 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function NotesMenu({
  filter,
  onFilter,
  counts,
  categories,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  isBusinessAdmin,
  onManageUsers,
  onSelectNotes,
  onSearch,
}: CategoryNavProps & {
  isBusinessAdmin: boolean;
  onManageUsers: () => void;
  onSelectNotes: () => void;
  onSearch: () => void;
}) {
  const { closeMenu } = useShell();
  const edit = useCategoryEditing(onCreateCategory, onRenameCategory);
  const pick = (value: string) => {
    onFilter(value);
    closeMenu();
  };

  return (
    <>
      <MenuSection title="Library">
        {LIBRARY_ITEMS.map((item) => (
          <MenuItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            count={counts[item.id]}
            active={filter === item.id}
            onClick={() => pick(item.id)}
          />
        ))}
      </MenuSection>

      <section className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Categories</h3>
          <button
            type="button"
            onClick={() => {
              edit.setEditingId(null);
              edit.setAdding(true);
            }}
            className="inline-flex items-center gap-1 h-8 px-2.5 -mr-1 rounded-full text-xs font-bold text-blue-600 dark:text-blue-400 active:bg-blue-50 dark:active:bg-blue-500/10 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>
        <AnimatePresence initial={false}>
          {edit.adding && <CategoryNameField key="add" large placeholder="New category name" onSubmit={edit.create} onCancel={() => edit.setAdding(false)} />}
        </AnimatePresence>
        <div className="rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-slate-200/70 dark:ring-white/[0.07] overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
          <MobileCategoryRow label="General" dot={color("slate").dot} count={counts.general} active={filter === "general"} onSelect={() => pick("general")} />
          {categories.map((cat) =>
            edit.editingId === cat.id ? (
              <div key={`edit-${cat.id}`} className="px-2">
                <CategoryNameField large initial={cat.name} onSubmit={(name) => edit.rename(cat.id, name)} onCancel={() => edit.setEditingId(null)} />
              </div>
            ) : (
              <MobileCategoryRow
                key={cat.id}
                label={cat.name}
                dot={color(categoryColor(cat.id)).dot}
                count={counts.byCategory[cat.id] || 0}
                active={filter === cat.id}
                onSelect={() => pick(cat.id)}
                onRename={() => {
                  edit.setAdding(false);
                  edit.setEditingId(cat.id);
                }}
                onDelete={() => {
                  closeMenu();
                  onDeleteCategory(cat);
                }}
              />
            )
          )}
        </div>
      </section>

      <MenuSection title="Tools">
        <MenuItem
          icon={Search}
          label="Search notes"
          onClick={() => {
            closeMenu();
            onSearch();
          }}
        />
        <MenuItem
          icon={CheckSquare}
          label="Select notes"
          description="Bulk delete several notes at once"
          onClick={() => {
            closeMenu();
            onSelectNotes();
          }}
        />
        {isBusinessAdmin && (
          <MenuItem
            icon={Users}
            label="Manage users"
            description="Add, edit or remove team members"
            onClick={() => {
              closeMenu();
              onManageUsers();
            }}
          />
        )}
      </MenuSection>
    </>
  );
}

export function ManageUsersButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2.5 h-10 px-3 rounded-xl text-[13px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
    >
      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 flex items-center justify-center transition-colors group-hover:bg-white group-hover:text-slate-800 group-hover:shadow-sm dark:group-hover:bg-white/[0.1] dark:group-hover:text-white">
        <Users className="w-3.5 h-3.5" />
      </span>
      Manage users
    </button>
  );
}
