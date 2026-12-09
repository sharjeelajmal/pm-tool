"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { FolderKanban, Globe, Plus, Star } from "lucide-react";
import { AppShell, MenuItem, MenuSection, SidebarItem, SidebarSection, useShell, type WorkspaceSession } from "@/components/shell";
import { FeedbackProvider } from "@/components/crm/ui";
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL } from "@/lib/projects/types";
import { ProjectsProvider, useProjects } from "@/components/projects/ProjectsProvider";
import { STATUS_TONE } from "@/components/projects/utils";

/** Which portfolio filter the current URL shows ("" when not on the gallery). */
function useCurrentFilter() {
  const pathname = usePathname();
  const params = useSearchParams();
  if (pathname !== "/projects") return { onGallery: false, view: "", status: "" };
  return { onGallery: true, view: params.get("view") || "", status: params.get("status") || "" };
}

function useNavModel() {
  const { stats, projects } = useProjects();
  const { onGallery, view, status } = useCurrentFilter();
  const loaded = projects !== null;
  const portfolio = [
    { key: "all", label: "All projects", icon: FolderKanban, href: "/projects", count: loaded ? stats.total : undefined, active: onGallery && !view && !status },
    { key: "featured", label: "Featured", icon: Star, href: "/projects?view=featured", count: loaded ? stats.featured : undefined, active: onGallery && view === "featured" && !status },
    { key: "shared", label: "Shared with clients", icon: Globe, href: "/projects?view=shared", count: loaded ? stats.shared : undefined, active: onGallery && view === "shared" && !status },
  ];
  const statuses = PROJECT_STATUSES.map((s) => ({
    key: s,
    label: PROJECT_STATUS_LABEL[s],
    dot: STATUS_TONE[s].dot,
    href: `/projects?status=${s}`,
    count: loaded ? stats.byStatus[s] || 0 : undefined,
    active: onGallery && status === s && !view,
  }));
  return { portfolio, statuses };
}

function ProjectsSidebarNav() {
  const { portfolio, statuses } = useNavModel();
  return (
    <>
      <SidebarSection title="Portfolio">
        {portfolio.map((item) => (
          <SidebarItem key={item.key} group="pj-nav" href={item.href} label={item.label} icon={item.icon} count={item.count} active={item.active} />
        ))}
      </SidebarSection>
      <SidebarSection title="Status">
        {statuses.map((item) => (
          <SidebarItem key={item.key} group="pj-nav" href={item.href} label={item.label} dotClassName={item.dot} count={item.count} active={item.active} />
        ))}
      </SidebarSection>
    </>
  );
}

function ProjectsMenuNav() {
  const { portfolio, statuses } = useNavModel();
  const { closeMenu } = useShell();
  return (
    <>
      <MenuSection title="Portfolio">
        {portfolio.map((item) => (
          <MenuItem
            key={item.key}
            href={item.href}
            onClick={closeMenu}
            icon={item.icon}
            label={item.label}
            count={item.count}
            active={item.active}
          />
        ))}
      </MenuSection>
      <MenuSection title="Status">
        {statuses.map((item) => (
          <MenuItem key={item.key} href={item.href} onClick={closeMenu} dotClassName={item.dot} label={item.label} count={item.count} active={item.active} />
        ))}
      </MenuSection>
    </>
  );
}

function SidebarFallback() {
  return (
    <div className="px-6 flex flex-col gap-2" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="h-7 rounded-lg bg-slate-200/60 dark:bg-white/[0.05] animate-pulse" />
      ))}
    </div>
  );
}

function ShellFrame({ session, children }: { session: WorkspaceSession; children: React.ReactNode }) {
  const pathname = usePathname();
  const editing = pathname === "/projects/new" || pathname.endsWith("/edit");

  return (
    <AppShell
      module="projects"
      title="Projects"
      session={session}
      primaryAction={{ label: "New project", icon: Plus, href: "/projects/new" }}
      // The "New project" FAB only belongs on the gallery; on a project page it covers the content.
      hideFab={pathname !== "/projects"}
      hideTabBar={editing}
      pageKey={pathname}
      sidebar={
        <React.Suspense fallback={<SidebarFallback />}>
          <ProjectsSidebarNav />
        </React.Suspense>
      }
      menu={
        <React.Suspense fallback={null}>
          <ProjectsMenuNav />
        </React.Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

export function ProjectsShell({ session, children }: { session: WorkspaceSession; children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <FeedbackProvider>
        <ProjectsProvider>
          <ShellFrame session={session}>{children}</ShellFrame>
        </ProjectsProvider>
      </FeedbackProvider>
    </MotionConfig>
  );
}
