"use client";

import * as React from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/components/crm/ui";

/** Compact "property" trigger used by the note editor selects (category, status, assignees). */
export function PropertyPill({
  icon: Icon,
  label,
  value,
  open,
  leading,
  className,
  tone,
}: {
  icon?: LucideIcon;
  /** Small muted caption before the value (hidden on phones). */
  label?: string;
  value: React.ReactNode;
  open?: boolean;
  leading?: React.ReactNode;
  className?: string;
  /** Extra classes for a coloured pill (e.g. status soft colours). */
  tone?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 h-9 lg:h-8 pl-2.5 pr-2 rounded-xl text-[12.5px] font-semibold whitespace-nowrap max-w-full transition-[box-shadow,background-color] duration-200",
        tone || "bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 ring-1 ring-inset ring-slate-200/90 dark:ring-white/10 hover:ring-slate-300 dark:hover:ring-white/20 shadow-[0_1px_2px_rgba(15,23,42,0.05)]",
        open && "ring-2 ring-blue-500/50 dark:ring-blue-400/40",
        className
      )}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0 opacity-70" />}
      {leading}
      {label && <span className="hidden sm:inline font-medium opacity-60">{label}</span>}
      <span className="truncate min-w-0">{value}</span>
      <ChevronDown className={cn("w-3.5 h-3.5 shrink-0 opacity-50 transition-transform duration-300", open && "rotate-180 opacity-90")} />
    </span>
  );
}
