"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { cn, useMounted } from "@/components/crm/ui";
import type { NoteAction } from "./types";

/** iOS-style action sheet (touch long-press menu). */
export function ActionSheet({
  open,
  onClose,
  title,
  subtitle,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions: NoteAction[];
}) {
  const mounted = useMounted();
  const dragControls = useDragControls();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] font-sans" role="dialog" aria-modal="true">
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
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className="absolute inset-x-0 bottom-0 px-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))] flex flex-col gap-2 sm:max-w-md sm:mx-auto"
          >
            <div className="rounded-[24px] bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-xl ring-1 ring-slate-200/70 dark:ring-white/10 shadow-[0_-20px_50px_-20px_rgba(15,23,42,0.45)] overflow-hidden">
              <div className="touch-none cursor-grab active:cursor-grabbing" onPointerDown={(e) => dragControls.start(e)}>
                <div className="pt-2.5 pb-1 flex justify-center">
                  <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
                </div>
                {(title || subtitle) && (
                  <div className="px-5 pt-1.5 pb-3 text-center border-b border-slate-100 dark:border-white/[0.06]">
                    {title && <div className="text-[14px] font-extrabold text-slate-900 dark:text-white truncate">{title}</div>}
                    {subtitle && <div className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</div>}
                  </div>
                )}
              </div>
              <div className="flex flex-col py-1">
                {actions.map((a, i) => (
                  <React.Fragment key={a.key}>
                    {a.dividerBefore && i > 0 && <div className="my-1 mx-4 h-px bg-slate-100 dark:bg-white/[0.06]" />}
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 + i * 0.03 }}
                      onClick={() => {
                        onClose();
                        a.onSelect();
                      }}
                      className={cn(
                        "w-full flex items-center gap-3.5 px-5 min-h-[52px] text-left text-[15px] font-semibold active:bg-slate-100 dark:active:bg-white/[0.06] transition-colors cursor-pointer",
                        a.danger ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-100"
                      )}
                    >
                      <span
                        className={cn(
                          "w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0",
                          a.danger ? "bg-rose-50 dark:bg-rose-500/10" : "bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300"
                        )}
                      >
                        <a.icon className="w-4 h-4" />
                      </span>
                      {a.label}
                    </motion.button>
                  </React.Fragment>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[52px] rounded-[20px] bg-white dark:bg-[#131c31] ring-1 ring-slate-200/70 dark:ring-white/10 text-[15px] font-bold text-blue-600 dark:text-blue-400 active:scale-[0.99] transition-transform cursor-pointer shadow-[0_12px_30px_-18px_rgba(15,23,42,0.5)]"
            >
              Cancel
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
