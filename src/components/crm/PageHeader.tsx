"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, type LucideIcon } from "lucide-react";
import { useCrm } from "@/components/crm/CrmProvider";
import { Avatar, Button, EASE_OUT, cn } from "@/components/crm/ui";

// Page header shared by every Leads page (same rhythm and brand icon tile as the shell's
// ShellPageHeader). Admins also get a "Share access" shortcut on desktop; on mobile it lives in the
// Menu sheet.
export function PageHeader({
  title,
  subtitle,
  actions,
  children,
  icon: Icon,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const { me, members, setAccessOpen } = useCrm();
  const team = members.filter((m) => !m.isAdmin);

  return (
    <header className={cn("px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-4 flex flex-col gap-4", className)}>
      <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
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
          <div className="min-w-0 flex-1">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate leading-tight">{title}</h1>
            {subtitle && <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</div>}
          </div>
        </motion.div>
        {(actions || me.isAdmin) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.08 }}
            className={cn("flex flex-wrap items-center gap-2", !actions && "hidden lg:flex")}
          >
            {actions}
            {me.isAdmin && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAccessOpen(true)}
                title="Choose who can access the Leads module"
                className="hidden lg:inline-flex gap-2"
              >
                {team.length > 0 ? (
                  <span className="flex -space-x-1.5">
                    {team.slice(0, 3).map((m) => (
                      <Avatar key={m.username} name={m.username} size="xs" />
                    ))}
                  </span>
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                Share access
                {team.length > 3 && <span className="text-[10px] text-slate-400">+{team.length - 3}</span>}
              </Button>
            )}
          </motion.div>
        )}
      </div>
      {children && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.14 }}
          className="flex flex-col gap-3 min-w-0"
        >
          {children}
        </motion.div>
      )}
    </header>
  );
}
