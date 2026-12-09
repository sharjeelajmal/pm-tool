"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, ChevronRight, Kanban, ListTodo, Mail, MessageCircle, MoreHorizontal, Phone, StickyNote, Trash2, UserRound } from "lucide-react";
import { contactDisplayName, type CrmContactDTO, type CrmListDTO, type LeadStatus } from "@/lib/crm/types";
import { StatusPicker, formatDate, timeAgo } from "@/components/crm/common";
import { Avatar, Badge, Button, Card, Checkbox, EASE_OUT, IconButton, Menu, cn } from "@/components/crm/ui";

interface Props {
  contacts: CrmContactDTO[];
  loading: boolean;
  animateKey: string;
  selected: Set<string>;
  onSelect: (selected: Set<string>) => void;
  listMeta: (id: string) => CrmListDTO | null;
  onStatus: (contact: CrmContactDTO, status: LeadStatus) => void;
  onOpen: (contact: CrmContactDTO) => void;
  onAddOpportunity: (contact: CrmContactDTO) => void;
  onBook: (contact: CrmContactDTO) => void;
  onDelete: (contact: CrmContactDTO) => void;
}

const rowMotion = {
  hidden: { opacity: 0, y: 8 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: Math.min(i, 14) * 0.03, duration: 0.35, ease: EASE_OUT } }),
  exit: { opacity: 0, x: -16, transition: { duration: 0.2 } },
};

function RowMenu({
  contact,
  onAddOpportunity,
  onBook,
  onDelete,
  className,
}: Pick<Props, "onAddOpportunity" | "onBook" | "onDelete"> & { contact: CrmContactDTO; className?: string }) {
  return (
    <Menu
      header={contactDisplayName(contact)}
      trigger={(props) => <IconButton {...props} icon={MoreHorizontal} label="More actions" className={className} />}
      items={[
        { label: "Add to pipeline", icon: Kanban, onClick: () => onAddOpportunity(contact) },
        { label: "Book follow-up", icon: CalendarPlus, onClick: () => onBook(contact) },
        ...(contact.phone ? [{ label: `Call ${contact.phone}`, icon: Phone, onClick: () => window.open(`tel:${contact.phone}`) }] : []),
        ...(contact.email ? [{ label: "Send email", icon: Mail, onClick: () => window.open(`mailto:${contact.email}`) }] : []),
        "divider",
        { label: "Delete lead", icon: Trash2, danger: true, onClick: () => onDelete(contact) },
      ]}
    />
  );
}

function Counters({ contact }: { contact: CrmContactDTO }) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1 h-6 px-2 rounded-lg text-[11px] font-bold",
          contact.notesCount ? "bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200" : "text-slate-300 dark:text-slate-600"
        )}
        title="Notes"
      >
        <StickyNote className="w-3.5 h-3.5" />
        {contact.notesCount}
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 h-6 px-2 rounded-lg text-[11px] font-bold",
          contact.openTasksCount ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" : "text-slate-300 dark:text-slate-600"
        )}
        title="Open tasks"
      >
        <ListTodo className="w-3.5 h-3.5" />
        {contact.openTasksCount}
      </span>
    </div>
  );
}

export function LeadsTable({ contacts, loading, animateKey, selected, onSelect, listMeta, onStatus, onOpen, onAddOpportunity, onBook, onDelete }: Props) {
  const allSelected = contacts.length > 0 && contacts.every((c) => selected.has(c.id));
  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    onSelect(next);
  };
  const toggleAll = (on: boolean) => onSelect(on ? new Set(contacts.map((c) => c.id)) : new Set());

  return (
    // Layout follows the space the table actually has (container query), not the window.
    <div className="@container">
      {/* Desktop table */}
      <Card className={cn("hidden @min-[940px]:block overflow-hidden transition-opacity duration-300", loading && "opacity-60")}>
        <div className="relative overflow-x-auto">
          {loading && (
            <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden z-10">
              <div className="crm-progress" />
            </div>
          )}
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/60 dark:bg-white/[0.02]">
                <th className="pl-4 pr-2 py-3 w-10">
                  <Checkbox checked={allSelected} indeterminate={selected.size > 0} onChange={toggleAll} label="Select all" />
                </th>
                <th className="px-3 py-3">Lead</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">List</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Owner</th>
                <th className="px-3 py-3 hidden @min-[1060px]:table-cell">Added</th>
                <th className="px-3 py-3 hidden @min-[1180px]:table-cell">Activity</th>
                <th className="pr-4 pl-2 py-3 w-40" />
              </tr>
            </thead>
            <tbody key={animateKey}>
              <AnimatePresence initial={true}>
                {contacts.map((c, i) => {
                  const name = contactDisplayName(c);
                  const list = c.listId ? listMeta(c.listId) : null;
                  const isSelected = selected.has(c.id);
                  return (
                    <motion.tr
                      key={c.id}
                      custom={i}
                      variants={rowMotion}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                      layout="position"
                      onClick={() => onOpen(c)}
                      className={cn(
                        "group relative cursor-pointer border-b border-slate-100 dark:border-white/5 last:border-0 transition-colors",
                        isSelected ? "bg-blue-50/70 dark:bg-blue-500/[0.07]" : "hover:bg-slate-50/90 dark:hover:bg-white/[0.025]"
                      )}
                    >
                      <td className="relative pl-4 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                        <span className={cn("absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-blue-600 transition-all duration-300", isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100")} />
                        <Checkbox checked={isSelected} onChange={(v) => toggle(c.id, v)} label={`Select ${name}`} />
                      </td>
                      <td className="px-3 py-3 max-w-[260px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={name} size="md" className="transition-transform duration-300 group-hover:scale-110" />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 dark:text-white truncate group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">{name}</div>
                            <div className="text-[11px] text-slate-500 truncate">{c.businessName && name !== c.businessName ? c.businessName : [c.city, c.country].filter(Boolean).join(", ") || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 max-w-[220px]">
                        <div className="text-slate-700 dark:text-slate-200 truncate font-medium tabular-nums">{c.phone || "—"}</div>
                        <div className="text-[11px] text-slate-500 truncate">{c.email}</div>
                      </td>
                      <td className="px-3 py-3">
                        {list ? (
                          <Badge color={list.color} dot>
                            {list.name}
                          </Badge>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <StatusPicker value={c.status} onChange={(s) => onStatus(c, s)} />
                      </td>
                      <td className="px-3 py-3">
                        {c.assignedTo ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={c.assignedTo} size="xs" />
                            <span className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[90px]">{c.assignedTo}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap hidden @min-[1060px]:table-cell">
                        <div className="text-xs text-slate-700 dark:text-slate-200">{formatDate(c.createdAt)}</div>
                        <div className="text-[10px] text-slate-400">{c.lastActivityAt ? `Active ${timeAgo(c.lastActivityAt)}` : ""}</div>
                      </td>
                      <td className="px-3 py-3 hidden @min-[1180px]:table-cell">
                        <Counters contact={c} />
                      </td>
                      <td className="pr-4 pl-2 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button size="xs" variant="soft" onClick={() => onOpen(c)} className="gap-1 pr-2">
                            Manage
                            <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                          </Button>
                          <RowMenu contact={c} onAddOpportunity={onAddOpportunity} onBook={onBook} onDelete={onDelete} />
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Cards (phones, tablets and narrow panes) */}
      <div className="@min-[940px]:hidden">
        {contacts.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-1 pb-2">
            <label className="inline-flex items-center gap-2.5 h-9 text-xs font-semibold text-slate-500 dark:text-slate-400 cursor-pointer select-none">
              <Checkbox checked={allSelected} indeterminate={selected.size > 0} onChange={toggleAll} label="Select all on this page" />
              {selected.size > 0 ? `${selected.size} of ${contacts.length} selected` : "Select all"}
            </label>
            {loading && <span className="h-1 w-16 rounded-full overflow-hidden relative bg-slate-200/70 dark:bg-white/10"><span className="crm-progress" /></span>}
          </div>
        )}
        <div key={`m-${animateKey}`} className={cn("grid grid-cols-1 @min-[600px]:grid-cols-2 gap-2.5 transition-opacity", loading && "opacity-60")}>
          <AnimatePresence initial>
            {contacts.map((c, i) => (
              <motion.div key={c.id} custom={i} variants={rowMotion} initial="hidden" animate="show" exit="exit" layout="position" className="min-w-0">
                <LeadCard
                  contact={c}
                  list={c.listId ? listMeta(c.listId) : null}
                  selected={selected.has(c.id)}
                  selecting={selected.size > 0}
                  onToggle={(v) => toggle(c.id, v)}
                  onStatus={onStatus}
                  onOpen={onOpen}
                  onAddOpportunity={onAddOpportunity}
                  onBook={onBook}
                  onDelete={onDelete}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// Touch-first lead card: tap opens the profile, quick actions are always visible (no hover).
function LeadCard({
  contact: c,
  list,
  selected,
  selecting,
  onToggle,
  onStatus,
  onOpen,
  onAddOpportunity,
  onBook,
  onDelete,
}: {
  contact: CrmContactDTO;
  list: CrmListDTO | null;
  selected: boolean;
  selecting: boolean;
  onToggle: (on: boolean) => void;
} & Pick<Props, "onStatus" | "onOpen" | "onAddOpportunity" | "onBook" | "onDelete">) {
  const name = contactDisplayName(c);
  const digits = c.phone.replace(/\D/g, "");
  const sub = [c.businessName && c.businessName !== name ? c.businessName : "", c.city || c.country].filter(Boolean).join(" · ");
  const quick = "inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-500 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/70 dark:ring-white/[0.06] active:scale-90 transition-transform";
  return (
    <Card
      className={cn(
        "relative h-full p-3.5 transition-[box-shadow,border-color] duration-200",
        selected && "border-blue-300 dark:border-blue-500/40 ring-2 ring-blue-500/40 bg-blue-50/40 dark:bg-blue-500/[0.06]"
      )}
      onClick={() => (selecting ? onToggle(!selected) : onOpen(c))}
    >
      <div className="flex items-start gap-3">
        <div onClick={(e) => e.stopPropagation()} className="pt-2.5 pl-0.5">
          <Checkbox checked={selected} onChange={onToggle} label={`Select ${name}`} />
        </div>
        <Avatar name={name} size="md" className="mt-0.5" />
        <div className="min-w-0 flex-1 cursor-pointer">
          <div className="font-bold text-[15px] leading-tight text-slate-900 dark:text-white truncate">{name}</div>
          <div className="text-xs text-slate-500 truncate mt-0.5">{sub || c.email || "No business details"}</div>
          {c.phone && <div className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums truncate mt-0.5">{c.phone}</div>}
        </div>
        <div onClick={(e) => e.stopPropagation()} className="-mr-1 -mt-1">
          <RowMenu contact={c} onAddOpportunity={onAddOpportunity} onBook={onBook} onDelete={onDelete} className="w-10 h-10 rounded-xl" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 mt-3" onClick={(e) => e.stopPropagation()}>
        <StatusPicker value={c.status} onChange={(s) => onStatus(c, s)} />
        {list && (
          <Badge color={list.color} dot>
            {list.name}
          </Badge>
        )}
        {c.tags.slice(0, 2).map((tag) => (
          <span key={tag} className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-200 bg-blue-50 dark:bg-blue-500/15 ring-1 ring-inset ring-blue-200/60 dark:ring-blue-500/20 max-w-[8rem] truncate">
            #{tag}
          </span>
        ))}
        {c.tags.length > 2 && <span className="text-[11px] font-semibold text-slate-400">+{c.tags.length - 2}</span>}
      </div>

      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
        <span className="inline-flex items-center gap-1.5 min-w-0 text-xs text-slate-500 dark:text-slate-400">
          {c.assignedTo ? (
            <>
              <Avatar name={c.assignedTo} size="xs" />
              <span className="truncate max-w-[6.5rem] font-semibold">{c.assignedTo}</span>
            </>
          ) : (
            <>
              <UserRound className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Unassigned</span>
            </>
          )}
        </span>
        <span className="hidden min-[400px]:inline-flex">
          <Counters contact={c} />
        </span>
        <span className="ml-auto flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {c.phone && (
            <a href={`tel:${c.phone}`} className={quick} aria-label={`Call ${name}`} title="Call">
              <Phone className="w-4 h-4" />
            </a>
          )}
          {digits.length >= 7 && (
            <a href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer" className={cn(quick, "text-emerald-600 dark:text-emerald-400")} aria-label={`WhatsApp ${name}`} title="WhatsApp">
              <MessageCircle className="w-4 h-4" />
            </a>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} className={quick} aria-label={`Email ${name}`} title="Email">
              <Mail className="w-4 h-4" />
            </a>
          )}
          <button type="button" onClick={() => onOpen(c)} className={cn(quick, "w-auto px-3 gap-1 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 ring-blue-200/60 dark:ring-blue-500/20")}>
            Open
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </span>
      </div>
    </Card>
  );
}
