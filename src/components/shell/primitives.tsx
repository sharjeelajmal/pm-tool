"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { EASE_OUT, SPRING, cn } from "@/components/crm/ui";

/* ------------------------------------------------------------------ */
/* Desktop sidebar building blocks (module-specific navigation)        */
/* ------------------------------------------------------------------ */

export function SidebarSection({
  title,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  /** Small control on the right of the title, e.g. a "+" IconButton. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("px-3", className)}>
      {(title || action) && (
        <div className="group/sec flex items-center justify-between h-7 px-3 mb-1">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">{title}</span>
          {action}
        </div>
      )}
      <div className="flex flex-col gap-0.5">{children}</div>
    </section>
  );
}

type ItemTarget = { href: string; onClick?: never } | { onClick: () => void; href?: never };

export type SidebarItemProps = ItemTarget & {
  label: React.ReactNode;
  icon?: LucideIcon;
  /** Tailwind classes for a small coloured dot instead of an icon (lists, categories). */
  dotClassName?: string;
  count?: number;
  active?: boolean;
  /** Extra controls shown on hover (edit / delete). Clicks inside don't select the item. */
  trailing?: React.ReactNode;
  /** Items sharing a group animate one active pill between them. */
  group?: string;
  title?: string;
};

export function SidebarItem({ label, icon: Icon, dotClassName, count, active, trailing, group = "module", title, ...target }: SidebarItemProps) {
  const body = (
    <>
      {active && (
        <motion.span
          layoutId={`sb-active-${group}`}
          transition={SPRING}
          className="absolute inset-0 rounded-xl bg-blue-50 dark:bg-blue-500/[0.14] ring-1 ring-inset ring-blue-200/70 dark:ring-blue-400/20"
        />
      )}
      <span className="relative flex items-center gap-2.5 min-w-0 flex-1">
        {Icon ? (
          <Icon className={cn("w-4 h-4 shrink-0 transition-transform duration-300", active ? "text-blue-600 dark:text-blue-400" : "group-hover:scale-110")} />
        ) : dotClassName ? (
          <span className={cn("w-2 h-2 rounded-full shrink-0 transition-transform", dotClassName, active && "scale-125")} />
        ) : null}
        <span className="truncate">{label}</span>
      </span>
      {trailing && (
        <span className="relative hidden group-hover:flex pointer-coarse:flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
          {trailing}
        </span>
      )}
      {count !== undefined && (
        <span
          className={cn(
            "relative min-w-[22px] h-5 px-1.5 rounded-md text-[10px] font-bold tabular-nums flex items-center justify-center transition-colors",
            trailing && "group-hover:hidden pointer-coarse:hidden",
            active
              ? "bg-white dark:bg-[#0B1120] text-blue-600 dark:text-blue-300 shadow-sm"
              : "bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400"
          )}
        >
          {count > 999 ? "999+" : count}
        </span>
      )}
    </>
  );
  const className = cn(
    "group relative w-full flex items-center gap-2 h-9 px-3 rounded-xl text-[13px] font-semibold text-left transition-colors cursor-pointer select-none",
    active ? "text-blue-700 dark:text-blue-200" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05]"
  );
  if (target.href !== undefined) {
    return (
      <Link href={target.href} className={className} title={title} aria-current={active ? "page" : undefined}>
        {body}
      </Link>
    );
  }
  return (
    <div
      role="button"
      tabIndex={0}
      title={title}
      aria-pressed={active}
      onClick={target.onClick}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          target.onClick?.();
        }
      }}
      className={className}
    >
      {body}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chip tabs: horizontally scrolling filters (mobile sub-nav, toolbars) */
/* ------------------------------------------------------------------ */

export interface ChipTabItem<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
  dotClassName?: string;
}

export function ChipTabs<T extends string>({
  items,
  value,
  onChange,
  className,
  size = "md",
}: {
  items: ChipTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  const id = React.useId();
  const scroller = React.useRef<HTMLDivElement>(null);

  // Keep the selected chip in view when it changes (e.g. picked from a menu). Scrolls only this
  // row horizontally — scrollIntoView would also scroll the page vertically.
  React.useEffect(() => {
    const row = scroller.current;
    const el = row?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(value)}"]`);
    if (!row || !el) return;
    const left = el.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    const right = left + el.offsetWidth;
    if (left < row.scrollLeft + 16) row.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
    else if (right > row.scrollLeft + row.clientWidth - 16) row.scrollTo({ left: right - row.clientWidth + 16, behavior: "smooth" });
  }, [value]);

  return (
    <div ref={scroller} role="tablist" className={cn("flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-px-4", className)}>
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            data-chip={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "relative shrink-0 inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-colors cursor-pointer",
              size === "sm" ? "h-7 px-3 text-[11.5px]" : "h-8 px-3.5 text-xs",
              active
                ? "text-white"
                : "text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/[0.08] hover:bg-white dark:hover:bg-white/[0.08]"
            )}
          >
            {active && (
              <motion.span
                layoutId={`chip-${id}`}
                transition={SPRING}
                className="absolute inset-0 rounded-full bg-blue-600 shadow-[0_4px_12px_-4px_rgba(37,99,235,0.6)]"
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {Icon ? <Icon className="w-3.5 h-3.5" /> : item.dotClassName ? <span className={cn("w-1.5 h-1.5 rounded-full", item.dotClassName)} /> : null}
              {item.label}
              {item.count !== undefined && (
                <span className={cn("text-[10px] tabular-nums font-bold", active ? "text-white/80" : "text-slate-400")}>{item.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile menu sheet rows (iOS-settings style grouped lists)           */
/* ------------------------------------------------------------------ */

export function MenuSection({ title, children, className }: { title?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-1.5", className)}>
      {title && <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">{title}</h3>}
      <div className="rounded-2xl bg-white dark:bg-white/[0.04] ring-1 ring-slate-200/70 dark:ring-white/[0.07] overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
        {children}
      </div>
    </section>
  );
}

export type MenuItemProps = (
  | { href: string; onClick?: () => void }
  | { onClick: () => void; href?: never }
) & {
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  dotClassName?: string;
  count?: number;
  active?: boolean;
  danger?: boolean;
  trailing?: React.ReactNode;
};

export function MenuItem({ label, description, icon: Icon, dotClassName, count, active, danger, trailing, href, onClick }: MenuItemProps) {
  const content = (
    <>
      {Icon ? (
        <span
          className={cn(
            "w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0",
            danger
              ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
              : active
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
          )}
        >
          <Icon className="w-4 h-4" />
        </span>
      ) : dotClassName ? (
        <span className="w-8 h-8 flex items-center justify-center shrink-0">
          <span className={cn("w-2.5 h-2.5 rounded-full", dotClassName)} />
        </span>
      ) : null}
      <span className="flex-1 min-w-0">
        <span className={cn("block text-[14px] font-semibold truncate", danger ? "text-rose-600 dark:text-rose-400" : active ? "text-blue-600 dark:text-blue-400" : "text-slate-800 dark:text-slate-100")}>
          {label}
        </span>
        {description && <span className="block text-[11.5px] text-slate-500 dark:text-slate-400 truncate">{description}</span>}
      </span>
      {count !== undefined && <span className="text-xs font-bold tabular-nums text-slate-400">{count}</span>}
      {trailing}
      {!trailing && !danger && <ChevronRight className={cn("w-4 h-4 shrink-0", active ? "text-blue-500" : "text-slate-300 dark:text-slate-600")} />}
    </>
  );
  const className = cn(
    "w-full flex items-center gap-3 px-3 min-h-[52px] py-2 text-left transition-colors active:bg-slate-100 dark:active:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer",
    active && "bg-blue-50/60 dark:bg-blue-500/[0.08]"
  );
  if (href) {
    return (
      <Link href={href} onClick={onClick} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page header used at the top of every module page                    */
/* ------------------------------------------------------------------ */

export function ShellPageHeader({
  title,
  subtitle,
  icon: Icon,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  /** Buttons on the right (wrap below the title on small screens). */
  actions?: React.ReactNode;
  /** Optional row under the title: filters, stats, tabs. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-4 flex flex-col gap-4", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="flex items-center gap-3.5 flex-1 min-w-0"
        >
          {Icon && (
            <motion.span
              initial={{ scale: 0.6, rotate: -15, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.05 }}
              className="hidden sm:flex w-12 h-12 shrink-0 rounded-2xl bg-blue-600 items-center justify-center shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)]"
            >
              <Icon className="w-6 h-6 text-white" />
            </motion.span>
          )}
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate leading-tight">{title}</h1>
            {subtitle && <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</div>}
          </div>
        </motion.div>
        {actions && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.08 }}
            className="flex flex-wrap items-center gap-2"
          >
            {actions}
          </motion.div>
        )}
      </div>
      {children && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.14 }}
          className="flex flex-col gap-3"
        >
          {children}
        </motion.div>
      )}
    </header>
  );
}
