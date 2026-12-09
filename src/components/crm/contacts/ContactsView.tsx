"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Contact,
  Download,
  FolderInput,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sheet as SheetIcon,
  SlidersHorizontal,
  Table2,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { crmApi, type ContactQueryResult } from "@/lib/crm/client";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type CrmContactDTO, type CrmContactInput, type CrmListDTO, type LeadStatus } from "@/lib/crm/types";
import { useCrm } from "@/components/crm/CrmProvider";
import { useCrmCommand, useCrmEvent } from "@/components/crm/CrmChrome";
import { BulkBar, bulkButtonClass } from "@/components/crm/BulkBar";
import { PageHeader } from "@/components/crm/PageHeader";
import { DateRangePicker, SheetSection, rangeToIso, toPicked, useMemberOptions, type DateRange } from "@/components/crm/common";
import { LEAD_STATUS_COLOR, color } from "@/components/crm/theme";
import {
  AnimatedNumber,
  Button,
  Card,
  Dropdown,
  EmptyState,
  HScroll,
  IconButton,
  Menu,
  Modal,
  Popover,
  SPRING,
  Segmented,
  Skeleton,
  cn,
  useFeedback,
} from "@/components/crm/ui";
import { ContactFormModal } from "@/components/crm/contacts/ContactFormModal";
import { ImportModal } from "@/components/crm/contacts/ImportModal";
import { ListFormModal } from "@/components/crm/contacts/ListFormModal";
import { LeadsTable } from "@/components/crm/contacts/LeadsTable";
import { LeadSheet } from "@/components/crm/contacts/LeadSheet";
import { OpportunityModal } from "@/components/crm/opportunities/OpportunityModal";
import { AppointmentModal } from "@/components/crm/calendar/AppointmentModal";

type View = "table" | "sheet";

const SORTS = [
  { field: "createdAt", dir: "desc", label: "Newest first" },
  { field: "createdAt", dir: "asc", label: "Oldest first" },
  { field: "lastActivityAt", dir: "desc", label: "Recent activity" },
  { field: "businessName", dir: "asc", label: "Business name A–Z" },
  { field: "firstName", dir: "asc", label: "First name A–Z" },
] as const;

function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function ContactsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listParam = searchParams.get("list") || "all";
  const { lists, listTotals, me, members, refreshLists } = useCrm();
  const { toast, confirm } = useFeedback();
  const ownerOptions = useMemberOptions(false);

  const [view, setViewState] = React.useState<View>("table");
  const [q, setQ] = React.useState("");
  const debouncedQ = useDebounced(q);
  const [status, setStatus] = React.useState<"" | LeadStatus>("");
  const [assignedTo, setAssignedTo] = React.useState("");
  const [range, setRange] = React.useState<DateRange>({ preset: "all" });
  const [sort, setSort] = React.useState<{ field: string; dir: "asc" | "desc" }>({ field: "createdAt", dir: "desc" });
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(50);
  const [data, setData] = React.useState<ContactQueryResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = React.useState(0);

  const [addOpen, setAddOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [listModal, setListModal] = React.useState<{ open: boolean; list: CrmListDTO | null }>({ open: false, list: null });
  const [oppFor, setOppFor] = React.useState<CrmContactDTO | null>(null);
  const [apptFor, setApptFor] = React.useState<CrmContactDTO | null>(null);
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  // The shell's "New lead" button (sidebar / mobile FAB) opens this page's form, pre-set to the open list.
  useCrmCommand("new-lead", () => setAddOpen(true));
  useCrmEvent("contact-created", () => setReloadKey((k) => k + 1));

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("crm.contacts.view");
      if (saved === "sheet" || saved === "table") setViewState(saved);
    } catch {}
  }, []);
  const setView = (v: View) => {
    setViewState(v);
    setPage(1);
    try {
      localStorage.setItem("crm.contacts.view", v);
    } catch {}
  };

  const activeList = lists.find((l) => l.id === listParam) || null;
  const pageSize = view === "sheet" ? 100 : limit;

  const query = React.useMemo(
    () => ({
      list: listParam === "all" ? undefined : listParam,
      q: debouncedQ || undefined,
      status: status || undefined,
      assignedTo: assignedTo || undefined,
      ...rangeToIso(range),
      sort: sort.field,
      dir: sort.dir,
    }),
    [listParam, debouncedQ, status, assignedTo, range, sort]
  );

  // Any filter change goes back to page 1 and clears the selection.
  React.useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [query]);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    crmApi.contacts
      .query({ ...query, page, limit: pageSize })
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && toast(e.message, "error"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query, page, pageSize, reloadKey, toast]);

  const reload = () => {
    setReloadKey((k) => k + 1);
    refreshLists();
  };

  const selectList = (id: string) => router.replace(id === "all" ? "/crm/contacts" : `/crm/contacts?list=${id}`, { scroll: false });

  const replaceContact = (contact: CrmContactDTO) =>
    setData((d) => (d ? { ...d, contacts: d.contacts.map((c) => (c.id === contact.id ? { ...c, ...contact } : c)) } : d));

  const patchContact = async (id: string, patch: CrmContactInput) => {
    const before = data?.contacts.find((c) => c.id === id);
    if (before) replaceContact({ ...before, ...(patch as Partial<CrmContactDTO>), customFields: { ...before.customFields, ...(patch.customFields || {}) } });
    try {
      const res = await crmApi.contacts.update(id, patch);
      replaceContact(res.contact);
      if (patch.listId !== undefined) refreshLists();
      return res.contact;
    } catch (e) {
      if (before) replaceContact(before);
      toast((e as Error).message, "error");
      throw e;
    }
  };

  const createFromSheet = async (input: CrmContactInput) => {
    const res = await crmApi.contacts.create({ listId: activeList?.id || "", ...input });
    setData((d) => (d ? { ...d, contacts: [...d.contacts, res.contact], total: d.total + 1 } : d));
    refreshLists();
    return res.contact;
  };

  const deleteContact = async (contact: CrmContactDTO) => {
    const ok = await confirm({
      title: "Delete this lead?",
      message: "The lead, its notes, tasks, opportunities and appointments will be permanently deleted.",
      confirmLabel: "Delete lead",
      danger: true,
    });
    if (!ok) return;
    try {
      await crmApi.contacts.remove(contact.id);
      setData((d) => (d ? { ...d, contacts: d.contacts.filter((c) => c.id !== contact.id), total: d.total - 1 } : d));
      toast("Lead deleted");
      refreshLists();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const runBulk = async (action: string, value?: string, label?: string) => {
    const ids = [...selected];
    if (action === "delete") {
      const ok = await confirm({
        title: `Delete ${ids.length} lead${ids.length > 1 ? "s" : ""}?`,
        message: "Their notes, tasks, opportunities and appointments will also be deleted. This can't be undone.",
        confirmLabel: "Delete",
        danger: true,
      });
      if (!ok) return;
    }
    try {
      const res = await crmApi.contacts.bulk(ids, action, value);
      toast(`${label || "Updated"} ${res.affected} lead${res.affected === 1 ? "" : "s"}`);
      setSelected(new Set());
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const deleteList = async (list: CrmListDTO) => {
    const ok = await confirm({
      title: `Delete “${list.name}”?`,
      message: `The ${list.count} lead(s) in it are kept and moved to “No list”.`,
      confirmLabel: "Delete list",
      danger: true,
    });
    if (!ok) return;
    try {
      await crmApi.lists.remove(list.id);
      toast("List deleted");
      if (listParam === list.id) selectList("all");
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const exportCsv = () => {
    // API download (Content-Disposition: attachment), not a page navigation.
    const link = document.createElement("a");
    link.href = crmApi.contacts.exportUrl(query);
    link.download = "";
    link.click();
    toast("Preparing your CSV download…", "info");
  };

  const contacts = data?.contacts || [];
  const total = data?.total || 0;
  const counts = data?.statusCounts;
  const countAll = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const filtersActive = !!(q || status || assignedTo || range.preset !== "all");
  const sortIsDefault = sort.field === "createdAt" && sort.dir === "desc";
  const sheetFilterCount = (assignedTo ? 1 : 0) + (range.preset !== "all" ? 1 : 0) + (sortIsDefault ? 0 : 1);
  const sortLabel = SORTS.find((s) => s.field === sort.field && s.dir === sort.dir)?.label || "Sort";
  const ownerFilterOptions = [{ value: "", label: "Any owner", icon: UsersRound }, { value: "unassigned", label: "Unassigned", icon: UserRound }, ...ownerOptions];
  const clearFilters = () => {
    setQ("");
    setStatus("");
    setAssignedTo("");
    setRange({ preset: "all" });
  };
  const listMeta = (id: string) => lists.find((l) => l.id === id) || null;
  const firstLoad = loading && !data;

  return (
    <div className="flex flex-col pb-4">
      <PageHeader
        icon={Contact}
        title={activeList ? activeList.name : listParam === "none" ? "Leads without a list" : "Contacts"}
        subtitle={activeList?.description || "Every lead in one place. Filter, edit in the sheet, and export."}
        actions={
          <>
            <Button size="sm" icon={Upload} onClick={() => setImportOpen(true)} className="max-md:h-10 max-md:flex-1 max-md:rounded-xl">
              Import
            </Button>
            <Button size="sm" icon={Download} onClick={exportCsv} disabled={!total} className="max-md:h-10 max-md:flex-1 max-md:rounded-xl">
              Export
            </Button>
            <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setAddOpen(true)} className="hidden lg:inline-flex">
              Add lead
            </Button>
          </>
        }
      />

      {/* Category cards */}
      <div className="px-4 sm:px-6 lg:px-8">
        <LayoutGroup id="list-cards">
          <HScroll innerClassName="gap-2.5 sm:gap-3 py-1.5 px-1" scrollerClassName="-mx-1 snap-x snap-mandatory md:snap-none scroll-px-1">
            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setListModal({ open: true, list: null })}
              className="group snap-start shrink-0 w-28 sm:w-40 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-500/40 hover:bg-blue-50/40 dark:hover:bg-blue-500/5 transition-colors cursor-pointer min-h-[108px] sm:min-h-[116px]"
            >
              <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/5 group-hover:bg-blue-100 dark:group-hover:bg-blue-500/15 flex items-center justify-center transition-colors">
                <FolderPlus className="w-4.5 h-4.5 transition-transform group-hover:scale-110" />
              </span>
              <span className="text-xs font-bold">New list</span>
            </motion.button>
            <ListCard index={0} title="All Leads" count={listTotals.total} total={listTotals.total} subtitle={`${lists.length} list${lists.length === 1 ? "" : "s"}`} active={listParam === "all"} onClick={() => selectList("all")} colorName="indigo" gradient />
            {lists.map((list, i) => (
              <ListCard
                key={list.id}
                index={i + 1}
                title={list.name}
                count={list.count}
                total={listTotals.total}
                subtitle={listTotals.total ? `${Math.round((list.count / listTotals.total) * 100)}% of all leads` : "No leads yet"}
                colorName={list.color}
                active={listParam === list.id}
                onClick={() => selectList(list.id)}
                menu={
                  <Menu
                    header={list.name}
                    trigger={(props) => <IconButton {...props} icon={MoreHorizontal} label="List options" className="w-8 h-8 -mr-2 -mt-1.5" />}
                    items={[
                      { label: "Edit list", icon: Pencil, onClick: () => setListModal({ open: true, list }) },
                      ...(me.isAdmin ? [{ label: "Delete list", icon: Trash2, danger: true, onClick: () => deleteList(list) }] : []),
                    ]}
                  />
                }
              />
            ))}
            {listTotals.unlisted > 0 && (
              <ListCard index={lists.length + 1} title="No list" count={listTotals.unlisted} total={listTotals.total} subtitle="Not in any list yet" colorName="slate" active={listParam === "none"} onClick={() => selectList("none")} />
            )}
          </HScroll>
        </LayoutGroup>
      </div>

      {/* Status filter */}
      <div className="px-4 sm:px-6 lg:px-8 mt-3 sm:mt-4">
        <LayoutGroup id="status-chips">
          <HScroll innerClassName="gap-1.5 py-0.5" scrollerClassName="-mx-4 px-4 sm:mx-0 sm:px-0">
            <StatusChip label="All" count={countAll} active={!status} onClick={() => setStatus("")} />
            {LEAD_STATUSES.map((s) => (
              <StatusChip key={s} label={LEAD_STATUS_LABELS[s]} count={counts?.[s] ?? 0} dot={color(LEAD_STATUS_COLOR[s]).dot} active={status === s} onClick={() => setStatus(status === s ? "" : s)} />
            ))}
          </HScroll>
        </LayoutGroup>
      </div>

      {/* Toolbar */}
      <div className="px-4 sm:px-6 lg:px-8 mt-3 sm:mt-4 flex flex-col xl:flex-row gap-2 xl:items-center">
        <div className="flex items-center gap-2 flex-1 min-w-0 xl:max-w-sm">
          <div className="relative flex-1 min-w-0 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              enterKeyHint="search"
              placeholder="Search name, business, phone, email, tag…"
              className="w-full h-11 md:h-10 pl-9 pr-9 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-base md:text-sm outline-none transition-all shadow-sm focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
            />
            <AnimatePresence>
              {q && (
                <motion.button
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQ("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          {/* Phones: everything else lives in the filter sheet */}
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={cn(
              "md:hidden relative shrink-0 h-11 px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-semibold shadow-sm cursor-pointer active:scale-95 transition-transform",
              sheetFilterCount
                ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300"
                : "border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-200"
            )}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {sheetFilterCount > 0 && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">{sheetFilterCount}</span>
            )}
          </button>
        </div>
        <div className="hidden md:flex flex-wrap items-center gap-2">
          <DateRangePicker value={range} onChange={setRange} />
          {me.scope === "all" && <Dropdown value={assignedTo} onChange={setAssignedTo} className="w-44" width={200} label="Owner filter" options={ownerFilterOptions} />}
          <Menu
            align="start"
            header="Sort by"
            trigger={(props) => (
              <Button {...props} size="md" icon={ArrowUpDown}>
                {sortLabel}
              </Button>
            )}
            items={SORTS.map((s) => ({
              label: s.label,
              active: s.field === sort.field && s.dir === sort.dir,
              onClick: () => setSort({ field: s.field, dir: s.dir }),
            }))}
          />
          <AnimatePresence>
            {filtersActive && (
              <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
                <Button size="md" variant="ghost" icon={X} onClick={clearFilters}>
                  Clear filters
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="hidden md:block xl:ml-auto">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table", icon: Table2 },
              { value: "sheet", label: "Sheet", icon: SheetIcon },
            ]}
          />
        </div>
      </div>

      {/* Data */}
      <div className="px-4 sm:px-6 lg:px-8 mt-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={firstLoad ? "loading" : total === 0 && view === "table" ? "empty" : view}
            initial={{ opacity: 0, y: 12, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: "none" } }}
            exit={{ opacity: 0, y: -8, scale: 0.995 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {firstLoad ? (
              <TableSkeleton />
            ) : total === 0 && view === "table" ? (
              <Card>
                <EmptyState
                  icon={UsersRound}
                  title={filtersActive ? "No leads match these filters" : activeList ? `“${activeList.name}” is empty` : "No leads yet"}
                  description={filtersActive ? "Try a different search, status or date range." : "Add leads one by one, import a CSV, or switch to Sheet view and start typing."}
                  action={
                    filtersActive ? (
                      <Button size="sm" icon={X} onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : (
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button size="sm" icon={Upload} onClick={() => setImportOpen(true)}>
                          Import CSV
                        </Button>
                        <Button size="sm" icon={SheetIcon} onClick={() => setView("sheet")}>
                          Open sheet
                        </Button>
                        <Button size="sm" variant="primary" icon={Plus} onClick={() => setAddOpen(true)}>
                          Add lead
                        </Button>
                      </div>
                    )
                  }
                />
              </Card>
            ) : view === "table" ? (
              <LeadsTable
                contacts={contacts}
                loading={loading}
                animateKey={`${JSON.stringify(query)}-${page}`}
                selected={selected}
                onSelect={setSelected}
                listMeta={listMeta}
                onStatus={(c, s) => patchContact(c.id, { status: s }).catch(() => undefined)}
                onOpen={(c) => router.push(`/crm/contacts/${c.id}`)}
                onAddOpportunity={setOppFor}
                onBook={setApptFor}
                onDelete={deleteContact}
              />
            ) : (
              <LeadSheet
                contacts={contacts}
                loading={loading}
                listId={listParam}
                onPatch={patchContact}
                onCreate={createFromSheet}
                onOpen={(c) => router.push(`/crm/contacts/${c.id}`)}
                onAddOpportunity={setOppFor}
                onBook={setApptFor}
                onDelete={deleteContact}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 text-xs text-slate-500">
            <span>
              Showing <b className="text-slate-700 dark:text-slate-200">{(page - 1) * pageSize + 1}</b>–<b className="text-slate-700 dark:text-slate-200">{Math.min(page * pageSize, total)}</b> of{" "}
              <b className="text-slate-700 dark:text-slate-200">
                <AnimatedNumber value={total} />
              </b>{" "}
              leads
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {view === "table" && (
                <Dropdown
                  size="sm"
                  width={130}
                  value={String(limit)}
                  onChange={(v) => {
                    setLimit(Number(v));
                    setPage(1);
                  }}
                  options={[25, 50, 100, 200].map((n) => ({ value: String(n), label: `${n} / page` }))}
                  className="w-32 max-sm:h-10 max-sm:rounded-xl"
                  label="Rows per page"
                />
              )}
              <Button size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="max-sm:h-10 max-sm:flex-1 max-sm:rounded-xl">
                Previous
              </Button>
              <Button size="sm" disabled={page * pageSize >= total} onClick={() => setPage((p) => p + 1)} className="max-sm:h-10 max-sm:flex-1 max-sm:rounded-xl">
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
        {/* Room for the floating bulk bar so it never covers the last row */}
        {selected.size > 0 && <div className="h-20 lg:h-16" />}
      </div>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())} label="selected">
        <Menu
          align="start"
          header="Set status"
          trigger={(props) => (
            <Button {...props} size="sm" className={bulkButtonClass}>
              Status
            </Button>
          )}
          items={LEAD_STATUSES.map((s) => ({ label: LEAD_STATUS_LABELS[s], onClick: () => runBulk("status", s, "Updated") }))}
        />
        <Menu
          align="start"
          header="Assign to"
          trigger={(props) => (
            <Button {...props} size="sm" icon={UserRound} className={bulkButtonClass}>
              Assign
            </Button>
          )}
          items={[{ label: "Unassigned", onClick: () => runBulk("assign", "", "Unassigned") }, ...members.map((m) => ({ label: m.username, onClick: () => runBulk("assign", m.username, "Assigned") }))]}
        />
        <Menu
          align="start"
          header="Move to list"
          trigger={(props) => (
            <Button {...props} size="sm" icon={FolderInput} className={bulkButtonClass}>
              Move
            </Button>
          )}
          items={[{ label: "No list", onClick: () => runBulk("list", "", "Moved") }, ...lists.map((l) => ({ label: l.name, onClick: () => runBulk("list", l.id, "Moved") }))]}
        />
        <BulkTagButton onApply={(tag, remove) => runBulk(remove ? "removeTag" : "addTag", tag, remove ? "Untagged" : "Tagged")} />
        <Button size="sm" variant="danger" icon={Trash2} onClick={() => runBulk("delete", undefined, "Deleted")} className={bulkButtonClass}>
          Delete
        </Button>
      </BulkBar>

      {/* Phones: filters, sort and view in a bottom sheet */}
      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter & sort"
        description={`${total.toLocaleString()} lead${total === 1 ? "" : "s"} match`}
        icon={SlidersHorizontal}
        size="sm"
        footer={
          <>
            <Button
              size="sm"
              variant="ghost"
              disabled={!filtersActive && sortIsDefault}
              onClick={() => {
                clearFilters();
                setSort({ field: "createdAt", dir: "desc" });
              }}
            >
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={() => setFiltersOpen(false)}>
              Show {total.toLocaleString()} lead{total === 1 ? "" : "s"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <SheetSection label="View">
            <Segmented
              value={view}
              onChange={setView}
              className="w-full [&>button]:flex-1 [&>button]:justify-center"
              options={[
                { value: "table", label: "Cards", icon: Table2 },
                { value: "sheet", label: "Sheet", icon: SheetIcon },
              ]}
            />
          </SheetSection>
          <SheetSection label="Date added">
            <DateRangePicker value={range} onChange={setRange} className="w-full justify-start" />
          </SheetSection>
          {me.scope === "all" && (
            <SheetSection label="Owner">
              <Dropdown value={assignedTo} onChange={setAssignedTo} label="Owner" options={ownerFilterOptions} />
            </SheetSection>
          )}
          <SheetSection label="Sort by">
            <div className="flex flex-col rounded-2xl ring-1 ring-slate-200/80 dark:ring-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
              {SORTS.map((s) => {
                const active = s.field === sort.field && s.dir === sort.dir;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSort({ field: s.field, dir: s.dir })}
                    className={cn(
                      "flex items-center justify-between gap-3 min-h-12 px-4 text-left text-[15px] font-semibold cursor-pointer transition-colors",
                      active ? "text-blue-700 bg-blue-50/70 dark:text-blue-300 dark:bg-blue-500/10" : "text-slate-700 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/5"
                    )}
                  >
                    {s.label}
                    <span className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", active ? "border-blue-600" : "border-slate-300 dark:border-white/20")}>
                      {active && <motion.span layoutId="sort-radio" transition={SPRING} className="w-2.5 h-2.5 rounded-full bg-blue-600" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </SheetSection>
        </div>
      </Modal>

      <ContactFormModal open={addOpen} onClose={() => setAddOpen(false)} defaultListId={activeList?.id || ""} onCreated={() => setReloadKey((k) => k + 1)} />
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} defaultListId={activeList?.id || ""} onImported={() => setReloadKey((k) => k + 1)} />
      <ListFormModal open={listModal.open} list={listModal.list} onClose={() => setListModal({ open: false, list: null })} onSaved={(list) => !listModal.list && selectList(list.id)} />
      <OpportunityModal
        open={!!oppFor}
        onClose={() => setOppFor(null)}
        defaultContact={oppFor ? toPicked(oppFor) : null}
        onSaved={() => {
          setOppFor(null);
          setReloadKey((k) => k + 1);
        }}
      />
      <AppointmentModal open={!!apptFor} onClose={() => setApptFor(null)} defaultContact={apptFor ? toPicked(apptFor) : null} onSaved={() => setApptFor(null)} />
    </div>
  );
}

function TableSkeleton() {
  return (
    <Card className="p-4 flex flex-col gap-3">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex items-center gap-4" style={{ opacity: 1 - i * 0.1 }}>
          <Skeleton className="w-4 h-4 rounded" />
          <Skeleton className="w-9 h-9 rounded-full" />
          <div className="flex-1 flex flex-col gap-1.5">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-2.5 w-1/5" />
          </div>
          <Skeleton className="hidden md:block h-5 w-24 rounded-full" />
          <Skeleton className="hidden md:block h-5 w-20 rounded-full" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </Card>
  );
}

// Share-of-all-leads ring for a list card.
function ShareRing({ value, hex }: { value: number; hex: string }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="w-10 h-10 sm:w-11 sm:h-11 -rotate-90 shrink-0">
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" className="stroke-slate-100 dark:stroke-white/[0.07]" />
      <motion.circle
        cx="20"
        cy="20"
        r={r}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        stroke={hex}
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

function ListCard({
  index,
  title,
  count,
  total,
  subtitle,
  colorName,
  active,
  onClick,
  menu,
  gradient,
}: {
  index: number;
  title: string;
  count: number;
  total: number;
  subtitle: string;
  colorName?: string;
  active: boolean;
  onClick: () => void;
  menu?: React.ReactNode;
  gradient?: boolean;
}) {
  const c = color(colorName);
  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "group relative snap-start shrink-0 w-[11.5rem] sm:w-56 rounded-2xl p-3.5 sm:p-4 text-left cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
        "bg-white/90 dark:bg-[#0F172A]/90 border shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-16px_rgba(15,23,42,0.18)] transition-[border-color,box-shadow] duration-300",
        active ? "border-transparent" : "border-slate-200/70 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20"
      )}
    >
      {active && (
        <motion.span
          layoutId="listCardActive"
          transition={SPRING}
          className="absolute inset-0 rounded-2xl ring-2 ring-blue-500 dark:ring-blue-400 shadow-[0_10px_28px_-18px_rgba(37,99,235,0.7)] bg-blue-50/60 dark:bg-blue-500/[0.08]"
        />
      )}
      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn("w-2 h-2 rounded-full shrink-0", gradient ? "bg-blue-500" : c.dot)} />
          <span className={cn("text-xs font-bold truncate", active ? "text-blue-700 dark:text-blue-300" : "text-slate-600 dark:text-slate-300")}>{title}</span>
        </div>
        <div onClick={(e) => e.stopPropagation()}>{menu}</div>
      </div>
      <div className="relative flex items-end justify-between gap-2 mt-2">
        <div className="min-w-0">
          <div className="text-[24px] sm:text-[28px] leading-none font-extrabold tracking-tight text-slate-900 dark:text-white">
            <AnimatedNumber value={count} />
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5 truncate">{subtitle}</div>
        </div>
        <ShareRing value={total ? count / total : 0} hex={gradient ? "#3b82f6" : c.hex} />
      </div>
    </motion.div>
  );
}

function StatusChip({ label, count, active, onClick, dot }: { label: string; count: number; active: boolean; onClick: () => void; dot?: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      type="button"
      onClick={onClick}
      className={cn(
        "relative shrink-0 inline-flex items-center gap-2 h-8 pointer-coarse:h-9 px-3 rounded-full text-xs font-bold border cursor-pointer transition-colors duration-200",
        active ? "border-transparent text-white" : "bg-white/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-slate-300"
      )}
    >
      {active && <motion.span layoutId="statusChipActive" transition={SPRING} className="absolute inset-0 rounded-full bg-blue-600 shadow-[0_4px_12px_-4px_rgba(37,99,235,0.6)]" />}
      {dot && <span className={cn("relative w-1.5 h-1.5 rounded-full", dot, active && "ring-1 ring-white")} />}
      <span className="relative">{label}</span>
      <span className={cn("relative tabular-nums text-[10px]", active ? "opacity-70" : "text-slate-400")}>
        <AnimatedNumber value={count} duration={0.6} />
      </span>
    </motion.button>
  );
}

function BulkTagButton({ onApply }: { onApply: (tag: string, remove: boolean) => void }) {
  const [tag, setTag] = React.useState("");
  return (
    <Popover
      width={240}
      title="Add or remove a tag"
      trigger={(props) => (
        <Button {...props} size="sm" icon={Tag} className={bulkButtonClass}>
          Tags
        </Button>
      )}
    >
      {(close) => (
        <div className="p-2 flex flex-col gap-2">
          <input
            autoFocus
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="Tag name"
            className="h-11 sm:h-9 px-3 rounded-xl sm:rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-base sm:text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
          />
          <div className="flex gap-2">
            <Button
              size="xs"
              variant="primary"
              disabled={!tag.trim()}
              onClick={() => {
                onApply(tag.trim(), false);
                setTag("");
                close();
              }}
              className="flex-1 max-sm:h-11 max-sm:text-sm max-sm:rounded-xl"
            >
              Add tag
            </Button>
            <Button
              size="xs"
              disabled={!tag.trim()}
              onClick={() => {
                onApply(tag.trim(), true);
                setTag("");
                close();
              }}
              className="flex-1 max-sm:h-11 max-sm:text-sm max-sm:rounded-xl"
            >
              Remove tag
            </Button>
          </div>
        </div>
      )}
    </Popover>
  );
}
