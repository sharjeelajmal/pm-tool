import { Link2Off } from "lucide-react";

export default function ShowcaseNotFound() {
  return (
    <div className="relative min-h-dvh flex items-center justify-center overflow-hidden bg-[var(--app-bg)] px-6 py-16 font-sans pt-safe pb-safe">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 app-dot-grid [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_65%)]" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[34rem] h-[34rem] rounded-full bg-gradient-to-br from-blue-400/20 to-violet-400/10 dark:from-blue-500/10 dark:to-violet-500/5 blur-3xl animate-float-slow" />
      </div>
      <div className="relative max-w-md w-full text-center animate-fade-up">
        <div className="mx-auto w-20 h-20 rounded-[28%] bg-gradient-to-br from-slate-700 to-slate-900 dark:from-white/10 dark:to-white/5 flex items-center justify-center shadow-[0_24px_48px_-20px_rgba(15,23,42,0.6)] rotate-6">
          <Link2Off className="w-9 h-9 text-white" />
        </div>
        <h1 className="mt-8 text-[28px] sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">This showcase isn&apos;t available</h1>
        <p className="mt-3 text-[15px] text-slate-500 dark:text-slate-400">
          The link may have expired or been turned off by its owner. Ask the person who shared it for a fresh link.
        </p>
        <div className="mt-10 inline-flex items-center gap-2.5 text-[13px] font-semibold text-slate-400">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static brand mark */}
          <img src="/icons/logo-96.png" alt="" width={24} height={24} className="w-6 h-6 rounded-[28%]" />
          Shared via <span className="font-extrabold text-slate-600 dark:text-slate-300">PM Tool</span>
        </div>
      </div>
    </div>
  );
}
