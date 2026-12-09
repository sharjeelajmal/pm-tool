"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCheck, FolderKanban, NotebookPen, ShieldCheck, Sparkles, Target, type LucideIcon } from "lucide-react";
import { cn } from "@/components/crm/ui";

const VALUE_PROPS: { icon: LucideIcon; title: string; text: string; tone: string }[] = [
  { icon: NotebookPen, title: "Notes", text: "Rich docs, checklists, tables and voice notes.", tone: "from-sky-400 to-blue-500" },
  { icon: Target, title: "Leads CRM", text: "Contacts, pipeline stages and follow-ups.", tone: "from-violet-400 to-fuchsia-500" },
  { icon: FolderKanban, title: "Project portfolio", text: "A client-ready showcase of everything you ship.", tone: "from-emerald-400 to-teal-500" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** Drifting gradient blobs + dot grid shared by the desktop panel and the mobile hero. */
function BrandBackdrop({ compact }: { compact?: boolean }) {
  const reduce = useReducedMotion();
  const drift = (x: number, y: number, duration: number) =>
    reduce ? {} : { animate: { x: [0, x, 0], y: [0, y, 0] }, transition: { duration, repeat: Infinity, ease: "easeInOut" as const } };

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        {...drift(40, 30, 18)}
        className={cn("absolute rounded-full bg-sky-400/40 blur-3xl", compact ? "-left-20 -top-24 h-72 w-72" : "-left-32 -top-32 h-[30rem] w-[30rem]")}
      />
      <motion.div
        {...drift(-50, -30, 22)}
        className={cn("absolute rounded-full bg-fuchsia-400/30 blur-3xl", compact ? "-right-24 top-10 h-64 w-64" : "-bottom-40 -right-24 h-[34rem] w-[34rem]")}
      />
      <motion.div
        {...drift(30, -40, 26)}
        className={cn("absolute rounded-full bg-cyan-300/25 blur-3xl", compact ? "bottom-0 left-1/3 h-40 w-40" : "left-1/3 top-1/3 h-80 w-80")}
      />
      <div className="absolute inset-0 opacity-[0.16] [background-image:radial-gradient(rgba(255,255,255,0.95)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
    </div>
  );
}

function Logo({ size, className }: { size: number; className?: string }) {
  return (
    <Image
      src="/icons/icon-512.png"
      alt="PM Tool"
      width={size}
      height={size}
      loading="eager"
      draggable={false}
      className={cn("shrink-0 rounded-[26%] shadow-[0_18px_40px_-12px_rgba(15,23,42,0.55)] ring-1 ring-white/40", className)}
      style={{ width: size, height: size }}
    />
  );
}

/** Desktop (≥ lg): left brand panel with animated shapes and value props. */
export function AuthBrandPanel() {
  const reduce = useReducedMotion();
  const float = (y: number, duration: number, delay = 0) =>
    reduce ? {} : { animate: { y: [0, y, 0] }, transition: { duration, repeat: Infinity, ease: "easeInOut" as const, delay } };

  return (
    <aside className="relative hidden h-full flex-col overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white lg:flex dark:from-[#1e3a8a] dark:via-[#312e81] dark:to-[#4c1d95]">
      <BrandBackdrop />

      {/* Geometric shapes */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <motion.div
          className="absolute -right-40 top-1/2 h-[36rem] w-[36rem] -translate-y-1/2 rounded-full border border-dashed border-white/15"
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute -right-16 top-1/2 h-[24rem] w-[24rem] -translate-y-1/2 rounded-full border border-white/10" />
        <motion.div
          {...float(-18, 7)}
          className="absolute right-[12%] top-[12%] h-16 w-16 rotate-12 rounded-2xl bg-white/10 ring-1 ring-white/25 backdrop-blur-md"
        />
        <motion.div {...float(14, 9, 1)} className="absolute bottom-[14%] left-[46%] h-10 w-10 rounded-full bg-gradient-to-br from-amber-300/80 to-pink-400/70 shadow-lg" />
        <motion.div {...float(-10, 6, 2)} className="absolute right-[30%] top-[38%] h-3 w-3 rounded-full bg-white/70" />
      </div>

      {/* Floating product previews (wide screens) */}
      <div aria-hidden className="pointer-events-none absolute -right-6 bottom-[16%] hidden w-64 flex-col gap-4 2xl:flex">
        <motion.div {...float(-12, 8)} className="rounded-2xl bg-white/12 p-4 ring-1 ring-white/25 backdrop-blur-xl shadow-[0_24px_48px_-20px_rgba(15,23,42,0.6)]">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">
            <NotebookPen className="h-3.5 w-3.5" /> Launch checklist
          </div>
          {["Brief signed off", "Design review", "Ship v1"].map((t, i) => (
            <div key={t} className="mt-2.5 flex items-center gap-2 text-[13px] font-semibold">
              <span className={cn("flex h-4 w-4 items-center justify-center rounded-[5px]", i < 2 ? "bg-white text-indigo-600" : "ring-2 ring-white/50")}>
                {i < 2 && <CheckCheck className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={cn(i < 2 && "text-white/60 line-through decoration-white/40")}>{t}</span>
            </div>
          ))}
        </motion.div>
        <motion.div {...float(10, 9, 1.5)} className="ml-10 rounded-2xl bg-white/12 p-4 ring-1 ring-white/25 backdrop-blur-xl shadow-[0_24px_48px_-20px_rgba(15,23,42,0.6)]">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">
            <span className="flex items-center gap-2">
              <Target className="h-3.5 w-3.5" /> Pipeline
            </span>
            <span className="text-emerald-300">+18%</span>
          </div>
          <div className="mt-3 flex h-14 items-end gap-1.5">
            {[38, 56, 44, 70, 62, 88].map((h, i) => (
              <span key={i} className="flex-1 rounded-md bg-gradient-to-t from-white/30 to-white/80" style={{ height: `${h}%` }} />
            ))}
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 flex h-full flex-col p-10 xl:p-14">
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="flex items-center gap-3"
        >
          <Logo size={44} />
          <div>
            <div className="text-lg font-extrabold leading-none tracking-tight">PM Tool</div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">Workspace suite</div>
          </div>
        </motion.header>

        <div className="my-auto max-w-[30rem] py-10">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[12px] font-bold ring-1 ring-white/20 backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-200" /> One workspace for your whole team
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
            className="mt-5 text-[2.6rem] font-extrabold leading-[1.06] tracking-tight xl:text-5xl"
          >
            Plan, write and close —{" "}
            <span className="bg-gradient-to-r from-sky-200 via-white to-fuchsia-200 bg-clip-text text-transparent">all in one place.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: EASE }}
            className="mt-4 max-w-md text-[15px] leading-relaxed text-blue-50/85"
          >
            Notes, leads and your project portfolio in one fast, focused app — on your desk and in your pocket.
          </motion.p>

          <ul className="mt-8 flex flex-col gap-3">
            {VALUE_PROPS.map((v, i) => (
              <motion.li
                key={v.title}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 + i * 0.08, ease: EASE }}
                whileHover={reduce ? undefined : { x: 4 }}
                className="flex items-center gap-3.5 rounded-2xl bg-white/[0.09] p-3 pr-4 ring-1 ring-white/15 backdrop-blur-md"
              >
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-[0_10px_20px_-10px_rgba(15,23,42,0.7)]", v.tone)}>
                  <v.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold">{v.title}</span>
                  <span className="block text-[12.5px] text-white/70">{v.text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>

        <footer className="flex items-center gap-2 text-[12px] font-medium text-white/65">
          <ShieldCheck className="h-4 w-4" />
          Secure sign-in · Personal &amp; Business workspaces
        </footer>
      </div>
    </aside>
  );
}

/** Phones / tablets (< lg): app-style hero with the logo. */
export function AuthMobileHero() {
  const reduce = useReducedMotion();
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 pt-safe text-white lg:hidden dark:from-[#1e3a8a] dark:via-[#312e81] dark:to-[#4c1d95]">
      <BrandBackdrop compact />
      <div aria-hidden className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-44 rounded-full border border-dashed border-white/20" />
      <div aria-hidden className="pointer-events-none absolute left-6 top-[calc(var(--safe-top)+20px)] h-8 w-8 rotate-12 rounded-xl bg-white/10 ring-1 ring-white/25" />

      <div className="relative flex flex-col items-center px-6 pb-16 pt-14 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="relative"
        >
          <span aria-hidden className="absolute inset-0 rounded-[26%] bg-white/40 blur-2xl" />
          <motion.div animate={reduce ? undefined : { y: [0, -6, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
            <Logo size={76} className="relative" />
          </motion.div>
        </motion.div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
          className="mt-4 text-[28px] font-extrabold tracking-tight"
        >
          PM Tool
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16, ease: EASE }}
          className="mt-1.5 flex items-center gap-2 text-[13px] font-semibold text-blue-50/90"
        >
          Notes <span className="h-1 w-1 rounded-full bg-white/60" /> Leads CRM <span className="h-1 w-1 rounded-full bg-white/60" /> Projects
        </motion.p>
      </div>
    </div>
  );
}
