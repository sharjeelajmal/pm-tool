"use client";

// Interactive pieces shared by the in-app project pages and the public showcase.
// Nothing here depends on FeedbackProvider (the showcase has none).
import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, Globe, KeyRound, Lock, Maximize2, X } from "lucide-react";
import { LINK_KIND_LABEL, type ProjectCredential, type ProjectImage, type ProjectLink } from "@/lib/projects/types";
import { LINK_ICON, LINK_TONE, cx, hostOf } from "@/components/projects/utils";
import { Img } from "@/components/projects/visuals";

const noopSubscribe = () => () => {};
function useIsClient() {
  return React.useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/* ------------------------------------------------------------------ */
/* Clipboard                                                           */
/* ------------------------------------------------------------------ */

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure origins: fall back to a hidden textarea.
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function useCopy(timeout = 1600) {
  const [copied, setCopied] = React.useState<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const copy = React.useCallback(
    async (text: string, key = "default") => {
      const ok = await copyText(text);
      if (ok) {
        setCopied(key);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(null), timeout);
      }
      return ok;
    },
    [timeout]
  );
  return { copied, copy };
}

export function CopyButton({
  value,
  label = "Copy",
  showLabel,
  className,
  onCopied,
  size = "md",
}: {
  value: string;
  label?: string;
  showLabel?: boolean;
  className?: string;
  onCopied?: () => void;
  size?: "sm" | "md";
}) {
  const { copied, copy } = useCopy();
  const done = copied !== null;
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (await copy(value)) onCopied?.();
      }}
      title={label}
      aria-label={label}
      className={cx(
        "relative inline-flex items-center justify-center gap-1.5 shrink-0 rounded-xl font-semibold cursor-pointer transition-all active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
        showLabel ? (size === "sm" ? "h-8 px-2.5 text-xs" : "h-10 px-3.5 text-[13px]") : size === "sm" ? "w-8 h-8" : "w-10 h-10",
        done
          ? "text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/15"
          : "text-slate-500 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:text-white dark:bg-white/[0.06] dark:hover:bg-white/[0.1]",
        className
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={done ? "y" : "n"} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.14 }}>
          {done ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </motion.span>
      </AnimatePresence>
      {showLabel && <span>{done ? "Copied" : label}</span>}
      <span className="sr-only" aria-live="polite">
        {done ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Link card                                                           */
/* ------------------------------------------------------------------ */

export function VisibilityBadge({ isPublic, className }: { isPublic: boolean; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 h-5 px-1.5 rounded-md text-[10px] font-bold uppercase tracking-wide",
        isPublic ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300",
        className
      )}
      title={isPublic ? "Visible on the client showcase" : "Internal — never shown to clients"}
    >
      {isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
      {isPublic ? "Public" : "Internal"}
    </span>
  );
}

export function LinkCard({ link, showVisibility, className }: { link: ProjectLink; showVisibility?: boolean; className?: string }) {
  const Icon = LINK_ICON[link.kind] || Globe;
  const title = link.label || LINK_KIND_LABEL[link.kind];
  return (
    <div
      className={cx(
        "group relative flex items-center gap-3 rounded-2xl p-3 pr-2.5 bg-white dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.08]",
        "transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgba(15,23,42,0.4)] focus-within:ring-2 focus-within:ring-blue-500/40",
        className
      )}
    >
      <span className={cx("w-11 h-11 shrink-0 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105", LINK_TONE[link.kind])}>
        <Icon className="w-5 h-5" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2 min-w-0">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-sm font-bold text-slate-900 dark:text-white after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
          >
            {title}
          </a>
          {showVisibility && <VisibilityBadge isPublic={link.isPublic} className="relative" />}
        </span>
        <span className="block truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {link.label && link.label !== LINK_KIND_LABEL[link.kind] ? `${LINK_KIND_LABEL[link.kind]} · ` : ""}
          {hostOf(link.url)}
        </span>
      </span>
      <CopyButton value={link.url} label="Copy link" size="sm" className="relative z-10 w-10 h-10 sm:w-8 sm:h-8" />
      <span className="w-8 h-8 shrink-0 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" aria-hidden>
        <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Credential card                                                     */
/* ------------------------------------------------------------------ */

export function CredentialCard({ credential, showVisibility, className }: { credential: ProjectCredential; showVisibility?: boolean; className?: string }) {
  const [revealed, setRevealed] = React.useState(false);
  const { copied, copy } = useCopy();
  const c = credential;

  const row = (label: string, value: string, key: string, secret?: boolean) => (
    <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/70 dark:ring-white/[0.06] pl-3 pr-1 h-11">
      <span className="w-[68px] shrink-0 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
      <span className={cx("flex-1 min-w-0 truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100", (secret || key === "user") && "font-mono")}>
        {secret && !revealed ? "•".repeat(Math.min(Math.max(value.length, 8), 14)) : value}
      </span>
      {secret && (
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          aria-label={revealed ? "Hide password" : "Show password"}
          title={revealed ? "Hide password" : "Show password"}
          className="w-10 h-10 sm:w-9 sm:h-9 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-white/10 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
        >
          {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      )}
      <button
        type="button"
        onClick={() => void copy(value, key)}
        aria-label={`Copy ${label.toLowerCase()}`}
        title={`Copy ${label.toLowerCase()}`}
        className={cx(
          "w-10 h-10 sm:w-9 sm:h-9 shrink-0 rounded-lg flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
          copied === key ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-white/10"
        )}
      >
        {copied === key ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </button>
    </div>
  );

  return (
    <div className={cx("rounded-2xl p-4 bg-white dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.08] flex flex-col gap-3", className)}>
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 shrink-0 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center">
          <KeyRound className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{c.label || "Login"}</span>
            {showVisibility && <VisibilityBadge isPublic={c.isPublic} />}
          </div>
          {c.url ? (
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline max-w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <span className="truncate">{hostOf(c.url)}</span>
              <ArrowUpRight className="w-3 h-3 shrink-0" />
            </a>
          ) : (
            <span className="text-xs text-slate-400">No login URL</span>
          )}
        </div>
      </div>
      {c.username && row("User", c.username, "user")}
      {c.password && row("Password", c.password, "pass", true)}
      {c.notes && <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-pre-line">{c.notes}</p>}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lightbox                                                            */
/* ------------------------------------------------------------------ */

export function Lightbox({
  images,
  index,
  onClose,
  onIndexChange,
  title,
}: {
  images: ProjectImage[];
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  title?: string;
}) {
  const isClient = useIsClient();
  const reduce = useReducedMotion();
  const [direction, setDirection] = React.useState(0);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const open = index !== null && images.length > 0;
  const count = images.length;

  const go = React.useCallback(
    (delta: number) => {
      if (index === null || count < 2) return;
      setDirection(delta);
      onIndexChange((index + delta + count) % count);
    },
    [index, count, onIndexChange]
  );

  React.useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose, go]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -500) go(1);
    else if (info.offset.x > 60 || info.velocity.x > 500) go(-1);
    else if (info.offset.y > 120) onClose();
  };

  if (!isClient) return null;
  const image = open ? images[index] : null;

  return createPortal(
    <AnimatePresence>
      {open && image && (
        <motion.div
          className="fixed inset-0 z-[130] flex flex-col bg-slate-950/95 backdrop-blur-xl text-white font-sans pt-safe pb-safe"
          role="dialog"
          aria-modal="true"
          aria-label={title ? `${title} screenshots` : "Screenshots"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center gap-3 h-14 px-3 sm:px-5 shrink-0">
            <span className="text-sm font-bold tabular-nums text-white/80">
              {index + 1} / {count}
            </span>
            <span className="flex-1 min-w-0 truncate text-sm text-white/60">{title}</span>
            <a
              href={image.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open original image"
              title="Open original"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Maximize2 className="w-4 h-4" />
            </a>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden px-2 sm:px-16">
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={image.id || image.url}
                custom={direction}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction >= 0 ? 80 : -80, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction >= 0 ? -80 : 80, scale: 0.98 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                drag={count > 1 ? "x" : "y"}
                dragElastic={0.6}
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                onDragEnd={onDragEnd}
                className="w-full h-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              >
                <Img src={image.url} alt={image.caption || `Screenshot ${index + 1}`} loading="eager" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl select-none pointer-events-none" />
              </motion.div>
            </AnimatePresence>
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous image"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full items-center justify-center bg-white/10 hover:bg-white/20 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next image"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full items-center justify-center bg-white/10 hover:bg-white/20 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          <div className="shrink-0 px-4 pt-3 pb-4 flex flex-col items-center gap-3">
            <p className="min-h-5 text-sm text-center text-white/85 max-w-2xl">{image.caption}</p>
            {count > 1 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-full px-1 py-1">
                {images.map((img, i) => (
                  <button
                    key={img.id || img.url}
                    type="button"
                    onClick={() => {
                      setDirection(i > index ? 1 : -1);
                      onIndexChange(i);
                    }}
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === index}
                    className={cx(
                      "relative w-14 h-10 shrink-0 rounded-lg overflow-hidden cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                      i === index ? "ring-2 ring-white opacity-100" : "opacity-50 hover:opacity-90"
                    )}
                  >
                    <Img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Screenshot grid that opens the lightbox. The first image spans two columns when there are 3+. */
export function GalleryGrid({ images, title, className }: { images: ProjectImage[]; title?: string; className?: string }) {
  const [index, setIndex] = React.useState<number | null>(null);
  const close = React.useCallback(() => setIndex(null), []);
  if (images.length === 0) return null;
  const feature = images.length >= 3;
  return (
    <>
      <div className={cx("grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3", className)}>
        {images.map((img, i) => (
          <button
            key={img.id || img.url}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Open screenshot ${i + 1}${img.caption ? `: ${img.caption}` : ""}`}
            className={cx(
              "group relative overflow-hidden rounded-2xl bg-slate-100 dark:bg-white/[0.04] ring-1 ring-slate-200/70 dark:ring-white/[0.07] cursor-zoom-in",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60",
              feature && i === 0 ? "col-span-2 row-span-2 aspect-[16/10] lg:aspect-auto" : "aspect-[4/3]"
            )}
          >
            <Img src={img.url} alt={img.caption || `Screenshot ${i + 1}`} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" />
            {img.caption && (
              <span className="absolute left-3 right-3 bottom-2.5 text-left text-xs font-semibold text-white truncate opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                {img.caption}
              </span>
            )}
          </button>
        ))}
      </div>
      <Lightbox images={images} index={index} onClose={close} onIndexChange={setIndex} title={title} />
    </>
  );
}
