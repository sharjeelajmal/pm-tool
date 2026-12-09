"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { SPRING, cn, useMounted } from "@/components/crm/ui";

/**
 * Light/dark switch: a pill track (sky by day, night sky after dark) with a sliding knob.
 * 40px tall, so it's a comfortable touch target.
 */
export function ThemeToggle({ className }: { className?: string } = {}) {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();

  if (!mounted) {
    return <span aria-hidden className={cn("inline-block h-10 w-[68px] shrink-0 rounded-full bg-slate-200/80 animate-pulse dark:bg-white/10", className)} />;
  }

  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "group relative inline-flex h-10 w-[68px] shrink-0 items-center overflow-hidden rounded-full p-1 ring-1 ring-inset cursor-pointer",
        "transition-[background-color,box-shadow] duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60",
        isDark
          ? "bg-gradient-to-r from-[#1e1b4b] to-[#0f172a] ring-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]"
          : "bg-gradient-to-r from-sky-100 to-amber-50 ring-slate-200 shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)]",
        className
      )}
    >
      {/* Track decoration: stars at night, a soft sun glow by day */}
      <span aria-hidden className="pointer-events-none absolute inset-0">
        <AnimatePresence initial={false}>
          {isDark ? (
            <motion.span key="stars" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
              <span className="absolute left-[14px] top-[11px] h-[3px] w-[3px] rounded-full bg-white/80" />
              <span className="absolute left-[24px] top-[22px] h-[2px] w-[2px] rounded-full bg-white/60" />
              <span className="absolute left-[9px] top-[25px] h-[2px] w-[2px] rounded-full bg-white/50" />
            </motion.span>
          ) : (
            <motion.span
              key="glow"
              className="absolute right-[10px] top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-amber-200/70 blur-[6px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            />
          )}
        </AnimatePresence>
      </span>

      <motion.span
        animate={{ x: isDark ? 28 : 0 }}
        transition={SPRING}
        className={cn(
          "relative z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-[0_4px_10px_-2px_rgba(15,23,42,0.35)]",
          isDark ? "bg-gradient-to-br from-slate-700 to-slate-800 ring-1 ring-white/15" : "bg-white ring-1 ring-black/5"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? "moon" : "sun"}
            initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="flex items-center justify-center"
          >
            {isDark ? <Moon className="h-4 w-4 fill-indigo-200 text-indigo-200" /> : <Sun className="h-4 w-4 text-amber-500" strokeWidth={2.4} />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
