"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import { PROJECT_ACCENTS, type ProjectAccent, type ProjectImage } from "@/lib/projects/types";
import { uploadFile } from "@/lib/projects/client";
import { Input, SPRING, cn, controlClass, useFeedback } from "@/components/crm/ui";
import { ACCENTS, isValidUrl, normalizeUrl } from "@/components/projects/utils";
import { Img } from "@/components/projects/visuals";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Text inputs: 16px on phones (no iOS zoom), 14px from sm up. */
export const mobileText = "text-base sm:text-sm";

/* ------------------------------------------------------------------ */
/* Field wrapper with error + counter                                  */
/* ------------------------------------------------------------------ */

export function FormField({
  label,
  hint,
  error,
  required,
  counter,
  className,
  htmlFor,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  counter?: { value: number; max: number };
  className?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
        {counter && (
          <span className={cn("text-[10.5px] font-semibold tabular-nums", counter.value > counter.max ? "text-rose-500" : "text-slate-400")}>
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.span
            key="err"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            role="alert"
            className="flex items-center gap-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 overflow-hidden"
          >
            <CircleAlert className="w-3.5 h-3.5 shrink-0" /> {error}
          </motion.span>
        ) : hint ? (
          <span className="text-[11.5px] text-slate-400">{hint}</span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function errorRing(error?: string) {
  return error ? "border-rose-400 dark:border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/15" : "";
}

/** URL input: adds https:// on blur when a bare domain is typed. */
export function UrlInput({
  value,
  onChange,
  error,
  placeholder = "https://",
  id,
  autoFocus,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  id?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <Input
        id={id}
        type="url"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        aria-invalid={!!error}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const next = normalizeUrl(value);
          if (next !== value) onChange(next);
        }}
        placeholder={placeholder}
        className={cn("pl-9", mobileText, errorRing(error))}
      />
      {value && isValidUrl(value) && (
        <a
          href={normalizeUrl(value)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open link in a new tab"
          title="Open link"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
        >
          <Globe className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

export function PasswordInput({ value, onChange, id, placeholder }: { value: string; onChange: (v: string) => void; id?: string; placeholder?: string }) {
  const [show, setShow] = React.useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        autoComplete="new-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("pr-11 font-mono", mobileText)}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        title={show ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Public / internal switch                                            */
/* ------------------------------------------------------------------ */

export function VisibilitySwitch({ isPublic, onChange, publicLabel = "Public", internalLabel = "Internal" }: { isPublic: boolean; onChange: (v: boolean) => void; publicLabel?: string; internalLabel?: string }) {
  const id = React.useId();
  const options = [
    { value: true, label: publicLabel, icon: Globe },
    { value: false, label: internalLabel, icon: Lock },
  ];
  return (
    <div role="radiogroup" aria-label="Visibility" className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] ring-1 ring-inset ring-slate-200/70 dark:ring-white/[0.06]">
      {options.map((o) => {
        const active = o.value === isPublic;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex items-center gap-1.5 h-10 sm:h-8 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
              active ? (o.value ? "text-emerald-700 dark:text-emerald-300" : "text-slate-800 dark:text-white") : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
            )}
          >
            {active && <motion.span layoutId={`vis-${id}`} transition={SPRING} className="absolute inset-0 rounded-lg bg-white dark:bg-[#1E293B] shadow-sm ring-1 ring-slate-200/60 dark:ring-white/10" />}
            <o.icon className="relative w-3.5 h-3.5" />
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small segmented status picker                                       */
/* ------------------------------------------------------------------ */

export function StatusChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; dot: string }[] }) {
  const id = React.useId();
  return (
    <div role="radiogroup" className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex items-center gap-1.5 h-10 sm:h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
              active ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 ring-1 ring-inset ring-slate-200 dark:ring-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
            )}
          >
            {active && <motion.span layoutId={`st-${id}`} transition={SPRING} className="absolute inset-0 rounded-xl bg-white dark:bg-[#1E293B] shadow-sm ring-1 ring-slate-300/70 dark:ring-white/15" />}
            <span className={cn("relative w-2 h-2 rounded-full", o.dot)} />
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tag input                                                           */
/* ------------------------------------------------------------------ */

export function TagInput({ value, onChange, placeholder = "Add a tag and press Enter", id, max = 20 }: { value: string[]; onChange: (tags: string[]) => void; placeholder?: string; id?: string; max?: number }) {
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const commit = (raw: string) => {
    const parts = raw
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);
    if (parts.length === 0) return;
    const lower = new Set(value.map((t) => t.toLowerCase()));
    const next = [...value];
    for (const p of parts) {
      if (next.length >= max) break;
      if (!lower.has(p.toLowerCase())) {
        next.push(p.slice(0, 40));
        lower.add(p.toLowerCase());
      }
    }
    onChange(next);
    setDraft("");
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={cn(controlClass, "min-h-10 h-auto px-2 py-1.5 flex flex-wrap items-center gap-1.5 cursor-text focus-within:ring-4 focus-within:ring-blue-500/15 focus-within:border-blue-500")}
    >
      <AnimatePresence initial={false}>
        {value.map((tag) => (
          <motion.span
            key={tag}
            layout
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={SPRING}
            className="inline-flex items-center gap-1 h-9 sm:h-8 pl-2.5 pr-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 text-xs font-bold"
          >
            #{tag}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((t) => t !== tag));
              }}
              aria-label={`Remove tag ${tag}`}
              className="w-8 h-8 sm:w-6 sm:h-6 rounded-md flex items-center justify-center hover:bg-blue-100 dark:hover:bg-blue-500/20 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      <input
        ref={inputRef}
        id={id}
        value={draft}
        onChange={(e) => {
          const v = e.target.value;
          if (v.includes(",")) commit(v);
          else setDraft(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => commit(draft)}
        placeholder={value.length ? "" : placeholder}
        className={cn("flex-1 min-w-[8rem] h-8 bg-transparent outline-none px-1 text-slate-800 dark:text-slate-100 placeholder:text-slate-400", mobileText)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Accent swatches                                                     */
/* ------------------------------------------------------------------ */

export function AccentPicker({ value, onChange }: { value: ProjectAccent; onChange: (v: ProjectAccent) => void }) {
  return (
    <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-2">
      {PROJECT_ACCENTS.map((a) => {
        const active = a === value;
        return (
          <motion.button
            key={a}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={a}
            title={a[0].toUpperCase() + a.slice(1)}
            onClick={() => onChange(a)}
            whileTap={{ scale: 0.9 }}
            className={cn(
              "relative w-10 h-10 rounded-2xl ring-1 ring-inset ring-black/10 cursor-pointer transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 dark:focus-visible:ring-offset-[#0B1120]",
              active && "ring-2 ring-offset-2 ring-slate-900 ring-offset-white dark:ring-white dark:ring-offset-[#0B1120]"
            )}
            style={{ backgroundColor: ACCENTS[a].hex[0] }}
          >
            <AnimatePresence>
              {active && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={SPRING} className="absolute inset-0 flex items-center justify-center text-white">
                  <Check className="w-4 h-4 stroke-[3]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image upload                                                        */
/* ------------------------------------------------------------------ */

const MAX_IMAGE_MB = 10;

function checkImage(file: File) {
  if (!file.type.startsWith("image/")) return "Please choose an image file";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Images must be under ${MAX_IMAGE_MB} MB`;
  return null;
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full h-1.5 rounded-full bg-white/30 overflow-hidden">
      <motion.div className="h-full rounded-full bg-white" animate={{ width: `${Math.max(4, Math.round(value * 100))}%` }} transition={{ duration: 0.2 }} />
    </div>
  );
}

export function ImageField({
  value,
  onChange,
  shape,
  label,
  hint,
}: {
  value: string;
  onChange: (url: string) => void;
  shape: "square" | "wide";
  label: string;
  hint?: string;
}) {
  const { toast } = useFeedback();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [urlOpen, setUrlOpen] = React.useState(false);
  const [urlDraft, setUrlDraft] = React.useState("");

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const problem = checkImage(file);
    if (problem) {
      toast(problem, "error");
      return;
    }
    setProgress(0);
    try {
      const url = await uploadFile(file, setProgress);
      onChange(url);
      toast(`${label} uploaded`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setProgress(null);
    }
  };

  const uploading = progress !== null;

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "relative overflow-hidden rounded-2xl transition-all",
          shape === "square" ? "w-32 h-32 sm:w-36 sm:h-36" : "w-full aspect-[16/9] max-h-64",
          value ? "ring-1 ring-slate-200 dark:ring-white/10 bg-slate-100 dark:bg-white/[0.04]" : "border-2 border-dashed border-slate-300 dark:border-white/15 bg-slate-50/80 dark:bg-white/[0.02]",
          dragging && "border-blue-500 bg-blue-50/70 dark:bg-blue-500/10 ring-4 ring-blue-500/15"
        )}
      >
        {value ? (
          <>
            <Img src={value} alt={label} className={cn("absolute inset-0 w-full h-full", shape === "square" ? "object-contain p-3 bg-white" : "object-cover")} />
            <div className="absolute inset-x-0 bottom-0 p-2 flex justify-end gap-1.5 bg-gradient-to-t from-black/50 to-transparent">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                aria-label={`Replace ${label.toLowerCase()}`}
                title="Replace"
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/90 text-slate-700 hover:bg-white cursor-pointer shadow-sm"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                disabled={uploading}
                aria-label={`Remove ${label.toLowerCase()}`}
                title="Remove"
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/90 text-rose-600 hover:bg-white cursor-pointer shadow-sm"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-3 cursor-pointer text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/50 rounded-2xl"
          >
            <span className="w-11 h-11 rounded-2xl bg-white dark:bg-white/[0.06] ring-1 ring-slate-200 dark:ring-white/10 flex items-center justify-center shadow-sm">
              <ImagePlus className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold">{shape === "square" ? "Upload" : "Upload or drop an image"}</span>
            {shape === "wide" && <span className="text-[11px] text-slate-400">PNG, JPG or WebP · up to {MAX_IMAGE_MB} MB</span>}
          </button>
        )}
        <AnimatePresence>
          {uploading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center gap-2.5 px-5 text-white">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-bold tabular-nums">{Math.round((progress ?? 0) * 100)}%</span>
              <ProgressBar value={progress ?? 0} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="flex items-center gap-3 flex-wrap">
        {hint && <span className="text-[11.5px] text-slate-400">{hint}</span>}
        <button type="button" onClick={() => setUrlOpen((v) => !v)} className="text-[11.5px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
          {urlOpen ? "Cancel" : "Use an image URL"}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {urlOpen && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
            onSubmit={(e) => {
              e.preventDefault();
              if (!isValidUrl(urlDraft)) {
                toast("Enter a valid image URL", "error");
                return;
              }
              onChange(normalizeUrl(urlDraft));
              setUrlDraft("");
              setUrlOpen(false);
            }}
          >
            <div className="flex gap-2 pt-1">
              <Input value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} placeholder="https://…/image.png" aria-label="Image URL" className={cn("flex-1", mobileText)} />
              <button type="submit" className="h-10 px-4 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer">
                Use
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gallery editor                                                      */
/* ------------------------------------------------------------------ */

interface PendingUpload {
  key: string;
  name: string;
  preview: string;
  progress: number;
}

export function GalleryEditor({ images, onChange, onAdd }: { images: ProjectImage[]; onChange: (images: ProjectImage[]) => void; onAdd: (image: ProjectImage) => void }) {
  const { toast } = useFeedback();
  const reduce = useReducedMotion();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [pending, setPending] = React.useState<PendingUpload[]>([]);
  const [dragging, setDragging] = React.useState(false);

  const uploadMany = (files: FileList | File[] | null | undefined) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const problem = checkImage(file);
      if (problem) {
        toast(`${file.name}: ${problem.toLowerCase()}`, "error");
        continue;
      }
      const key = uid();
      const preview = URL.createObjectURL(file);
      setPending((p) => [...p, { key, name: file.name, preview, progress: 0 }]);
      uploadFile(file, (fraction) => setPending((p) => p.map((u) => (u.key === key ? { ...u, progress: fraction } : u))))
        .then((url) => onAdd({ id: uid(), url, caption: "" }))
        .catch((e: unknown) => toast(e instanceof Error ? `${file.name}: ${e.message}` : "Upload failed", "error"))
        .finally(() => {
          setPending((p) => p.filter((u) => u.key !== key));
          URL.revokeObjectURL(preview);
        });
    }
  };

  const move = (index: number, delta: number) => {
    const next = images.slice();
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        uploadMany(e.dataTransfer.files);
      }}
      className={cn("rounded-2xl transition-all", dragging && "ring-4 ring-blue-500/20 bg-blue-50/50 dark:bg-blue-500/5")}
    >
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-3">
        <AnimatePresence initial={false}>
          {images.map((img, i) => (
            <motion.div
              key={img.id}
              layout={!reduce}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={SPRING}
              className="rounded-2xl bg-white dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.08] overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-slate-100 dark:bg-white/[0.04]">
                <Img src={img.url} alt={img.caption || `Screenshot ${i + 1}`} className="absolute inset-0 w-full h-full object-cover" />
                <span className="absolute left-2 top-2 h-6 min-w-6 px-1.5 rounded-lg bg-black/55 text-white text-[11px] font-bold tabular-nums flex items-center justify-center">{i + 1}</span>
                {i === 0 && <span className="absolute right-2 top-2 h-6 px-2 rounded-lg bg-white/90 text-slate-800 text-[10.5px] font-bold flex items-center">Hero shot</span>}
              </div>
              <div className="p-2 flex items-center gap-1">
                <Input
                  value={img.caption}
                  onChange={(e) => onChange(images.map((x) => (x.id === img.id ? { ...x, caption: e.target.value } : x)))}
                  placeholder="Caption (optional)"
                  aria-label={`Caption for screenshot ${i + 1}`}
                  className={cn("h-10 flex-1 min-w-0", mobileText)}
                />
                <ItemButton icon={ArrowUp} label="Move earlier" onClick={() => move(i, -1)} disabled={i === 0} />
                <ItemButton icon={ArrowDown} label="Move later" onClick={() => move(i, 1)} disabled={i === images.length - 1} />
                <ItemButton icon={Trash2} label="Remove screenshot" danger onClick={() => onChange(images.filter((x) => x.id !== img.id))} />
              </div>
            </motion.div>
          ))}
          {pending.map((u) => (
            <motion.div key={u.key} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="relative rounded-2xl overflow-hidden ring-1 ring-slate-200/80 dark:ring-white/[0.08] aspect-[4/3]">
              <Img src={u.preview} alt={u.name} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 px-5 text-white">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-xs font-bold tabular-nums">{Math.round(u.progress * 100)}%</span>
                <ProgressBar value={u.progress} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="min-h-[160px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/15 bg-slate-50/80 dark:bg-white/[0.02] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
        >
          <span className="w-11 h-11 rounded-2xl bg-white dark:bg-white/[0.06] ring-1 ring-slate-200 dark:ring-white/10 flex items-center justify-center shadow-sm">
            <Upload className="w-5 h-5" />
          </span>
          <span className="text-xs font-bold">Add screenshots</span>
          <span className="text-[11px] text-slate-400">Select or drop several at once</span>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          uploadMany(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Repeatable list editor                                              */
/* ------------------------------------------------------------------ */

export function ItemButton({ icon: Icon, label, onClick, disabled, danger }: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "w-10 h-10 sm:w-8 sm:h-8 shrink-0 rounded-lg flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
        danger ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10" : "text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10"
      )}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}

export function ListEditor<T extends { id: string }>({
  items,
  onChange,
  create,
  renderItem,
  itemTitle,
  addLabel,
  emptyIcon: EmptyIcon,
  emptyText,
  hasError,
  extraActions,
  compact,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  renderItem: (item: T, update: (patch: Partial<T>) => void, meta: { index: number; isNew: boolean }) => React.ReactNode;
  itemTitle: (item: T, index: number) => string;
  addLabel: string;
  emptyIcon: LucideIcon;
  emptyText: string;
  hasError?: (item: T) => boolean;
  /** Extra quick-add buttons next to "Add". */
  extraActions?: React.ReactNode;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  const [lastAdded, setLastAdded] = React.useState<string | null>(null);

  const add = () => {
    const item = create();
    setLastAdded(item.id);
    onChange([...items, item]);
  };
  const update = (id: string, patch: Partial<T>) => onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const remove = (id: string) => onChange(items.filter((it) => it.id !== id));
  const move = (index: number, delta: number) => {
    const next = items.slice();
    const [it] = next.splice(index, 1);
    next.splice(index + delta, 0, it);
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2.5">
      {items.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 px-5 py-8 flex flex-col items-center text-center">
          <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-400 flex items-center justify-center mb-2.5">
            <EmptyIcon className="w-5 h-5" />
          </span>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs">{emptyText}</p>
        </div>
      )}
      <AnimatePresence initial={false}>
        {items.map((item, index) => {
          const bad = hasError?.(item);
          return (
            <motion.div
              key={item.id}
              layout={!reduce}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
              transition={SPRING}
              className={cn(
                "rounded-2xl bg-white dark:bg-white/[0.03] ring-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
                bad ? "ring-rose-300 dark:ring-rose-500/40" : "ring-slate-200/80 dark:ring-white/[0.08]"
              )}
            >
              <div className={cn("flex items-center gap-2 pl-3 pr-1.5", compact ? "pt-1.5" : "pt-2")}>
                <span className={cn("w-6 h-6 shrink-0 rounded-lg text-[11px] font-bold tabular-nums flex items-center justify-center", bad ? "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400")}>
                  {index + 1}
                </span>
                <span className="flex-1 min-w-0 truncate text-[13px] font-bold text-slate-800 dark:text-slate-100">{itemTitle(item, index)}</span>
                <ItemButton icon={ArrowUp} label="Move up" onClick={() => move(index, -1)} disabled={index === 0} />
                <ItemButton icon={ArrowDown} label="Move down" onClick={() => move(index, 1)} disabled={index === items.length - 1} />
                <ItemButton icon={Trash2} label="Remove" danger onClick={() => remove(item.id)} />
              </div>
              <div className={cn("px-3 pb-3", compact ? "pt-1.5" : "pt-2")}>{renderItem(item, (patch) => update(item.id, patch), { index, isNew: item.id === lastAdded })}</div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-[13px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> {addLabel}
        </button>
        {extraActions}
      </div>
    </div>
  );
}
