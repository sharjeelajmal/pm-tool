"use client";

// Small interactive islands for the public showcase page (everything else is server-rendered).
import * as React from "react";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { LogoMark } from "@/components/projects/visuals";
import { accentOf, cx } from "@/components/projects/utils";

const noopSubscribe = () => () => {};
function subscribeScroll(fn: () => void) {
  window.addEventListener("scroll", fn, { passive: true });
  return () => window.removeEventListener("scroll", fn);
}
function useIsClient() {
  return React.useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * Fades/slides children in the first time they scroll into view. Same markup on the server and
 * the client (no hydration mismatch); MotionConfig drops the movement for reduced-motion users.
 */
export function Reveal({ children, delay = 0, className, y = 22 }: { children: React.ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -60px 0px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: delay / 1000 }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

function ThemeButton({ onHero }: { onHero: boolean }) {
  const isClient = useIsClient();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = isClient && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className={cx(
        "w-10 h-10 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2",
        onHero ? "text-white hover:bg-white/15 focus-visible:ring-white/70" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 focus-visible:ring-blue-500/50"
      )}
    >
      {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
    </button>
  );
}

/**
 * Fixed top bar: transparent over the hero, glass once the page scrolls. Section links
 * scroll smoothly and the current section is highlighted.
 */
export function ShowcaseNav({
  name,
  logoUrl,
  accent,
  sections,
  cta,
}: {
  name: string;
  logoUrl: string;
  accent: string;
  sections: { id: string; label: string }[];
  cta: { href: string; label: string } | null;
}) {
  const reduce = useReducedMotion();
  const scrolled = React.useSyncExternalStore(subscribeScroll, () => window.scrollY > 24, () => false);
  const [active, setActive] = React.useState<string>("");
  const a = accentOf(accent);

  React.useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  const jump = (id: string) => (e: React.MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  };

  const onHero = !scrolled;

  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-50 pt-safe transition-[background-color,box-shadow,border-color] duration-300 border-b",
        onHero ? "bg-transparent border-transparent" : "glass border-slate-200/70 dark:border-white/[0.07] shadow-[0_10px_30px_-20px_rgba(15,23,42,0.45)]"
      )}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center gap-3">
        <a href="#top" onClick={jump("top")} className="flex items-center gap-2.5 min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50">
          <LogoMark name={name} logoUrl={logoUrl} accent={accent} size={34} glass={onHero && !logoUrl} />
          <span className={cx("truncate text-[15px] font-extrabold tracking-tight transition-colors", onHero ? "text-white" : "text-slate-900 dark:text-white")}>{name}</span>
        </a>
        <nav aria-label="Sections" className="hidden lg:flex items-center gap-0.5 mx-auto">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={jump(s.id)}
              aria-current={active === s.id ? "true" : undefined}
              className={cx(
                "relative h-9 px-3.5 rounded-full inline-flex items-center text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
                onHero ? "text-white/80 hover:text-white" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
                active === s.id && (onHero ? "text-white" : "text-slate-900 dark:text-white")
              )}
            >
              {active === s.id && (
                <motion.span
                  layoutId="sc-nav-active"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className={cx("absolute inset-0 rounded-full", onHero ? "bg-white/15" : "bg-slate-100 dark:bg-white/[0.08]")}
                />
              )}
              <span className="relative">{s.label}</span>
            </a>
          ))}
        </nav>
        <div className="ml-auto lg:ml-0 flex items-center gap-1.5 shrink-0">
          <ThemeButton onHero={onHero} />
          {cta && (
            <a
              href={cta.href}
              target="_blank"
              rel="noopener noreferrer"
              className={cx(
                "inline-flex items-center gap-1.5 h-10 px-3.5 sm:px-4 rounded-full text-[13px] font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                onHero ? "bg-white text-slate-900 shadow-lg focus-visible:ring-white" : cx("text-white bg-gradient-to-r", a.gradient, a.shadow, "focus-visible:ring-blue-500")
              )}
            >
              <span className="hidden min-[380px]:inline">{cta.label}</span>
              <ArrowUpRight className="w-4 h-4" />
              <span className="sr-only min-[380px]:hidden">{cta.label}</span>
            </a>
          )}
        </div>
      </div>
      {!onHero && sections.length > 1 && (
        <nav aria-label="Sections" className="lg:hidden flex gap-1 overflow-x-auto no-scrollbar px-4 pb-2.5 -mt-1">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={jump(s.id)}
              className={cx(
                "shrink-0 h-8 px-3 rounded-full inline-flex items-center text-xs font-semibold transition-colors",
                active === s.id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
              )}
            >
              {s.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
