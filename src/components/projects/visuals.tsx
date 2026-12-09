// Presentational building blocks shared by the app pages and the public showcase.
// No hooks and no "use client": safe to render from server components.
import * as React from "react";
import { PROJECT_STATUS_LABEL, type ProjectAccent, type ProjectStatus } from "@/lib/projects/types";
import { STATUS_TONE, accentHex, cx, initialsOf, softCover } from "@/components/projects/utils";

/** Plain <img>: covers and logos are user-supplied URLs (Cloudinary or anywhere), so next/image adds nothing. */
export function Img({ className, alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- arbitrary remote URLs
  return <img alt={alt} loading="lazy" decoding="async" draggable={false} className={className} {...props} />;
}

/** Floating translucent shapes layered over a gradient mesh. */
export function FloatingShapes({ dense, animated = true }: { dense?: boolean; animated?: boolean }) {
  const float = animated ? "animate-float-slow" : "";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 app-dot-grid opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_65%)]" />
      <span className={cx("absolute -right-[12%] -top-[28%] w-[62%] aspect-square rounded-full border-[18px] border-white/15", float, "[animation-duration:16s]")} />
      <span className={cx("absolute left-[8%] bottom-[12%] w-[18%] aspect-square rounded-[28%] bg-white/15 rotate-12 backdrop-blur-[2px]", float, "[animation-duration:11s] [animation-delay:-4s]")} />
      <span className={cx("absolute right-[20%] bottom-[18%] w-[5%] min-w-2 aspect-square rounded-full bg-white/70 shadow-[0_0_18px_rgba(255,255,255,0.8)]", float, "[animation-duration:9s] [animation-delay:-2s]")} />
      {dense && (
        <>
          <span className={cx("absolute left-[38%] top-[10%] w-[9%] aspect-square rounded-full bg-white/20", float, "[animation-duration:13s] [animation-delay:-7s]")} />
          <span className={cx("absolute -left-[6%] top-[20%] w-[26%] aspect-square rounded-full border-[10px] border-white/10", float, "[animation-duration:19s] [animation-delay:-9s]")} />
          <span className={cx("absolute right-[6%] top-[46%] w-[10%] aspect-square rotate-45 rounded-[22%] border-2 border-white/25", float, "[animation-duration:14s] [animation-delay:-5s]")} />
        </>
      )}
      <div className="absolute -bottom-1/3 left-1/4 w-2/3 h-2/3 rounded-full bg-white/10 blur-3xl" />
    </div>
  );
}

/** Logo tile: uploaded logo, or the project's initials on glass. */
export function LogoMark({
  name,
  logoUrl,
  accent,
  size = 56,
  className,
  glass,
}: {
  name: string;
  logoUrl?: string;
  accent?: ProjectAccent | string;
  size?: number;
  className?: string;
  /** Translucent white tile (for use on top of a gradient). */
  glass?: boolean;
}) {
  const radius = Math.round(size * 0.28);
  if (logoUrl) {
    return (
      <span
        className={cx("relative shrink-0 overflow-hidden bg-white ring-1 ring-black/5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.55)]", className)}
        style={{ width: size, height: size, borderRadius: radius }}
      >
        <Img src={logoUrl} alt={`${name} logo`} className="w-full h-full object-contain p-[12%]" />
      </span>
    );
  }
  return (
    <span
      className={cx(
        "relative shrink-0 inline-flex items-center justify-center font-extrabold tracking-tight text-white select-none",
        glass
          ? "bg-white/20 ring-1 ring-inset ring-white/40 backdrop-blur-md shadow-[0_10px_30px_-10px_rgba(15,23,42,0.45)]"
          : "ring-1 ring-inset ring-black/[0.06] shadow-[0_6px_16px_-8px_rgba(15,23,42,0.45)]",
        className
      )}
      style={{ width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.36), backgroundColor: glass ? undefined : accentHex(accent) }}
    >
      {initialsOf(name || "Project")}
    </span>
  );
}

/**
 * Cover art for a project: the uploaded cover image, or a calm tint of the project's accent
 * with a faint dot pattern and the logo/initials.
 */
export function ProjectCover({
  name,
  accent,
  logoUrl,
  coverUrl,
  className,
  showMark = true,
  markSize = 64,
  children,
}: {
  name: string;
  accent: ProjectAccent | string;
  logoUrl?: string;
  coverUrl?: string;
  className?: string;
  showMark?: boolean;
  markSize?: number;
  children?: React.ReactNode;
}) {
  const soft = softCover(accent);
  return (
    <div className={cx("relative overflow-hidden isolate", className)} style={coverUrl ? undefined : soft.base}>
      {coverUrl ? (
        <>
          <Img src={coverUrl} alt={`${name} cover`} className="absolute inset-0 w-full h-full object-cover" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
        </>
      ) : (
        <>
          <div aria-hidden className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" style={soft.pattern} />
          {showMark && (
            <div className="absolute inset-0 flex items-center justify-center">
              <LogoMark name={name} logoUrl={logoUrl} accent={accent} size={markSize} />
            </div>
          )}
        </>
      )}
      {children}
    </div>
  );
}

/** Status pill. `onMedia` = glass style for use on top of a cover. Live projects get a pulsing dot. */
export function StatusPill({ status, onMedia, size = "md", className }: { status: ProjectStatus; onMedia?: boolean; size?: "sm" | "md"; className?: string }) {
  const tone = STATUS_TONE[status] || STATUS_TONE.planning;
  const live = status === "live";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full font-bold whitespace-nowrap",
        size === "sm" ? "h-6 px-2 text-[10.5px]" : "h-7 px-2.5 text-[11.5px]",
        onMedia
          ? "bg-white/90 text-slate-800 dark:bg-slate-950/70 dark:text-white backdrop-blur-md ring-1 ring-black/5 dark:ring-white/10 shadow-sm"
          : cx("ring-1 ring-inset", tone.soft),
        className
      )}
    >
      <span className="relative flex w-2 h-2">
        {live && <span className={cx("absolute inset-0 rounded-full animate-ping opacity-75 motion-reduce:animate-none", tone.dot)} />}
        <span className={cx("relative w-2 h-2 rounded-full", tone.dot)} />
      </span>
      {PROJECT_STATUS_LABEL[status] || status}
    </span>
  );
}
