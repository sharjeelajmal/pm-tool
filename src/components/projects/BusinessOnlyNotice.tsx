"use client";

import * as React from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import { ArrowLeft, Building2, FolderKanban, Globe, Loader2, LogIn, MonitorPlay, Sparkles } from "lucide-react";
import { BrandMark, logoutAndRedirect } from "@/components/shell";
import { EASE_OUT } from "@/components/crm/ui";

const PERKS = [
  { icon: FolderKanban, title: "Document every build", text: "Links, demo logins, features, tech stack and timeline in one place." },
  { icon: MonitorPlay, title: "Present in one click", text: "A polished showcase page you can open in front of any client." },
  { icon: Globe, title: "Share safely", text: "Public links hide budgets, notes and private credentials." },
];

/** Shown on /projects for the personal workspace: the portfolio is a business-workspace module. */
export function BusinessOnlyNotice() {
  const [switching, setSwitching] = React.useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-hidden bg-[var(--app-bg)] text-slate-900 dark:text-slate-100 font-sans pt-safe pb-safe">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 app-dot-grid [mask-image:radial-gradient(ellipse_at_top,black_15%,transparent_65%)]" />
          <div className="absolute -top-48 right-[6%] w-[34rem] h-[34rem] rounded-full bg-blue-400/[0.10] dark:bg-blue-500/[0.07] blur-3xl" />
        </div>

        <div className="relative max-w-xl mx-auto px-5 py-10 sm:py-16 flex flex-col items-center text-center">
          <Link href="/" className="flex items-center gap-2.5 mb-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50">
            <BrandMark size={34} />
            <span className="font-extrabold tracking-tight">PM Tool</span>
          </Link>

          <motion.div
            initial={{ scale: 0.7, rotate: -12, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="relative w-24 h-24 mb-7"
          >
            <span className="absolute inset-0 rounded-[30%] bg-blue-600 rotate-6 shadow-[0_20px_40px_-16px_rgba(37,99,235,0.75)]" />
            <span className="absolute inset-0 rounded-[30%] flex items-center justify-center">
              <FolderKanban className="w-10 h-10 text-white" />
            </span>
            <span className="absolute -right-3 -top-3 w-9 h-9 rounded-full bg-white dark:bg-[#0F172A] ring-1 ring-slate-200 dark:ring-white/10 shadow-lg flex items-center justify-center">
              <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </span>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.08 }}>
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/20">
              <Sparkles className="w-3.5 h-3.5" /> Business workspace
            </span>
            <h1 className="mt-4 text-[28px] sm:text-4xl font-extrabold tracking-tight leading-tight">Projects live in the business workspace</h1>
            <p className="mt-3 text-[15px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Your personal notebook stays private and simple. Sign in to your business workspace to build your portfolio and present projects to clients.
            </p>
          </motion.div>

          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.18 } } }}
            className="mt-8 w-full grid gap-2.5 text-left"
          >
            {PERKS.map((perk) => (
              <motion.li
                key={perk.title}
                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } } }}
                className="flex items-start gap-3.5 rounded-2xl p-4 surface-card"
              >
                <span className="w-10 h-10 shrink-0 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center">
                  <perk.icon className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white">{perk.title}</span>
                  <span className="block text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">{perk.text}</span>
                </span>
              </motion.li>
            ))}
          </motion.ul>

          <div className="mt-8 w-full flex flex-col sm:flex-row gap-2.5 sm:justify-center">
            <button
              type="button"
              disabled={switching}
              onClick={() => {
                setSwitching(true);
                void logoutAndRedirect();
              }}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-2xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              {switching ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              Sign in to business
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-2xl text-sm font-bold bg-white dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.08] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <ArrowLeft className="w-4 h-4" /> Back to my notes
            </Link>
          </div>
          <p className="mt-4 text-[11.5px] text-slate-400">Signing in to business logs you out of this personal workspace.</p>
        </div>
      </div>
    </MotionConfig>
  );
}
