"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { useTheme } from "next-themes";
import {
  Download,
  FolderKanban,
  LayoutGrid,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Share,
  SquarePlus,
  Sun,
  Target,
  X,
  type LucideIcon,
} from "lucide-react";
import { Avatar, SPRING, cn, useMounted } from "@/components/crm/ui";
import { MenuItem, MenuSection } from "@/components/shell/primitives";
import { logoutAndRedirect, useWorkspaceSession, type WorkspaceSession } from "@/components/shell/useWorkspaceSession";
import { usePwaInstall } from "@/components/shell/usePwaInstall";

/* ------------------------------------------------------------------ */
/* Types & app registry                                                */
/* ------------------------------------------------------------------ */

export type ModuleKey = "notes" | "crm" | "projects";

export interface ShellAction {
  label: string;
  icon?: LucideIcon;
  onClick?: () => void;
  href?: string;
}

export interface MobileTab {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: number;
}

interface AppDef {
  key: ModuleKey;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

const APPS: AppDef[] = [
  { key: "notes", label: "Notes", href: "/", icon: NotebookPen, description: "Docs, tasks & team chat" },
  { key: "crm", label: "Leads", href: "/crm", icon: Target, description: "Contacts, pipeline & calendar" },
  { key: "projects", label: "Projects", href: "/projects", icon: FolderKanban, description: "Portfolio & client showcase" },
];

function availableApps(session: WorkspaceSession | null, current: ModuleKey) {
  return APPS.filter((app) => app.key === current || app.key === "notes" || !!session?.modules[app.key]);
}

/* ------------------------------------------------------------------ */
/* Context: lets module pages open the menu sheet or read the session  */
/* ------------------------------------------------------------------ */

interface ShellContextValue {
  session: WorkspaceSession | null;
  openMenu: () => void;
  closeMenu: () => void;
  /** The scroll container of the page content (null when the page scrolls itself). */
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const ShellContext = React.createContext<ShellContextValue | null>(null);

export function useShell() {
  const ctx = React.useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside AppShell");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static PNG, next/image adds nothing here
    <img
      src="/icons/logo-96.png"
      alt="PM Tool"
      width={size}
      height={size}
      className={cn("shrink-0 rounded-[28%] shadow-[0_8px_20px_-8px_rgba(37,99,235,0.55)]", className)}
      style={{ width: size, height: size }}
      draggable={false}
    />
  );
}

function WorkspaceBadge({ session }: { session: WorkspaceSession | null }) {
  if (!session) return <span className="inline-block h-3 w-20 rounded bg-slate-200/80 dark:bg-white/10 animate-pulse" />;
  const business = session.portal === "business";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider",
        business ? "text-indigo-600 dark:text-indigo-300" : "text-emerald-600 dark:text-emerald-400"
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", business ? "bg-indigo-500" : "bg-emerald-500")} />
      {business ? "Business" : "Personal"}
    </span>
  );
}

function displayName(session: WorkspaceSession | null) {
  if (!session) return "";
  return session.portal === "personal" ? "My Notebook" : session.username;
}

function roleLabel(session: WorkspaceSession | null) {
  if (!session) return "";
  if (session.portal === "personal") return "Personal workspace";
  return session.isAdmin ? "Admin · Business workspace" : "Member · Business workspace";
}

function BackgroundDecor() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 lg:left-[var(--shell-sidebar-w)] overflow-hidden z-0 transition-[left] duration-300">
      <div className="absolute inset-0 app-dot-grid [mask-image:radial-gradient(ellipse_at_top,black_15%,transparent_65%)]" />
      <div className="absolute -top-56 right-[4%] w-[38rem] h-[38rem] rounded-full bg-blue-400/[0.10] dark:bg-blue-500/[0.07] blur-3xl" />
      <div className="absolute top-1/2 -left-56 w-[30rem] h-[30rem] rounded-full bg-sky-300/[0.08] dark:bg-sky-500/[0.04] blur-3xl" />
    </div>
  );
}

function ThemeIconButton() {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle theme"
      className="relative w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ y: 14, rotate: -60, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -14, rotate: 60, opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          {dark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function ThemeSegmented() {
  const mounted = useMounted();
  const { theme, setTheme } = useTheme();
  const current = mounted ? theme || "system" : "system";
  const options: { value: string; label: string; icon: LucideIcon }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "Auto", icon: Monitor },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
      {options.map((opt) => {
        const active = current === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            className={cn(
              "relative h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors",
              active ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"
            )}
          >
            {active && <motion.span layoutId="theme-seg" transition={SPRING} className="absolute inset-0 rounded-lg bg-white dark:bg-[#1E293B] shadow-sm" />}
            <opt.icon className="relative w-3.5 h-3.5" />
            <span className="relative">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Desktop sidebar (≥ lg)                                              */
/* ------------------------------------------------------------------ */

function DesktopSidebar({
  module,
  session,
  collapsed,
  onToggleCollapsed,
  primaryAction,
  sidebar,
  sidebarFooter,
  onLogout,
  loggingOut,
}: {
  module: ModuleKey;
  session: WorkspaceSession | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  primaryAction?: ShellAction;
  sidebar?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const apps = availableApps(session, module);
  const pwa = usePwaInstall();
  const PrimaryIcon = primaryAction?.icon || Plus;

  const primaryClass = cn(
    "group relative flex items-center justify-center gap-2 h-10 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F172A]",
    collapsed ? "w-10 mx-auto" : "w-full"
  );

  return (
    <aside
      className="relative z-20 hidden lg:flex shrink-0 flex-col h-full border-r border-slate-200/70 dark:border-white/[0.07] bg-white/75 dark:bg-[#0F172A]/75 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ width: "var(--shell-sidebar-w)" }}
    >
      {/* Brand */}
      <div className={cn("flex items-center gap-3 h-[72px] shrink-0", collapsed ? "justify-center px-0" : "px-5")}>
        <motion.div whileHover={{ rotate: -6, scale: 1.05 }} transition={SPRING}>
          <BrandMark size={collapsed ? 34 : 38} />
        </motion.div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-[17px] tracking-tight leading-none text-slate-900 dark:text-white">PM Tool</div>
            <div className="mt-1.5">
              <WorkspaceBadge session={session} />
            </div>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="Collapse sidebar"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="Expand sidebar"
          className="mx-auto mb-2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      {/* Primary action */}
      {primaryAction && (
        <div className={cn("pb-4", collapsed ? "px-0" : "px-4")}>
          {primaryAction.href ? (
            <Link href={primaryAction.href} className={primaryClass} title={primaryAction.label}>
              <PrimaryIcon className="w-4 h-4 stroke-[2.5] transition-transform group-hover:rotate-90" />
              {!collapsed && primaryAction.label}
            </Link>
          ) : (
            <button type="button" onClick={primaryAction.onClick} className={primaryClass} title={primaryAction.label}>
              <PrimaryIcon className="relative w-4 h-4 stroke-[2.5] transition-transform group-hover:rotate-90" />
              {!collapsed && <span className="relative">{primaryAction.label}</span>}
            </button>
          )}
        </div>
      )}

      {/* Apps */}
      <nav className={cn("flex flex-col gap-1", collapsed ? "px-2.5" : "px-3")}>
        {!collapsed && apps.length > 1 && (
          <span className="px-3 h-6 flex items-center text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Apps</span>
        )}
        {apps.map((app) => {
          const active = app.key === module;
          return (
            <Link
              key={app.key}
              href={app.href}
              title={app.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 h-10 rounded-xl text-sm font-bold transition-colors",
                collapsed ? "justify-center px-0" : "px-3",
                active ? "text-blue-700 dark:text-blue-200" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="shell-app-active"
                  transition={SPRING}
                  className="absolute inset-0 rounded-xl bg-blue-50 dark:bg-blue-500/[0.14] ring-1 ring-inset ring-blue-200/70 dark:ring-blue-400/20"
                />
              )}
              <span
                className={cn(
                  "relative w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-200",
                  active
                    ? "bg-blue-600 text-white shadow-[0_4px_10px_-4px_rgba(37,99,235,0.7)]"
                    : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 group-hover:bg-white group-hover:text-slate-800 group-hover:shadow-sm dark:group-hover:bg-white/[0.1] dark:group-hover:text-white"
                )}
              >
                <app.icon className="w-4 h-4" />
              </span>
              {!collapsed && <span className="relative flex-1 truncate">{app.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Module navigation */}
      {!collapsed && sidebar ? (
        <>
          <div className="mx-5 my-4 border-t border-slate-200/70 dark:border-white/[0.07]" />
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-4 flex flex-col gap-5 no-scrollbar">{sidebar}</div>
        </>
      ) : (
        <div className="flex-1" />
      )}

      {/* Footer */}
      <div className={cn("shrink-0 border-t border-slate-200/70 dark:border-white/[0.07] flex flex-col gap-1.5", collapsed ? "p-2" : "p-3")}>
        {!collapsed && sidebarFooter}
        {pwa.canInstall && pwa.hasPrompt && (
          <button
            type="button"
            onClick={() => void pwa.install()}
            title="Install PM Tool as an app"
            className={cn(
              "flex items-center gap-2.5 h-9 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors cursor-pointer",
              collapsed ? "justify-center" : "px-3"
            )}
          >
            <Download className="w-4 h-4" />
            {!collapsed && "Install app"}
          </button>
        )}
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-2xl",
            collapsed ? "flex-col py-1" : "p-2 bg-slate-50 dark:bg-white/[0.03] ring-1 ring-slate-200/60 dark:ring-white/[0.06]"
          )}
        >
          {session ? <Avatar name={displayName(session)} size="md" /> : <span className="w-9 h-9 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />}
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold truncate text-slate-900 dark:text-white">{displayName(session) || " "}</div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{roleLabel(session)}</div>
            </div>
          )}
          <ThemeIconButton />
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            title="Log out"
            aria-label="Log out"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile (< lg): top bar, tab bar, FAB, menu sheet                    */
/* ------------------------------------------------------------------ */

function MobileTopBar({
  title,
  session,
  actions,
  subnav,
  onOpenMenu,
  scrolled,
}: {
  title: string;
  session: WorkspaceSession | null;
  actions?: React.ReactNode;
  subnav?: React.ReactNode;
  onOpenMenu: () => void;
  scrolled: boolean;
}) {
  return (
    <div
      className={cn(
        "lg:hidden relative z-30 shrink-0 pt-safe glass border-b transition-[border-color,box-shadow] duration-300",
        scrolled ? "border-slate-200/80 dark:border-white/[0.08] shadow-[0_8px_24px_-18px_rgba(15,23,42,0.5)]" : "border-transparent"
      )}
    >
      <div className="flex items-center gap-3 h-[var(--app-topbar-h)] px-4">
        <BrandMark size={30} />
        <div className="flex-1 min-w-0">
          <div className="text-[17px] font-extrabold tracking-tight leading-none truncate text-slate-900 dark:text-white">{title}</div>
          <div className="mt-1 leading-none">
            <WorkspaceBadge session={session} />
          </div>
        </div>
        {actions && <div className="flex items-center gap-1">{actions}</div>}
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" className="rounded-full active:scale-95 transition-transform cursor-pointer">
          {session ? <Avatar name={displayName(session)} size="md" /> : <span className="block w-9 h-9 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />}
        </button>
      </div>
      {subnav && <div className="pb-2.5 px-4">{subnav}</div>}
    </div>
  );
}

function MobileTabBar({ tabs, menuOpen, onOpenMenu }: { tabs: MobileTab[]; menuOpen: boolean; onOpenMenu: () => void }) {
  // While the menu sheet is open, only the Menu tab is highlighted.
  const items: MobileTab[] = [
    ...tabs.map((t) => (menuOpen ? { ...t, active: false } : t)),
    { key: "__menu", label: "Menu", icon: LayoutGrid, onClick: onOpenMenu, active: menuOpen },
  ];
  return (
    <nav
      aria-label="Primary"
      className="lg:hidden fixed z-40 inset-x-3 bottom-[calc(10px+var(--safe-bottom))] h-[var(--app-tabbar-h)] rounded-[22px] glass ring-1 ring-slate-200/80 dark:ring-white/10 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)] px-1.5 grid items-center"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((tab) => {
        const active = !!tab.active;
        const inner = (
          <>
            {active && (
              <motion.span
                layoutId="shell-tab-active"
                transition={SPRING}
                className="absolute inset-x-1 inset-y-1.5 rounded-2xl bg-blue-50 dark:bg-blue-500/[0.14] ring-1 ring-inset ring-blue-200/70 dark:ring-blue-400/20"
              />
            )}
            <span className="relative">
              <motion.span animate={active ? { y: -1, scale: 1.08 } : { y: 0, scale: 1 }} transition={SPRING} className="block">
                <tab.icon className={cn("w-[22px] h-[22px]", active ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400")} strokeWidth={active ? 2.4 : 2} />
              </motion.span>
              {!!tab.badge && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#0F172A]">
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              )}
            </span>
            <span className={cn("relative text-[10.5px] font-bold leading-none", active ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400")}>
              {tab.label}
            </span>
          </>
        );
        const cls = "relative h-full flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-transform cursor-pointer select-none";
        return tab.href ? (
          <Link key={tab.key} href={tab.href} className={cls} aria-current={active ? "page" : undefined}>
            {inner}
          </Link>
        ) : (
          <button key={tab.key} type="button" onClick={tab.onClick} className={cls} aria-pressed={active}>
            {inner}
          </button>
        );
      })}
    </nav>
  );
}

function Fab({ action, compact }: { action: ShellAction; compact: boolean }) {
  const Icon = action.icon || Plus;
  const content = (
    <>
      <Icon className="w-[22px] h-[22px] stroke-[2.5] shrink-0" />
      <AnimatePresence initial={false}>
        {!compact && (
          <motion.span
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden whitespace-nowrap text-sm font-bold"
          >
            {action.label}
          </motion.span>
        )}
      </AnimatePresence>
    </>
  );
  const cls =
    "lg:hidden fixed z-40 right-4 bottom-[calc(var(--app-tabbar-h)+24px+var(--safe-bottom))] h-14 min-w-14 px-4 rounded-2xl flex items-center justify-center gap-2 text-white bg-blue-600 shadow-[0_2px_4px_rgba(15,23,42,0.12),0_14px_28px_-12px_rgba(37,99,235,0.85)] active:scale-95 active:bg-blue-700 transition-transform cursor-pointer";
  return (
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 }}>
      {action.href ? (
        <Link href={action.href} className={cls} aria-label={action.label}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={action.onClick} className={cls} aria-label={action.label}>
          {content}
        </button>
      )}
    </motion.div>
  );
}

function InstallHelp({ platform, onClose }: { platform: "ios" | "android" | "desktop"; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div className="mt-2 rounded-2xl p-3.5 bg-blue-50 dark:bg-blue-500/10 ring-1 ring-blue-200/70 dark:ring-blue-400/20 text-[13px] text-slate-700 dark:text-slate-200">
        <div className="flex items-start justify-between gap-2">
          <p className="font-bold text-slate-900 dark:text-white">Add PM Tool to your home screen</p>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate-400 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        {platform === "ios" ? (
          <ol className="mt-2 space-y-1.5">
            <li className="flex items-center gap-2">
              1. Tap <Share className="w-4 h-4 text-blue-600" /> <b>Share</b> in Safari
            </li>
            <li className="flex items-center gap-2">
              2. Choose <SquarePlus className="w-4 h-4 text-blue-600" /> <b>Add to Home Screen</b>
            </li>
          </ol>
        ) : (
          <ol className="mt-2 space-y-1.5">
            <li>1. Open the browser menu (⋮)</li>
            <li>
              2. Tap <b>Install app</b> or <b>Add to Home screen</b>
            </li>
          </ol>
        )}
      </div>
    </motion.div>
  );
}

function MenuSheet({
  open,
  onClose,
  module,
  session,
  menu,
  onLogout,
  loggingOut,
}: {
  open: boolean;
  onClose: () => void;
  module: ModuleKey;
  session: WorkspaceSession | null;
  menu?: React.ReactNode;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const mounted = useMounted();
  const pathname = usePathname();
  const dragControls = useDragControls();
  const pwa = usePwaInstall();
  const [installHelp, setInstallHelp] = React.useState(false);
  const apps = availableApps(session, module);

  // Close when the route changes (a menu link was followed).
  const lastPath = React.useRef(pathname);
  React.useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const handleInstall = async () => {
    const result = await pwa.install();
    if (result === "manual") setInstallHelp(true);
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {open && (
        <div className="lg:hidden fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.div
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="absolute inset-x-0 bottom-0 max-h-[92dvh] flex flex-col rounded-t-[28px] bg-[var(--app-bg)] shadow-[0_-24px_60px_-20px_rgba(15,23,42,0.5)] ring-1 ring-slate-200/70 dark:ring-white/10"
          >
            {/* Grab handle + header (drag here to dismiss) */}
            <div className="shrink-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={(e) => dragControls.start(e)}>
              <div className="pt-2.5 pb-1 flex justify-center">
                <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
              </div>
              <div className="flex items-center gap-3 px-5 pt-2 pb-4">
                {session ? <Avatar name={displayName(session)} size="lg" className="w-12 h-12 text-base" /> : <span className="w-12 h-12 rounded-full bg-slate-200 dark:bg-white/10" />}
                <div className="flex-1 min-w-0">
                  <div className="text-base font-extrabold truncate text-slate-900 dark:text-white">{displayName(session)}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{roleLabel(session)}</div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-white/[0.06] ring-1 ring-slate-200/70 dark:ring-white/10 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(20px+var(--safe-bottom))] flex flex-col gap-5">
              {/* Apps */}
              {apps.length > 1 && (
                <section className="flex flex-col gap-1.5">
                  <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Apps</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {apps.map((app, i) => {
                      const active = app.key === module;
                      return (
                        <motion.div key={app.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                          <Link
                            href={app.href}
                            onClick={onClose}
                            className={cn(
                              "flex flex-col items-center gap-2 py-3.5 rounded-2xl bg-white dark:bg-white/[0.04] ring-1 transition-all active:scale-95",
                              active ? "ring-2 ring-blue-500/50" : "ring-slate-200/70 dark:ring-white/[0.07]"
                            )}
                          >
                            <span
                              className={cn(
                                "w-11 h-11 rounded-[14px] flex items-center justify-center",
                                active ? "bg-blue-600 text-white shadow-[0_6px_14px_-6px_rgba(37,99,235,0.8)]" : "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                              )}
                            >
                              <app.icon className="w-5 h-5" />
                            </span>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{app.label}</span>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Module-specific section(s) */}
              {menu}

              {/* Preferences */}
              <section className="flex flex-col gap-1.5">
                <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Appearance</h3>
                <ThemeSegmented />
              </section>

              <div>
                <MenuSection>
                  {pwa.canInstall && (
                    <MenuItem
                      icon={Download}
                      label="Install app"
                      description="Add PM Tool to your home screen"
                      onClick={handleInstall}
                    />
                  )}
                  <MenuItem
                    icon={loggingOut ? Loader2 : LogOut}
                    label={loggingOut ? "Logging out…" : "Log out"}
                    danger
                    onClick={onLogout}
                  />
                </MenuSection>
                <AnimatePresence>{installHelp && <InstallHelp platform={pwa.platform} onClose={() => setInstallHelp(false)} />}</AnimatePresence>
              </div>

              <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 pb-1">PM Tool</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* AppShell                                                            */
/* ------------------------------------------------------------------ */

export interface AppShellProps {
  /** Which app this page belongs to (highlights it in the app switcher). */
  module: ModuleKey;
  /** Module title for the mobile top bar, e.g. "Notes". */
  title: string;
  /** Session from a server component, if available (avoids a loading flash). */
  session?: WorkspaceSession | null;
  /** Main create action: sidebar button on desktop, floating button on mobile. */
  primaryAction?: ShellAction;
  /** Desktop sidebar: module navigation (use SidebarSection / SidebarItem). */
  sidebar?: React.ReactNode;
  /** Desktop sidebar: module tools above the user card (e.g. "Manage users"). */
  sidebarFooter?: React.ReactNode;
  /** Mobile menu sheet: module section(s) (use MenuSection / MenuItem). */
  menu?: React.ReactNode;
  /** Mobile bottom tabs. Defaults to the workspace apps (Notes / Leads / Projects). A "Menu" tab is always appended. */
  mobileTabs?: MobileTab[];
  /** Mobile top bar: extra icon buttons left of the avatar. */
  topBarActions?: React.ReactNode;
  /** Mobile only: a row under the top bar (e.g. ChipTabs filters / module sections). */
  subnav?: React.ReactNode;
  /** Hide the floating action button on mobile (e.g. while a full-screen editor is open). */
  hideFab?: boolean;
  /** Hide the mobile tab bar (e.g. full-screen flows). */
  hideTabBar?: boolean;
  /** "shell" (default): the shell scrolls the content. "content": the page manages its own scrolling/height. */
  scroll?: "shell" | "content";
  /** Animates content when this changes (e.g. pathname). */
  pageKey?: string;
  onLogout?: () => void | Promise<void>;
  children: React.ReactNode;
}

const COLLAPSE_KEY = "pmtool.sidebar.collapsed";

export function AppShell({
  module,
  title,
  session: initialSession,
  primaryAction,
  sidebar,
  sidebarFooter,
  menu,
  mobileTabs,
  topBarActions,
  subnav,
  hideFab,
  hideTabBar,
  scroll = "shell",
  pageKey,
  onLogout,
  children,
}: AppShellProps) {
  const session = useWorkspaceSession(initialSession);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [fabCompact, setFabCompact] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    // localStorage only exists in the browser, so the saved preference is applied after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.localStorage.getItem(COLLAPSE_KEY) === "1") setCollapsed(true);
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsed((c) => {
      window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  }, []);

  const openMenu = React.useCallback(() => setMenuOpen(true), []);
  const closeMenu = React.useCallback(() => setMenuOpen(false), []);

  const handleLogout = React.useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    if (onLogout) await onLogout();
    else await logoutAndRedirect();
  }, [loggingOut, onLogout]);

  // Top-bar shadow + extended FAB that shrinks while scrolling down.
  const lastY = React.useRef(0);
  const onScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop;
    setScrolled(y > 4);
    if (Math.abs(y - lastY.current) > 6) {
      setFabCompact(y > lastY.current && y > 80);
      lastY.current = y;
    }
  }, []);

  const tabs: MobileTab[] =
    mobileTabs ??
    availableApps(session, module).map((app) => ({
      key: app.key,
      label: app.label,
      icon: app.icon,
      href: app.href,
      active: app.key === module,
    }));

  const ctx = React.useMemo<ShellContextValue>(() => ({ session, openMenu, closeMenu, scrollRef }), [session, openMenu, closeMenu]);

  const content = pageKey ? (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transitionEnd: { transform: "none" } }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={scroll === "content" ? "flex-1 min-h-0 flex flex-col" : "min-h-full"}
    >
      {children}
    </motion.div>
  ) : (
    children
  );

  return (
    <ShellContext.Provider value={ctx}>
      <div
        className="relative h-dvh flex overflow-hidden bg-[var(--app-bg)] text-slate-900 dark:text-slate-100 font-sans"
        style={{ ["--shell-sidebar-w" as string]: collapsed ? "84px" : "272px" }}
      >
        <BackgroundDecor />

        <DesktopSidebar
          module={module}
          session={session}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          primaryAction={primaryAction}
          sidebar={sidebar}
          sidebarFooter={sidebarFooter}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />

        <div className="relative z-10 flex-1 min-w-0 flex flex-col h-full">
          <MobileTopBar title={title} session={session} actions={topBarActions} subnav={subnav} onOpenMenu={openMenu} scrolled={scrolled} />

          {scroll === "shell" ? (
            <main
              ref={scrollRef}
              onScroll={onScroll}
              className={cn(
                "flex-1 min-h-0 overflow-y-auto overflow-x-hidden lg:pb-8",
                hideTabBar ? "pb-[calc(16px+var(--safe-bottom))]" : "pb-tabbar"
              )}
            >
              {content}
            </main>
          ) : (
            <main className="flex-1 min-h-0 flex flex-col overflow-hidden">{content}</main>
          )}
        </div>

        {!hideTabBar && <MobileTabBar tabs={tabs} menuOpen={menuOpen} onOpenMenu={openMenu} />}
        {primaryAction && !hideFab && !menuOpen && <Fab action={primaryAction} compact={fabCompact} />}

        <MenuSheet
          open={menuOpen}
          onClose={closeMenu}
          module={module}
          session={session}
          menu={menu}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      </div>
    </ShellContext.Provider>
  );
}
