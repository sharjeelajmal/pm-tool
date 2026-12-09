"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useHideCrmFab } from "@/components/crm/CrmChrome";
import { AnimatedNumber, IconButton, SPRING } from "@/components/crm/ui";

/** Class for the action buttons inside a BulkBar (touch-sized on phones/tablets). */
export const bulkButtonClass = "h-9 rounded-xl shrink-0";

/**
 * Floating bulk-action bar. On mobile it takes the FAB's place just above the tab bar
 * (the FAB is hidden while it's up); on desktop it floats at the bottom of the content area.
 */
export function BulkBar({ count, onClear, label = "selected", children }: { count: number; onClear: () => void; label?: string; children: React.ReactNode }) {
  useHideCrmFab(count > 0);
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 28, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 28, opacity: 0, scale: 0.98 }}
          transition={SPRING}
          className="fixed z-30 inset-x-3 bottom-[calc(var(--app-tabbar-h)+24px+var(--safe-bottom))] lg:bottom-6 lg:left-[calc(var(--shell-sidebar-w,272px)+24px)] lg:right-6 flex justify-center pointer-events-none font-sans"
        >
          <div
            role="toolbar"
            aria-label="Bulk actions"
            className="pointer-events-auto w-full lg:w-auto max-w-3xl flex items-center gap-1.5 rounded-2xl glass ring-1 ring-blue-200/80 dark:ring-blue-400/20 shadow-[0_20px_44px_-18px_rgba(37,99,235,0.55)] dark:shadow-[0_20px_44px_-18px_rgba(0,0,0,0.9)] p-1.5"
          >
            <span className="shrink-0 inline-flex items-center gap-2 pl-1 pr-1.5 text-xs font-bold text-blue-800 dark:text-blue-200">
              <span className="min-w-8 h-8 px-1.5 rounded-xl bg-blue-600 text-white flex items-center justify-center text-[12px] shadow-sm">
                <AnimatedNumber value={count} duration={0.3} />
              </span>
              <span className="hidden sm:inline">{label}</span>
            </span>
            <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1.5 w-max pr-1">{children}</div>
            </div>
            <IconButton icon={X} label="Clear selection" onClick={onClear} className="shrink-0 w-9 h-9 rounded-xl" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
