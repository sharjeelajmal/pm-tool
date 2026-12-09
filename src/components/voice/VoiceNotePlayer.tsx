"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Download, EllipsisVertical, Gauge, Link2, Loader2, Mic, Pause, Play, Trash2, X } from "lucide-react";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { cn } from "@/components/crm/ui";

interface VoiceNotePlayerProps {
  src: string;
  isMe?: boolean;
  onDelete?: () => void;
  className?: string;
  /** Chat-bubble corner "tail" (default true). Turn off for standalone cards, e.g. inside notes. */
  tail?: boolean;
}

const BAR_COUNT = 28;

function getWaveformHeights(seed: string, count: number = BAR_COUNT): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const heights: number[] = [];
  for (let i = 0; i < count; i++) {
    const pseudoRandom = Math.abs(Math.sin(hash + i * 1.42));
    heights.push(Math.round(20 + pseudoRandom * 75));
  }
  return heights;
}

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | undefined {
  return window.AudioContext || (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
}

// Recordings are uploaded to Cloudinary as video resources (.webm/.mp4). Changing the extension makes
// Cloudinary convert on the fly, so this returns a real Ogg audio file.
function oggUrlFor(src: string) {
  const match = src.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/.+?)(\.[a-z0-9]+)?$/i);
  return match ? `${match[1]}.ogg` : null;
}

function extensionOf(src: string) {
  return src.split("?")[0].match(/\.([a-z0-9]+)$/i)?.[1] || "webm";
}

// Cloudinary URLs carry the upload time as /v<unix seconds>/, i.e. when the voice note was recorded.
function fileNameFor(src: string, ext: string) {
  const version = src.match(/\/v(\d{10})\//)?.[1];
  const d = version ? new Date(Number(version) * 1000) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `voice-note-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${ext}`;
}

async function saveFile(url: string, fileName: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const href = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function formatTime(time: number) {
  if (!time || Number.isNaN(time) || !Number.isFinite(time)) return "0:00";
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

type ActionStatus = "idle" | "busy" | "done" | "error";

export function VoiceNotePlayer({ src, isMe = false, onDelete, className = "", tail = true }: VoiceNotePlayerProps) {
  const reduceMotion = useReducedMotion();
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [playbackRate, setPlaybackRate] = React.useState(1);
  const waveformHeights = React.useMemo(() => getWaveformHeights(src, BAR_COUNT), [src]);
  const [menuPos, setMenuPos] = React.useState<{ x: number; y: number } | null>(null);
  const [status, setStatus] = React.useState<ActionStatus>("idle");
  const statusTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const moreButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const longPressRef = React.useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number; fired: boolean } | null>(null);
  const scrubbingRef = React.useRef(false);

  const closeMenu = React.useCallback(() => setMenuPos(null), []);

  React.useEffect(
    () => () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (longPressRef.current) clearTimeout(longPressRef.current.timer);
    },
    []
  );

  const flashStatus = (next: ActionStatus) => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    setStatus(next);
    if (next !== "busy") statusTimerRef.current = setTimeout(() => setStatus("idle"), 1800);
  };

  const downloadOgg = async () => {
    if (!src || status === "busy") return;
    flashStatus("busy");
    const ogg = oggUrlFor(src);
    // Not a Cloudinary file, or the conversion failed: save the original recording instead.
    const saveOriginal = () => saveFile(src, fileNameFor(src, extensionOf(src)));
    try {
      await (ogg ? saveFile(ogg, fileNameFor(src, "ogg")).catch(saveOriginal) : saveOriginal());
      flashStatus("done");
    } catch {
      flashStatus("error");
    }
  };

  const copyLink = () => {
    navigator.clipboard
      .writeText(src)
      .then(() => flashStatus("done"))
      .catch(() => flashStatus("error"));
  };

  React.useEffect(() => {
    if (!src) return;
    let isCancelled = false;

    // Decode actual finite duration from audio data (fixes Chromium WebM duration Infinity bug)
    const calculateExactDuration = async () => {
      try {
        const response = await fetch(src);
        const arrayBuffer = await response.arrayBuffer();
        const AudioCtx = getAudioContextCtor();
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrayBuffer);
        if (!isCancelled && decoded.duration && Number.isFinite(decoded.duration)) {
          setDuration(decoded.duration);
        }
        void ctx.close();
      } catch {}
    };

    void calculateExactDuration();
    return () => {
      isCancelled = true;
    };
  }, [src]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if ((!duration || !Number.isFinite(duration)) && audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onLoadedMetadata = () => {
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration !== Infinity) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onPause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("pause", onPause);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPause);
    };
  }, [src, duration]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const seekTo = (time: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const next = Math.max(0, Math.min(duration, time));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const seekFromPointer = (el: HTMLElement, clientX: number) => {
    const rect = el.getBoundingClientRect();
    const percentage = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(percentage * duration);
  };

  // Press, then drag sideways to scrub (vertical drags still scroll the page).
  const onWavePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    scrubbingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    seekFromPointer(e.currentTarget, e.clientX);
  };
  const onWavePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubbingRef.current) seekFromPointer(e.currentTarget, e.clientX);
  };
  const onWavePointerEnd = () => {
    scrubbingRef.current = false;
  };
  const onWaveKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 5;
    if (e.key === "ArrowRight") seekTo(currentTime + step);
    else if (e.key === "ArrowLeft") seekTo(currentTime - step);
    else if (e.key === "Home") seekTo(0);
    else if (e.key === "End") seekTo(duration);
    else if (e.key === " " || e.key === "Enter") togglePlay();
    else return;
    e.preventDefault();
  };

  const nextRate = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;

  const changeSpeed = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = nextRate;
    setPlaybackRate(nextRate);
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    changeSpeed();
  };

  const openMenuAt = (x: number, y: number) => setMenuPos({ x, y });

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openMenuAt(e.clientX, e.clientY);
  };

  // iOS never fires "contextmenu", so a touch long-press opens the same menu.
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch") return;
    const { clientX: x, clientY: y } = e;
    const press = {
      x,
      y,
      fired: false,
      timer: setTimeout(() => {
        press.fired = true;
        scrubbingRef.current = false;
        openMenuAt(x, y);
      }, 500),
    };
    longPressRef.current = press;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const press = longPressRef.current;
    if (press && !press.fired && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) {
      clearTimeout(press.timer);
      longPressRef.current = null;
    }
  };

  const handlePointerEnd = () => {
    const press = longPressRef.current;
    if (press && !press.fired) {
      clearTimeout(press.timer);
      longPressRef.current = null;
    }
  };

  // The tap that ends a long-press must not also play/seek.
  const handleClickCapture = (e: React.MouseEvent) => {
    if (longPressRef.current?.fired) {
      e.preventDefault();
      e.stopPropagation();
      longPressRef.current = null;
    }
  };

  const toggleMenuFromButton = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (menuPos) return closeMenu();
    const rect = e.currentTarget.getBoundingClientRect();
    openMenuAt(rect.left, rect.bottom + 6);
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const showElapsed = isPlaying || currentTime > 0;

  const menuItems: ContextMenuItem[] = [
    {
      key: "play",
      label: isPlaying ? "Pause" : "Play",
      icon: isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />,
      onSelect: togglePlay,
    },
    {
      key: "speed",
      label: `Speed ${playbackRate}x → ${nextRate}x`,
      icon: <Gauge className="w-4 h-4" />,
      onSelect: changeSpeed,
    },
    {
      key: "copy",
      label: "Copy link",
      icon: <Link2 className="w-4 h-4" />,
      onSelect: copyLink,
    },
    {
      key: "download",
      label: status === "busy" ? "Downloading…" : "Download",
      hint: ".ogg",
      icon: <Download className="w-4 h-4" />,
      disabled: !src || status === "busy",
      onSelect: () => void downloadOgg(),
    },
    ...(onDelete
      ? [
          {
            key: "delete",
            label: "Delete voice note",
            icon: <Trash2 className="w-4 h-4" />,
            danger: true,
            separatorBefore: true,
            onSelect: onDelete,
          },
        ]
      : []),
  ];

  return (
    <>
      <div
        onContextMenu={handleContextMenu}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={handleClickCapture}
        title="Right-click or long-press for options"
        className={cn(
          "group relative flex w-full min-w-[236px] max-w-[340px] select-none items-center gap-2.5 rounded-[20px] p-2 pr-1.5 [-webkit-touch-callout:none] transition-shadow duration-200",
          isMe
            ? "bg-blue-600 text-white shadow-sm"
            : "bg-white text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_10px_24px_-14px_rgba(15,23,42,0.25)] ring-1 ring-slate-200/80 dark:bg-[#1E293B] dark:text-slate-100 dark:ring-white/10",
          tail && (isMe ? "rounded-tr-md" : "rounded-tl-md"),
          menuPos && (isMe ? "ring-2 ring-white/40" : "ring-2 ring-blue-500/40"),
          className
        )}
      >
        <audio ref={audioRef} src={src} preload="metadata" />

        {/* Play / pause */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
          title={isPlaying ? "Pause" : "Play"}
          className={cn(
            "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 cursor-pointer",
            isMe
              ? "bg-white text-blue-600 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.45)]"
              : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          )}
        >
          {isPlaying && !reduceMotion && (
            <motion.span
              aria-hidden
              className={cn("absolute inset-0 rounded-full", isMe ? "bg-white/50" : "bg-blue-500/40")}
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          {isPlaying ? <Pause className="relative h-4 w-4 fill-current" /> : <Play className="relative ml-0.5 h-4 w-4 fill-current" />}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          {/* Waveform = progress + seek bar */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
            onPointerDown={onWavePointerDown}
            onPointerMove={onWavePointerMove}
            onPointerUp={onWavePointerEnd}
            onPointerCancel={onWavePointerEnd}
            onKeyDown={onWaveKeyDown}
            className="flex h-8 cursor-pointer touch-pan-y items-center justify-between gap-[2px] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
          >
            {waveformHeights.map((heightPercent, idx) => {
              const isPlayed = idx / (waveformHeights.length - 1) <= progress && progress > 0;
              return (
                <span key={idx} className="flex h-full min-w-0 flex-1 items-center justify-center">
                  <span
                    className={cn(
                      "w-full max-w-[3.5px] rounded-full transition-colors duration-150",
                      isMe
                        ? isPlayed
                          ? "bg-white"
                          : "bg-white/35"
                        : isPlayed
                        ? "bg-blue-600 dark:bg-blue-400"
                        : "bg-slate-300 group-hover:bg-slate-400/80 dark:bg-slate-600 dark:group-hover:bg-slate-500"
                    )}
                    style={{ height: `${heightPercent}%`, minHeight: 5, maxHeight: 26 }}
                  />
                </span>
              );
            })}
          </div>

          <div className="mt-0.5 flex items-center gap-2 px-0.5 text-[10.5px] font-semibold">
            <span className={cn("font-mono font-bold tabular-nums", isMe ? "text-white/90" : "text-blue-600 dark:text-blue-400")}>
              {showElapsed ? formatTime(currentTime) : formatTime(duration)}
            </span>
            {showElapsed && duration > 0 && (
              <span className={cn("font-mono tabular-nums", isMe ? "text-white/60" : "text-slate-400 dark:text-slate-500")}>/ {formatTime(duration)}</span>
            )}
            <button
              type="button"
              onClick={cycleSpeed}
              title="Playback speed"
              aria-label={`Playback speed ${playbackRate}x`}
              className={cn(
                "ml-auto inline-flex h-5 min-w-[30px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums transition-colors cursor-pointer",
                isMe
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : playbackRate !== 1
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
              )}
            >
              {playbackRate}×
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          <button
            ref={moreButtonRef}
            type="button"
            onClick={toggleMenuFromButton}
            aria-haspopup="menu"
            aria-expanded={!!menuPos}
            aria-label="Voice note options"
            title={status === "busy" ? "Downloading…" : "More options"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer",
              isMe
                ? "text-white/85 hover:bg-white/15"
                : "text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-blue-400",
              menuPos && (isMe ? "bg-white/15" : "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400")
            )}
          >
            {status === "busy" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : status === "done" ? (
              <Check className={cn("h-4 w-4", isMe ? "text-white" : "text-emerald-600 dark:text-emerald-400")} strokeWidth={2.6} />
            ) : status === "error" ? (
              <X className="h-4 w-4 text-rose-500" />
            ) : (
              <>
                {/* Touch & idle desktop: ⋯ is always visible; desktop shows a mic until hovered. */}
                <Mic className={cn("hidden h-4 w-4", !menuPos && "lg:block lg:group-hover:hidden")} />
                <EllipsisVertical className={cn("h-4 w-4", !menuPos && "lg:hidden lg:group-hover:block")} />
              </>
            )}
          </button>

          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label="Delete voice note"
              title="Delete voice note"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer",
                isMe ? "text-white/75 hover:bg-white/15 hover:text-white" : "text-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              )}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <ContextMenu position={menuPos} items={menuItems} title={`Voice note · ${formatTime(duration)}`} onClose={closeMenu} toggleRef={moreButtonRef} />
    </>
  );
}
