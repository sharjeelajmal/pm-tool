"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CalendarPlus,
  Contact,
  FolderPlus,
  Kanban,
  LayoutDashboard,
  Plus,
  Settings,
  ShieldCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { AppShell, useShell, type ShellAction } from "@/components/shell/AppShell";
import { ChipTabs, MenuItem, MenuSection, SidebarItem, SidebarSection } from "@/components/shell/primitives";
import type { WorkspaceSession } from "@/components/shell/useWorkspaceSession";
import { useCrm } from "@/components/crm/CrmProvider";
import { AccessModal } from "@/components/crm/AccessModal";
import { CrmChromeProvider, useEmitCrmEvent, useRunCrmCommand, type CrmCommand } from "@/components/crm/CrmChrome";
import { ContactFormModal } from "@/components/crm/contacts/ContactFormModal";
import { ListFormModal } from "@/components/crm/contacts/ListFormModal";
import { color } from "@/components/crm/theme";
import { Avatar } from "@/components/crm/ui";

type SectionKey = "dashboard" | "contacts" | "opportunities" | "calendar" | "settings";

interface Section {
  key: SectionKey;
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
}

const SECTIONS: Section[] = [
  { key: "dashboard", href: "/crm", label: "Dashboard", short: "Dashboard", icon: LayoutDashboard },
  { key: "contacts", href: "/crm/contacts", label: "Contacts", short: "Contacts", icon: Contact },
  { key: "opportunities", href: "/crm/opportunities", label: "Opportunities", short: "Pipeline", icon: Kanban },
  { key: "calendar", href: "/crm/calendar", label: "Calendar", short: "Calendar", icon: CalendarDays },
  { key: "settings", href: "/crm/settings", label: "Settings", short: "Settings", icon: Settings },
];

const ALL_LEADS_DOT = "bg-blue-500";

function activeSection(pathname: string): SectionKey {
  const match = SECTIONS.filter((s) => s.href !== "/crm").find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
  return match?.key || "dashboard";
}

// The shell's main button follows the page: each page registers what it opens (see CrmChrome).
function primaryFor(pathname: string): { label: string; icon: LucideIcon; command: CrmCommand } {
  if (pathname.startsWith("/crm/opportunities")) return { label: "New opportunity", icon: Plus, command: "new-opportunity" };
  if (pathname.startsWith("/crm/calendar")) return { label: "New appointment", icon: CalendarPlus, command: "new-appointment" };
  if (pathname.startsWith("/crm/contacts/")) return { label: "Book follow-up", icon: CalendarPlus, command: "book-follow-up" };
  return { label: "New lead", icon: UserPlus, command: "new-lead" };
}

// Pages with their own full-height scroll areas (kanban columns, time grid) manage scrolling themselves.
function scrollModeFor(pathname: string): "shell" | "content" {
  return pathname.startsWith("/crm/opportunities") || pathname.startsWith("/crm/calendar") ? "content" : "shell";
}

/* ------------------------------------------------------------------ */
/* Lead lists (desktop sidebar + mobile menu)                          */
/* ------------------------------------------------------------------ */

function useLeadListLinks() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { lists, listTotals } = useCrm();
  const current = pathname === "/crm/contacts" ? params.get("list") || "all" : "";
  const items = [
    { id: "all", href: "/crm/contacts", name: "All leads", count: listTotals.total, dot: ALL_LEADS_DOT },
    ...lists.map((l) => ({ id: l.id, href: `/crm/contacts?list=${l.id}`, name: l.name, count: l.count, dot: color(l.color).dot })),
    ...(listTotals.unlisted > 0 ? [{ id: "none", href: "/crm/contacts?list=none", name: "No list", count: listTotals.unlisted, dot: "bg-slate-300 dark:bg-slate-600" }] : []),
  ];
  return { items, current, hasLists: lists.length > 0 };
}

function SidebarLists({ onNew }: { onNew: () => void }) {
  const { items, current, hasLists } = useLeadListLinks();
  return (
    <SidebarSection
      title="Lead lists"
      action={
        <button
          type="button"
          onClick={onNew}
          title="New list"
          aria-label="New list"
          className="w-6 h-6 -mr-1.5 rounded-md flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-white/10 transition-[transform,color] hover:rotate-90 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      }
    >
      {items.map((item) => (
        <SidebarItem key={item.id} href={item.href} label={item.name} dotClassName={item.dot} count={item.count} active={current === item.id} group="crm-lists" />
      ))}
      {!hasLists && (
        <button type="button" onClick={onNew} className="text-left px-3 h-8 text-xs font-semibold text-slate-400 hover:text-blue-600 cursor-pointer">
          + Create your first list
        </button>
      )}
    </SidebarSection>
  );
}

function MenuLists({ onNew }: { onNew: () => void }) {
  const { closeMenu } = useShell();
  const { items, current } = useLeadListLinks();
  return (
    <MenuSection title="Lead lists">
      {items.map((item) => (
        <MenuItem key={item.id} href={item.href} label={item.name} dotClassName={item.dot} count={item.count} active={current === item.id} onClick={closeMenu} />
      ))}
      <MenuItem
        icon={FolderPlus}
        label="New list"
        description="Group leads by country, niche or source"
        onClick={() => {
          closeMenu();
          onNew();
        }}
      />
    </MenuSection>
  );
}

function CrmMenu({ section, onNewList, onTeam }: { section: SectionKey; onNewList: () => void; onTeam: () => void }) {
  const { closeMenu } = useShell();
  const { me, members } = useCrm();
  const team = members.filter((m) => !m.isAdmin).length;
  return (
    <>
      <MenuSection title="Leads">
        {SECTIONS.map((s) => (
          <MenuItem key={s.key} href={s.href} label={s.label} icon={s.icon} active={s.key === section} onClick={closeMenu} />
        ))}
      </MenuSection>
      <React.Suspense fallback={null}>
        <MenuLists onNew={onNewList} />
      </React.Suspense>
      {me.isAdmin && (
        <MenuSection title="Admin">
          <MenuItem
            icon={ShieldCheck}
            label="Team access"
            description={team ? `${team} team member${team === 1 ? "" : "s"} can open Leads` : "Only you can open Leads"}
            onClick={() => {
              closeMenu();
              onTeam();
            }}
          />
        </MenuSection>
      )}
    </>
  );
}

function TeamAccessButton({ onClick }: { onClick: () => void }) {
  const { members } = useCrm();
  const team = members.filter((m) => !m.isAdmin);
  return (
    <button
      type="button"
      onClick={onClick}
      title="Choose who can access the Leads module"
      className="group flex items-center gap-2.5 h-10 px-2.5 rounded-xl text-[13px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
    >
      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 flex items-center justify-center transition-colors group-hover:bg-white group-hover:text-slate-800 group-hover:shadow-sm dark:group-hover:bg-white/[0.1] dark:group-hover:text-white">
        <ShieldCheck className="w-4 h-4" />
      </span>
      <span className="flex-1 text-left truncate">Team access</span>
      {team.length > 0 && (
        <span className="flex -space-x-1.5">
          {team.slice(0, 3).map((m) => (
            <Avatar key={m.username} name={m.username} size="xs" />
          ))}
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

function CrmShellInner({ children, session, fabHidden }: { children: React.ReactNode; session?: WorkspaceSession | null; fabHidden: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { me, setAccessOpen } = useCrm();
  const runCommand = useRunCrmCommand();
  const emit = useEmitCrmEvent();
  const [newListOpen, setNewListOpen] = React.useState(false);
  const [newLeadOpen, setNewLeadOpen] = React.useState(false);

  const section = activeSection(pathname);
  const primary = primaryFor(pathname);
  const isContactDetail = pathname.startsWith("/crm/contacts/");
  // Animate between modules, but not between a lead list and the next (same page).
  const pageKey = isContactDetail ? "contact-detail" : pathname;

  React.useEffect(() => {
    SECTIONS.forEach((s) => router.prefetch(s.href));
  }, [router]);

  const primaryAction: ShellAction = {
    label: primary.label,
    icon: primary.icon,
    onClick: () => {
      // Pages open their own form (with their context); elsewhere "New lead" falls back to the shell's form.
      if (!runCommand(primary.command) && primary.command === "new-lead") setNewLeadOpen(true);
    },
  };

  const openNewList = React.useCallback(() => setNewListOpen(true), []);
  const openTeam = React.useCallback(() => setAccessOpen(true), [setAccessOpen]);

  const sidebar = (
    <>
      <SidebarSection title="Leads">
        {SECTIONS.map((s) => (
          <SidebarItem key={s.key} href={s.href} label={s.label} icon={s.icon} active={s.key === section} group="crm-sections" />
        ))}
      </SidebarSection>
      <React.Suspense fallback={null}>
        <SidebarLists onNew={openNewList} />
      </React.Suspense>
    </>
  );

  const subnav = (
    <ChipTabs<SectionKey>
      items={SECTIONS.map((s) => ({ value: s.key, label: s.short, icon: s.icon }))}
      value={section}
      onChange={(key) => {
        const target = SECTIONS.find((s) => s.key === key);
        if (target && target.key !== section) router.push(target.href);
      }}
      className="-mx-4 px-4"
    />
  );

  return (
    <>
      <AppShell
        module="crm"
        title="Leads"
        session={session}
        primaryAction={primaryAction}
        hideFab={fabHidden}
        sidebar={sidebar}
        sidebarFooter={me.isAdmin ? <TeamAccessButton onClick={openTeam} /> : undefined}
        menu={<CrmMenu section={section} onNewList={openNewList} onTeam={openTeam} />}
        // The lead page has its own sticky back bar on phones, so the section switcher would only eat height.
        subnav={isContactDetail ? undefined : subnav}
        scroll={scrollModeFor(pathname)}
        pageKey={pageKey}
      >
        {children}
      </AppShell>

      {me.isAdmin && <AccessModal />}
      <ListFormModal open={newListOpen} onClose={() => setNewListOpen(false)} onSaved={(list) => router.push(`/crm/contacts?list=${list.id}`)} />
      <ContactFormModal open={newLeadOpen} onClose={() => setNewLeadOpen(false)} onCreated={() => emit("contact-created")} />
    </>
  );
}

export function CrmShell({ children, session }: { children: React.ReactNode; session?: WorkspaceSession | null }) {
  const [fabHidden, setFabHidden] = React.useState(false);
  return (
    <CrmChromeProvider onFabHiddenChange={setFabHidden}>
      <CrmShellInner session={session} fabHidden={fabHidden}>
        {children}
      </CrmShellInner>
    </CrmChromeProvider>
  );
}
