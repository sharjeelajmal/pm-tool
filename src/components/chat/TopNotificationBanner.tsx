"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowRight, AudioLines, Image as ImageIcon, X } from "lucide-react";
import { Avatar } from "@/components/crm/ui";

export interface AssignedMessageNotification {
  id: string;
  noteId: string;
  noteTitle: string;
  sender: string;
  text: string;
  type?: string;
  createdAt: string;
}

interface TopNotificationBannerProps {
  notification: AssignedMessageNotification | null;
  onOpen: (noteId: string) => void;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 7000;

type WindowWithWebkitAudio = Window & { webkitAudioContext?: typeof AudioContext };

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => void ctx.close().catch(() => {});
  } catch {
    // Audio is a nicety; browsers may block it until the user interacts.
  }
}

function previewText(notification: AssignedMessageNotification) {
  if (notification.type === "image") return { icon: ImageIcon, text: "Sent a photo" };
  if (notification.type === "audio") return { icon: AudioLines, text: "Sent a voice note" };
  return { icon: null, text: notification.text };
}

export function TopNotificationBanner({ notification, onOpen, onDismiss }: TopNotificationBannerProps) {
  const reduceMotion = useReducedMotion();
  const onDismissRef = React.useRef(onDismiss);
  React.useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  // One chime + one auto-dismiss timer per notification (not per re-render).
  const notificationId = notification?.id;
  React.useEffect(() => {
    if (!notificationId) return;
    playChime();
    const timer = setTimeout(() => onDismissRef.current(), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [notificationId]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -40 || info.velocity.y < -400) onDismissRef.current();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[200] flex justify-center px-3 pt-[calc(var(--safe-top,0px)+10px)] sm:pt-4">
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -48, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -36, scale: 0.97, transition: { duration: 0.18 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            drag={reduceMotion ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.7, bottom: 0.1 }}
            onDragEnd={onDragEnd}
            className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-[22px] bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl ring-1 ring-slate-200/80 dark:ring-white/10 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] touch-pan-x"
          >
            <div className="relative flex items-start gap-3 p-3.5 pr-2">
              <button
                type="button"
                onClick={() => onOpen(notification.noteId)}
                className="flex-1 min-w-0 flex items-start gap-3 text-left cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <span className="relative shrink-0">
                  <Avatar name={notification.sender} size="md" className="w-10 h-10" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-blue-600 ring-2 ring-white dark:ring-[#0F172A] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline gap-1.5 min-w-0">
                    <span className="text-[13px] font-extrabold text-slate-900 dark:text-white truncate">{notification.sender}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">in</span>
                    <span className="text-[12px] font-bold text-blue-600 dark:text-blue-400 truncate">{notification.noteTitle}</span>
                  </span>
                  <Preview notification={notification} />
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    Open chat and reply <ArrowRight className="w-3 h-3" />
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDismissRef.current()}
                aria-label="Dismiss notification"
                className="w-10 h-10 -mt-1 shrink-0 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!reduceMotion && (
              <motion.span
                aria-hidden
                className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-blue-600 dark:bg-blue-500"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_DISMISS_MS / 1000, ease: "linear" }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Preview({ notification }: { notification: AssignedMessageNotification }) {
  const { icon: Icon, text } = previewText(notification);
  return (
    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-slate-600 dark:text-slate-300 min-w-0">
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
      <span className="line-clamp-2 break-words">{text}</span>
    </span>
  );
}
