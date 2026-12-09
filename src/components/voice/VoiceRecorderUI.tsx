"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Mic, Send, Trash2, X } from "lucide-react";
import { cn } from "@/components/crm/ui";

interface VoiceRecorderUIProps {
  onFinish: (audioBlob: Blob) => void | Promise<void>;
  onCancel: () => void;
  variant?: "inline" | "floating";
  /** Extra classes for the root (e.g. to override the floating position). */
  className?: string;
}

const BAR_COUNT = 28;
const MIN_LEVEL = 14;

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | undefined {
  return window.AudioContext || (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function LiveBars({ levels, tone }: { levels: number[]; tone: "light" | "dark" }) {
  return (
    <div className="flex h-8 min-w-0 flex-1 items-center justify-center gap-[3px] overflow-hidden" aria-hidden>
      {levels.map((h, i) => (
        <span
          key={i}
          className={cn(
            "max-w-[4px] flex-1 rounded-full transition-[height] duration-75",
            tone === "dark" ? "bg-sky-300" : "bg-blue-600 dark:bg-blue-400"
          )}
          style={{ height: `${h}%`, minHeight: 4, maxHeight: 28, opacity: 0.45 + (i / levels.length) * 0.55 }}
        />
      ))}
    </div>
  );
}

function RecDot() {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
    </span>
  );
}

export function VoiceRecorderUI({ onFinish, onCancel, variant = "floating", className }: VoiceRecorderUIProps) {
  const reduceMotion = useReducedMotion();
  const [recordingTime, setRecordingTime] = React.useState(0);
  const [waveform, setWaveform] = React.useState<number[]>(() => Array.from({ length: BAR_COUNT }, () => MIN_LEVEL));

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const analyserRef = React.useRef<AnalyserNode | null>(null);
  const animationFrameRef = React.useRef<number | null>(null);
  const timerIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const isCancelledRef = React.useRef<boolean>(false);

  // Always call the latest callbacks (the recorder outlives the render that started it).
  const onFinishRef = React.useRef(onFinish);
  const onCancelRef = React.useRef(onCancel);
  React.useEffect(() => {
    onFinishRef.current = onFinish;
    onCancelRef.current = onCancel;
  });

  React.useEffect(() => {
    let stream: MediaStream | null = null;
    let disposed = false;

    async function initAudio() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = () => {
          stream?.getTracks().forEach((track) => track.stop());
          if (isCancelledRef.current) return;

          const mimeType = mediaRecorder.mimeType || "audio/webm";
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          if (blob.size > 0) void onFinishRef.current(blob);
        };

        const AudioCtx = getAudioContextCtor();
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;

          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          analyser.smoothingTimeConstant = 0.4;
          analyserRef.current = analyser;
          audioCtx.createMediaStreamSource(stream).connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          let lastSampleTime = 0;
          const updateWaveform = (now: number) => {
            if (!analyserRef.current) return;
            if (now - lastSampleTime > 65) {
              lastSampleTime = now;
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
              const average = sum / dataArray.length;
              const level = Math.min(100, Math.max(MIN_LEVEL, Math.round((average / 115) * 100)));
              setWaveform((prev) => [...prev.slice(1), level]);
            }
            animationFrameRef.current = requestAnimationFrame(updateWaveform);
          };
          animationFrameRef.current = requestAnimationFrame(updateWaveform);
        }

        mediaRecorder.start(100);
        timerIntervalRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
      } catch {
        if (disposed) return;
        alert("Microphone permission is required to record voice notes.");
        onCancelRef.current();
      }
    }

    void initAudio();

    return () => {
      disposed = true;
      // Unmounting without "Send"/"Save" discards the recording.
      isCancelledRef.current = true;
      analyserRef.current = null;
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        void audioContextRef.current.close().catch(() => {});
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const handleStopAndSave = () => {
    isCancelledRef.current = false;
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    isCancelledRef.current = true;
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    onCancel();
  };

  const level = waveform[waveform.length - 1] ?? MIN_LEVEL;
  const pulse = 1 + ((level - MIN_LEVEL) / (100 - MIN_LEVEL)) * 0.55;

  if (variant === "inline") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        role="group"
        aria-label="Recording voice note"
        className={cn(
          "flex w-full select-none items-center gap-2 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-rose-200/80 dark:bg-white/[0.04] dark:ring-rose-400/20",
          className
        )}
      >
        <button
          type="button"
          onClick={handleCancelRecording}
          aria-label="Discard recording"
          title="Discard"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 active:scale-90 dark:hover:bg-rose-500/10 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <div className="flex shrink-0 items-center gap-2 pl-0.5">
          <RecDot />
          <span className="font-mono text-[13px] font-bold tabular-nums text-rose-600 dark:text-rose-400" aria-live="off">
            {formatTime(recordingTime)}
          </span>
        </div>
        <LiveBars levels={waveform} tone="light" />
        <button
          type="button"
          onClick={handleStopAndSave}
          aria-label="Send voice note"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Send</span>
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      role="group"
      aria-label="Recording voice note"
      className={cn("absolute inset-x-3 bottom-6 z-[100] mx-auto sm:w-fit sm:max-w-[calc(100%-24px)]", className)}
    >
      <div className="flex select-none items-center gap-3 rounded-[22px] bg-slate-900/95 p-2 pr-2.5 text-white shadow-[0_24px_48px_-16px_rgba(15,23,42,0.65)] ring-1 ring-white/10 backdrop-blur-xl dark:bg-[#0B1120]/95">
        {/* Mic orb that breathes with the input level */}
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
          {!reduceMotion && (
            <>
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-full bg-rose-500/30"
                animate={{ scale: pulse }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
              />
              <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-rose-500/25 [animation-duration:1.8s]" />
            </>
          )}
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-rose-500">
            <Mic className="h-[18px] w-[18px]" />
          </span>
        </span>

        <div className="flex min-w-[52px] shrink-0 flex-col leading-none">
          <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-rose-300">Rec</span>
          <span className="mt-1 font-mono text-[15px] font-bold tabular-nums">{formatTime(recordingTime)}</span>
        </div>

        <div className="flex h-9 min-w-0 flex-1 items-center rounded-xl bg-white/[0.06] px-2 ring-1 ring-inset ring-white/[0.06] sm:w-56 sm:flex-none">
          <LiveBars levels={waveform} tone="dark" />
        </div>

        <button
          type="button"
          onClick={handleCancelRecording}
          aria-label="Discard recording"
          title="Discard"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-white/15 hover:text-rose-300 active:scale-90 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleStopAndSave}
          aria-label="Save voice note"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-blue-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 cursor-pointer"
        >
          <Check className="h-4 w-4" strokeWidth={2.6} />
          <span>Save</span>
        </button>
      </div>
    </motion.div>
  );
}
