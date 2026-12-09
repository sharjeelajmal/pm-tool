"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import type { ChainedCommands, Editor as TiptapEditor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";
import Typography from "@tiptap/extension-typography";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { AnimatePresence, MotionConfig, motion, useDragControls, type PanInfo } from "framer-motion";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Ban,
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Bold,
  CaseSensitive,
  Check,
  ChevronDown,
  Code,
  Columns3,
  Ellipsis,
  ExternalLink,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  KeyboardOff,
  Link as LinkIcon,
  ListChecks,
  List,
  ListOrdered,
  Loader2,
  Mic,
  Minus,
  Palette,
  PanelTop,
  Pilcrow,
  Plus,
  Redo2,
  RemoveFormatting,
  Rows3,
  SeparatorHorizontal,
  SquareCode,
  Strikethrough,
  Subscript as SubIcon,
  Superscript as SuperIcon,
  Table as TableIcon,
  TableCellsMerge,
  TableProperties,
  TextQuote,
  Trash2,
  TriangleAlert,
  Type,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button, EASE_OUT, HScroll, Skeleton, cn, controlClass, useMounted } from "@/components/crm/ui";
import { ResizableImageExtension } from "@/components/ResizableImage";
import { VoiceNoteExtension } from "@/components/voice/VoiceNoteExtension";
import { VoiceRecorderUI } from "@/components/voice/VoiceRecorderUI";
import "./editor.css";

export interface EditorProps {
  content: string;
  onChange: (html: string) => void;
  remoteTypingUser?: string | null;
  remoteUploadingUser?: string | null;
  onUploadStatusChange?: (isUploading: boolean, fileType?: string) => void;
  collaborativeUpdateKey?: number;
  /** Placeholder shown while the note is empty. */
  placeholder?: string;
  /** "card" (default): framed surface. "plain": no border/shadow/rounding (e.g. full-screen editing on phones). */
  variant?: "card" | "plain";
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const TEXT_COLORS = [
  { label: "Default", value: "" },
  { label: "Red", value: "#ef4444" },
  { label: "Orange", value: "#f97316" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Green", value: "#22c55e" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Purple", value: "#a855f7" },
  { label: "Pink", value: "#ec4899" },
  { label: "Gray", value: "#64748b" },
];

const HIGHLIGHT_COLORS = [
  { label: "None", value: "" },
  { label: "Yellow", value: "#fef08a" },
  { label: "Green", value: "#bbf7d0" },
  { label: "Blue", value: "#bfdbfe" },
  { label: "Purple", value: "#e9d5ff" },
  { label: "Pink", value: "#fbcfe8" },
  { label: "Orange", value: "#fed7aa" },
];

type BlockKey = "paragraph" | "h1" | "h2" | "h3" | "blockquote" | "codeBlock";
type AlignKey = "left" | "center" | "right" | "justify";

const BLOCK_OPTIONS: { key: BlockKey; label: string; short: string; icon: LucideIcon; shortcut: string; preview: string }[] = [
  { key: "paragraph", label: "Normal text", short: "Text", icon: Pilcrow, shortcut: "Mod-Alt-0", preview: "text-[13px] font-semibold" },
  { key: "h1", label: "Heading 1", short: "H1", icon: Heading1, shortcut: "Mod-Alt-1", preview: "text-[19px] font-extrabold tracking-tight" },
  { key: "h2", label: "Heading 2", short: "H2", icon: Heading2, shortcut: "Mod-Alt-2", preview: "text-[16px] font-extrabold tracking-tight" },
  { key: "h3", label: "Heading 3", short: "H3", icon: Heading3, shortcut: "Mod-Alt-3", preview: "text-[14px] font-bold" },
  { key: "blockquote", label: "Quote", short: "Quote", icon: TextQuote, shortcut: "Mod-Shift-B", preview: "text-[13px] font-semibold italic" },
  { key: "codeBlock", label: "Code block", short: "Code", icon: SquareCode, shortcut: "Mod-Alt-C", preview: "text-[12px] font-semibold font-mono" },
];

const ALIGN_OPTIONS: { key: AlignKey; label: string; icon: LucideIcon; shortcut: string }[] = [
  { key: "left", label: "Align left", icon: AlignLeft, shortcut: "Mod-Shift-L" },
  { key: "center", label: "Align center", icon: AlignCenter, shortcut: "Mod-Shift-E" },
  { key: "right", label: "Align right", icon: AlignRight, shortcut: "Mod-Shift-R" },
  { key: "justify", label: "Justify", icon: AlignJustify, shortcut: "Mod-Shift-J" },
];

type Chain = ChainedCommands;

const TABLE_ACTIONS: { key: string; label: string; icon: LucideIcon; danger?: boolean; closes?: boolean; run: (c: Chain) => Chain }[] = [
  { key: "row-before", label: "Row above", icon: BetweenHorizontalStart, run: (c) => c.addRowBefore() },
  { key: "row-after", label: "Row below", icon: BetweenHorizontalEnd, run: (c) => c.addRowAfter() },
  { key: "col-before", label: "Column left", icon: BetweenVerticalStart, run: (c) => c.addColumnBefore() },
  { key: "col-after", label: "Column right", icon: BetweenVerticalEnd, run: (c) => c.addColumnAfter() },
  { key: "header", label: "Header row", icon: PanelTop, run: (c) => c.toggleHeaderRow() },
  { key: "merge", label: "Merge / split", icon: TableCellsMerge, run: (c) => c.mergeOrSplit() },
  { key: "del-row", label: "Delete row", icon: Rows3, danger: true, run: (c) => c.deleteRow() },
  { key: "del-col", label: "Delete column", icon: Columns3, danger: true, run: (c) => c.deleteColumn() },
  { key: "del-table", label: "Delete table", icon: Trash2, danger: true, closes: true, run: (c) => c.deleteTable() },
];

type PanelKind = "block" | "color" | "highlight" | "align" | "link" | "table" | "tableTools" | "more" | "format" | "insert";

const PANEL_META: Record<PanelKind, { title: string; icon: LucideIcon; width: number }> = {
  block: { title: "Text style", icon: Type, width: 244 },
  color: { title: "Text color", icon: Palette, width: 232 },
  highlight: { title: "Highlight", icon: Highlighter, width: 216 },
  align: { title: "Alignment", icon: AlignLeft, width: 232 },
  link: { title: "Link", icon: LinkIcon, width: 340 },
  table: { title: "Insert table", icon: TableIcon, width: 272 },
  tableTools: { title: "Table", icon: TableProperties, width: 236 },
  more: { title: "More formatting", icon: Ellipsis, width: 252 },
  format: { title: "Format text", icon: CaseSensitive, width: 320 },
  insert: { title: "Insert", icon: Plus, width: 320 },
};

const BUBBLE_OPTIONS = { placement: "top", offset: 10 } as const;

/* ------------------------------------------------------------------ */
/* Environment hooks                                                   */
/* ------------------------------------------------------------------ */

const noopSubscribe = () => () => {};
const PHONE_QUERY = "(max-width: 767px)";

function subscribePhone(callback: () => void) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function useIsPhone() {
  return React.useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}

function useIsMac() {
  return React.useSyncExternalStore(noopSubscribe, () => /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent), () => false);
}

function subscribeViewport(callback: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", callback);
  vv?.addEventListener("scroll", callback);
  window.addEventListener("resize", callback);
  return () => {
    vv?.removeEventListener("resize", callback);
    vv?.removeEventListener("scroll", callback);
    window.removeEventListener("resize", callback);
  };
}

// Height of the on-screen keyboard (0 when closed): how far the visual viewport ends above the layout viewport.
function readKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv || vv.scale > 1.01) return 0;
  const inset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
  return inset > 120 ? inset : 0;
}

function useKeyboardInset() {
  return React.useSyncExternalStore(subscribeViewport, readKeyboardInset, () => 0);
}

function useKeyboardOpen() {
  return React.useSyncExternalStore(subscribeViewport, () => readKeyboardInset() > 0, () => false);
}

function shortcutLabel(combo: string, mac: boolean) {
  const keys = combo.split("-").map((k) => {
    if (k === "Mod") return mac ? "⌘" : "Ctrl";
    if (k === "Shift") return mac ? "⇧" : "Shift";
    if (k === "Alt") return mac ? "⌥" : "Alt";
    return k;
  });
  return keys.join(mac ? "" : "+");
}

function normalizeUrl(raw: string) {
  const url = raw.trim();
  if (/^([a-z][a-z0-9+.-]*:\/\/|mailto:|tel:|\/|#)/i.test(url)) return url;
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(url)) return `mailto:${url}`;
  return `https://${url}`;
}

function isMediaFile(file: File) {
  return file.type.startsWith("image/") || file.type.startsWith("audio/") || file.type.startsWith("video/");
}

/* ------------------------------------------------------------------ */
/* Toolbar state (re-computed on every transaction via useEditorState) */
/* ------------------------------------------------------------------ */

function readToolbarState(e: TiptapEditor) {
  const { doc, selection } = e.state;
  const text = doc.textBetween(0, doc.content.size, " ", " ");
  const words = text.match(/\S+/g)?.length ?? 0;
  const block: BlockKey = e.isActive("heading", { level: 1 })
    ? "h1"
    : e.isActive("heading", { level: 2 })
    ? "h2"
    : e.isActive("heading", { level: 3 })
    ? "h3"
    : e.isActive("codeBlock")
    ? "codeBlock"
    : e.isActive("blockquote")
    ? "blockquote"
    : "paragraph";
  const align: AlignKey = e.isActive({ textAlign: "center" })
    ? "center"
    : e.isActive({ textAlign: "right" })
    ? "right"
    : e.isActive({ textAlign: "justify" })
    ? "justify"
    : "left";
  return {
    bold: e.isActive("bold"),
    italic: e.isActive("italic"),
    underline: e.isActive("underline"),
    strike: e.isActive("strike"),
    code: e.isActive("code"),
    subscript: e.isActive("subscript"),
    superscript: e.isActive("superscript"),
    bulletList: e.isActive("bulletList"),
    orderedList: e.isActive("orderedList"),
    taskList: e.isActive("taskList"),
    blockquote: e.isActive("blockquote"),
    codeBlock: e.isActive("codeBlock"),
    block,
    align,
    color: String(e.getAttributes("textStyle").color || ""),
    highlight: e.isActive("highlight"),
    highlightColor: String(e.getAttributes("highlight").color || ""),
    link: e.isActive("link"),
    table: e.isActive("table"),
    canUndo: e.can().undo(),
    canRedo: e.can().redo(),
    selectionEmpty: selection.empty,
    words,
    chars: text.trim().length,
  };
}

type ToolbarState = ReturnType<typeof readToolbarState>;

function applyBlock(editor: TiptapEditor, key: BlockKey, focus: boolean) {
  const chain = focus ? editor.chain().focus() : editor.chain();
  switch (key) {
    case "paragraph":
      if (editor.isActive("codeBlock")) chain.toggleCodeBlock();
      else {
        chain.setParagraph();
        if (editor.isActive("blockquote")) chain.toggleBlockquote();
      }
      break;
    case "h1":
    case "h2":
    case "h3":
      chain.setHeading({ level: Number(key.slice(1)) as 1 | 2 | 3 });
      break;
    case "blockquote":
      if (!editor.isActive("blockquote")) chain.toggleBlockquote();
      break;
    case "codeBlock":
      if (!editor.isActive("codeBlock")) chain.toggleCodeBlock();
      break;
  }
  chain.run();
}

/* ------------------------------------------------------------------ */
/* Toolbar primitives                                                  */
/* ------------------------------------------------------------------ */

type ToolTone = "default" | "danger" | "record" | "accent";

const TOOL_SIZES = {
  sm: "h-8 min-w-8 rounded-lg",
  md: "h-9 min-w-9 rounded-xl",
  lg: "h-10 min-w-10 rounded-xl",
} as const;

interface ToolButtonProps {
  label: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
  shortcut?: string;
  active?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  tone?: ToolTone;
  size?: keyof typeof TOOL_SIZES;
  wide?: boolean;
  tooltip?: boolean;
  tooltipAlign?: "center" | "end";
  buttonRef?: React.Ref<HTMLButtonElement>;
  className?: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function ToolButton({
  label,
  icon: Icon,
  children,
  shortcut,
  active,
  expanded,
  disabled,
  tone = "default",
  size = "md",
  wide,
  tooltip = true,
  tooltipAlign = "center",
  buttonRef,
  className,
  onClick,
}: ToolButtonProps) {
  const lit = active || expanded;
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      aria-pressed={expanded === undefined && active !== undefined ? active : undefined}
      aria-expanded={expanded}
      aria-haspopup={expanded !== undefined ? "dialog" : undefined}
      disabled={disabled}
      // Keep the editor focused (and its selection) while using the toolbar.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "group/tt relative shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer select-none",
        "transition-[background-color,color,box-shadow,transform] duration-150 active:scale-90 disabled:opacity-35 disabled:pointer-events-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
        TOOL_SIZES[size],
        wide ? "px-2.5 text-[13px] font-bold" : size === "lg" ? "w-10" : size === "md" ? "w-9" : "w-8",
        tone === "record"
          ? "bg-rose-500 text-white shadow-[0_6px_16px_-6px_rgba(244,63,94,0.9)] hover:bg-rose-600"
          : tone === "accent"
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25"
          : tone === "danger"
          ? "text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:text-rose-400 dark:hover:bg-rose-500/10"
          : lit
          ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white",
        className
      )}
    >
      {tone === "record" && <span aria-hidden className="absolute inset-0 rounded-[inherit] bg-rose-500/60 animate-ping [animation-duration:1.6s]" />}
      <span className="relative inline-flex items-center gap-1.5">
        {Icon && <Icon className={size === "lg" ? "h-[18px] w-[18px]" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} strokeWidth={lit ? 2.4 : 2} />}
        {children}
      </span>
      {tooltip && !expanded && (
        <span
          role="tooltip"
          className={cn(
            "pointer-events-none absolute top-[calc(100%+8px)] z-50 hidden md:flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1",
            "bg-slate-900/95 text-[11px] font-semibold text-white shadow-lg dark:bg-white dark:text-slate-900",
            "opacity-0 -translate-y-0.5 transition-[opacity,translate] duration-150 group-hover/tt:opacity-100 group-hover/tt:translate-y-0 group-hover/tt:delay-300",
            tooltipAlign === "end" ? "right-0" : "left-1/2 -translate-x-1/2"
          )}
        >
          {label}
          {shortcut && <kbd className="font-sans text-[10px] font-bold text-white/55 dark:text-slate-400">{shortcut}</kbd>}
        </span>
      )}
    </button>
  );
}

function ToolSep() {
  return <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" />;
}

function ColorGlyph({ color }: { color: string }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <span className="text-[14px] font-extrabold">A</span>
      <span className="mt-[3px] h-[3px] w-4 rounded-full" style={{ background: color || "currentColor" }} />
    </span>
  );
}

function HighlightGlyph({ color }: { color: string }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <Highlighter className="h-3.5 w-3.5" />
      <span className="mt-[3px] h-[3px] w-4 rounded-full ring-1 ring-black/5" style={{ background: color || "#fde047" }} />
    </span>
  );
}

type RowTool =
  | { key: string; sep: true }
  | {
      key: string;
      sep?: false;
      label: string;
      icon?: LucideIcon;
      content?: React.ReactNode;
      active?: boolean;
      expanded?: boolean;
      disabled?: boolean;
      tone?: ToolTone;
      wide?: boolean;
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
    };

function MobileToolRow({ tools, trailing }: { tools: RowTool[]; trailing?: React.ReactNode }) {
  return (
    <div className="flex items-center">
      <HScroll arrows={false} drag={false} wheel={false} className="flex-1" innerClassName="items-center gap-0.5 px-1.5 py-1">
        {tools.map((t) =>
          t.sep ? (
            <ToolSep key={t.key} />
          ) : (
            <ToolButton
              key={t.key}
              size="lg"
              tooltip={false}
              label={t.label}
              icon={t.icon}
              active={t.active}
              expanded={t.expanded}
              disabled={t.disabled}
              tone={t.tone}
              wide={t.wide}
              onClick={t.onClick}
            >
              {t.content ?? (t.wide ? t.label : null)}
            </ToolButton>
          )
        )}
      </HScroll>
      {trailing}
    </div>
  );
}

// Phone: the same tool row, docked right above the on-screen keyboard while typing.
function DockedToolbar({ tools, onHideKeyboard }: { tools: RowTool[]; onHideKeyboard: () => void }) {
  const inset = useKeyboardInset();
  return (
    <motion.div
      initial={{ y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 14, opacity: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      style={{ bottom: inset }}
      className="md:hidden fixed inset-x-0 z-[70] glass border-t border-slate-200/80 dark:border-white/10 shadow-[0_-10px_30px_-18px_rgba(15,23,42,0.45)] font-sans"
    >
      <MobileToolRow
        tools={tools}
        trailing={
          <div className="flex items-center border-l border-slate-200/80 dark:border-white/10 pl-1 pr-1.5">
            <ToolButton size="lg" tooltip={false} icon={KeyboardOff} label="Hide keyboard" onClick={onHideKeyboard} />
          </div>
        }
      />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Panel host: anchored popover on desktop, bottom sheet on phones      */
/* ------------------------------------------------------------------ */

function ToolSurface({
  open,
  kind,
  phone,
  anchor,
  triggerRef,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  kind: PanelKind | null;
  phone: boolean;
  anchor: DOMRect | null;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const mounted = useMounted();
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  // Only track mounts: a popover still playing its exit animation must not clear the ref of the one replacing it.
  const setPanelEl = React.useCallback((node: HTMLDivElement | null) => {
    if (node) panelRef.current = node;
  }, []);
  const dragControls = useDragControls();
  const keyboardInset = useKeyboardInset();
  const meta = kind ? PANEL_META[kind] : null;

  // Desktop: sit under the trigger; flip above when there's no room; stay inside the viewport.
  React.useLayoutEffect(() => {
    const el = panelRef.current;
    if (!open || phone || !el || !anchor) return;
    const margin = 8;
    const { width, height } = el.getBoundingClientRect();
    const left = Math.max(margin, Math.min(anchor.left - 4, window.innerWidth - width - margin));
    const below = anchor.bottom + 8;
    const above = anchor.top - 8 - height;
    const placeAbove = below + height > window.innerHeight - margin && above > margin;
    el.style.left = `${left}px`;
    el.style.top = `${placeAbove ? above : Math.max(margin, Math.min(below, window.innerHeight - height - margin))}px`;
    el.style.transformOrigin = placeAbove ? "bottom left" : "top left";
  }, [open, phone, anchor, kind]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    if (phone) return () => window.removeEventListener("keydown", onKey);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.("[data-editor-panel]") || (target && triggerRef.current?.contains(target))) return;
      onClose();
    };
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("resize", onClose);
    };
  }, [open, phone, onClose, triggerRef]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && meta && phone && (
        <div key="sheet" className="fixed inset-0 z-[130] font-sans md:hidden" role="dialog" aria-modal="true" aria-label={meta.title}>
          <motion.div
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            style={{
              bottom: keyboardInset,
              maxHeight: keyboardInset ? `calc(100% - ${keyboardInset + 16}px)` : "86dvh",
            }}
            className="absolute inset-x-0 flex flex-col rounded-t-[28px] bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/10 shadow-[0_-24px_60px_-20px_rgba(15,23,42,0.5)]"
          >
            <div className="shrink-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={(e) => dragControls.start(e)}>
              <div className="flex justify-center pt-2.5 pb-1">
                <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
              </div>
              <div className="flex items-center gap-3 px-5 pt-1 pb-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                  <meta.icon className="h-4 w-4" />
                </span>
                <h2 className="flex-1 truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white">{meta.title}</h2>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onClose}
                  aria-label="Close"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 active:scale-95 transition-transform dark:bg-white/[0.07] dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <motion.div
              key={kind}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5", footer ? "pb-3" : "pb-[calc(20px+var(--safe-bottom))]")}
            >
              {children}
            </motion.div>
            {footer && (
              <div className="shrink-0 flex items-center gap-2 border-t border-slate-100 px-5 pt-3 pb-[calc(12px+var(--safe-bottom))] dark:border-white/[0.06]">{footer}</div>
            )}
          </motion.div>
        </div>
      )}
      {open && meta && !phone && (
        <motion.div
          key={kind}
          ref={setPanelEl}
          data-editor-panel=""
          role="dialog"
          aria-label={meta.title}
          initial={{ opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          style={{ width: meta.width, top: anchor ? anchor.bottom + 8 : -9999, left: anchor ? anchor.left : -9999 }}
          // Clicking panel buttons must not steal focus/selection from the editor (inputs still focus).
          onMouseDown={(e) => {
            if (!(e.target as HTMLElement).closest("input, textarea")) e.preventDefault();
          }}
          className="fixed z-[130] hidden md:block max-h-[min(480px,calc(100dvh-24px))] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/95 p-2 font-sans shadow-[0_24px_48px_-16px_rgba(15,23,42,0.3)] backdrop-blur-xl dark:border-white/10 dark:bg-[#131c31]/95 dark:shadow-[0_24px_48px_-16px_rgba(0,0,0,0.7)]"
        >
          <div className="px-1.5 pt-0.5 pb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">{meta.title}</div>
          {children}
          {footer && <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2 dark:border-white/[0.06]">{footer}</div>}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Panel contents                                                      */
/* ------------------------------------------------------------------ */

function PanelSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="px-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">{label}</h3>
      {children}
    </section>
  );
}

function OptionRow({
  icon: Icon,
  label,
  hint,
  active,
  danger,
  onClick,
  children,
}: {
  icon?: LucideIcon;
  label: string;
  hint?: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13px] font-semibold transition-colors cursor-pointer",
        danger
          ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
          : active
          ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
          : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
      )}
    >
      {Icon && (
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105",
            danger ? "bg-rose-50 dark:bg-rose-500/10" : active ? "bg-white dark:bg-white/10" : "bg-slate-100 dark:bg-white/[0.06]"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children ?? label}</span>
      {hint && <kbd className="font-sans text-[10.5px] font-semibold text-slate-400 dark:text-slate-500">{hint}</kbd>}
      {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />}
    </button>
  );
}

function Tile({
  icon: Icon,
  label,
  active,
  danger,
  onClick,
  children,
}: {
  icon?: LucideIcon;
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        "flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2.5 text-[11.5px] font-bold ring-1 ring-inset transition-[transform,background-color] duration-150 active:scale-95 cursor-pointer",
        danger
          ? "bg-rose-50/70 text-rose-600 ring-rose-200/80 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20"
          : active
          ? "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/30"
          : "bg-slate-50 text-slate-700 ring-slate-200/70 dark:bg-white/[0.04] dark:text-slate-200 dark:ring-white/[0.07]"
      )}
    >
      {children ?? (Icon && <Icon className="h-5 w-5" />)}
      <span className="text-center leading-tight">{label}</span>
    </button>
  );
}

function Swatches({
  colors,
  value,
  kind,
  layout,
  onPick,
}: {
  colors: { label: string; value: string }[];
  value: string;
  kind: "text" | "highlight";
  layout: "grid" | "row";
  onPick: (value: string) => void;
}) {
  return (
    <div className={layout === "grid" ? "grid grid-cols-5 gap-1.5" : "-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar"}>
      {colors.map((c) => {
        const active = value.toLowerCase() === c.value.toLowerCase();
        return (
          <button
            key={c.label}
            type="button"
            title={c.label}
            aria-label={`${kind === "text" ? "Text color" : "Highlight"}: ${c.label}`}
            aria-pressed={active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(c.value)}
            className={cn(
              "relative flex shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer",
              layout === "grid" ? "aspect-square w-full" : "h-11 w-11",
              kind === "text" ? "bg-slate-50 ring-slate-200 dark:bg-white/[0.05] dark:ring-white/10" : "ring-black/10 dark:ring-white/15",
              active && "ring-2 ring-blue-500 dark:ring-blue-400"
            )}
            style={kind === "highlight" && c.value ? { background: c.value } : undefined}
          >
            {kind === "text" ? (
              <span className="flex flex-col items-center leading-none">
                <span className="text-[15px] font-extrabold" style={c.value ? { color: c.value } : undefined}>
                  A
                </span>
                <span className="mt-0.5 h-[3px] w-3.5 rounded-full" style={{ background: c.value || "currentColor" }} />
              </span>
            ) : c.value ? (
              <span className="text-[13px] font-extrabold text-slate-800">A</span>
            ) : (
              <Ban className="h-4 w-4 text-slate-400" />
            )}
            {active && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white ring-2 ring-white dark:ring-[#131c31]">
                <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function LinkForm({
  url,
  onUrlChange,
  hasLink,
  onApply,
  onRemove,
}: {
  url: string;
  onUrlChange: (v: string) => void;
  hasLink: boolean;
  onApply: () => void;
  onRemove: () => void;
}) {
  const trimmed = url.trim();
  return (
    <form
      className="flex flex-col gap-3 px-0.5 pb-0.5"
      onSubmit={(e) => {
        e.preventDefault();
        onApply();
      }}
    >
      <label className="relative block">
        <span className="sr-only">Link address</span>
        <LinkIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          inputMode="url"
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="Paste or type a link"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          className={cn(controlClass, "h-12 pl-10 pr-3 text-base md:h-10 md:text-[13px]")}
        />
      </label>
      <div className="flex items-center gap-2">
        {hasLink && (
          <Button variant="ghost" size="md" icon={Unlink} onClick={onRemove} className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10">
            Remove
          </Button>
        )}
        {hasLink && trimmed && (
          <a
            href={normalizeUrl(trimmed)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </a>
        )}
        <Button type="submit" variant="primary" icon={Check} className="ml-auto min-w-[104px] flex-1 md:flex-none">
          {hasLink ? "Update" : "Apply"}
        </Button>
      </div>
    </form>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const btn =
    "flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-90 disabled:opacity-40 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-white/15 cursor-pointer";
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-1.5 pl-3 dark:bg-white/[0.04]">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(Math.max(min, value - 1))} className={btn}>
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-7 text-center font-mono text-sm font-bold tabular-nums text-slate-800 dark:text-white">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(Math.min(max, value + 1))} className={btn}>
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const PICKER_ROWS = 6;
const PICKER_COLS = 8;

function TablePicker({
  rows,
  cols,
  onRows,
  onCols,
  onInsert,
}: {
  rows: number;
  cols: number;
  onRows: (v: number) => void;
  onCols: (v: number) => void;
  onInsert: (rows: number, cols: number) => void;
}) {
  const [hover, setHover] = React.useState<{ r: number; c: number } | null>(null);
  const shownR = hover?.r ?? rows;
  const shownC = hover?.c ?? cols;
  return (
    <div className="flex flex-col gap-3 px-0.5 pb-0.5">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${PICKER_COLS}, minmax(0, 1fr))` }} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: PICKER_ROWS * PICKER_COLS }, (_, i) => {
          const r = Math.floor(i / PICKER_COLS) + 1;
          const c = (i % PICKER_COLS) + 1;
          const on = r <= shownR && c <= shownC;
          return (
            <button
              key={i}
              type="button"
              aria-label={`Insert ${r} by ${c} table`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onInsert(r, c)}
              className={cn(
                "aspect-square rounded-[5px] ring-1 ring-inset transition-colors duration-100 cursor-pointer",
                on ? "bg-blue-500/85 ring-blue-600/60 dark:bg-blue-400/70 dark:ring-blue-300/50" : "bg-slate-100 ring-slate-200 dark:bg-white/[0.05] dark:ring-white/10"
              )}
            />
          );
        })}
      </div>
      <div className="text-center text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
        {shownR} × {shownC} {hover ? "· click to insert" : ""}
      </div>
      <Stepper label="Rows" value={rows} min={1} max={20} onChange={onRows} />
      <Stepper label="Columns" value={cols} min={1} max={10} onChange={onCols} />
      <Button variant="primary" icon={TableIcon} onClick={() => onInsert(rows, cols)} className="w-full">
        Insert {rows} × {cols} table
      </Button>
    </div>
  );
}

function EditorSkeleton({ frame }: { frame: string }) {
  return (
    <div className={cn(frame, "overflow-hidden")} aria-busy="true" aria-label="Loading editor">
      <div className="flex h-[52px] shrink-0 items-center gap-1.5 border-b border-slate-200/70 px-3 dark:border-white/[0.07]">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className={cn("h-8 rounded-lg", i === 2 ? "w-28" : "w-8")} />
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-3 px-4 py-6 sm:px-8 sm:py-8">
        <Skeleton className="h-7 w-2/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="mt-3 h-4 w-3/5" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

export function Editor({
  content,
  onChange,
  remoteTypingUser,
  remoteUploadingUser,
  onUploadStatusChange,
  collaborativeUpdateKey,
  placeholder,
  variant = "card",
  className,
}: EditorProps) {
  const mounted = useMounted();
  const isPhone = useIsPhone();
  const isMac = useIsMac();
  const keyboardOpen = useKeyboardOpen();

  const [panel, setPanel] = React.useState<PanelKind | null>(null);
  const [anchor, setAnchor] = React.useState<DOMRect | null>(null);
  const [linkUrl, setLinkUrl] = React.useState("");
  const [tableRows, setTableRows] = React.useState(3);
  const [tableCols, setTableCols] = React.useState(3);
  const [isRecording, setIsRecording] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadText, setUploadText] = React.useState("Uploading…");
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);

  const triggerRef = React.useRef<HTMLElement | null>(null);
  const linkButtonRef = React.useRef<HTMLButtonElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const editorRef = React.useRef<TiptapEditor | null>(null);
  const errorTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const closePanel = React.useCallback(() => setPanel(null), []);

  const showUploadError = (message: string) => {
    setUploadError(message);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => setUploadError(null), 6000);
  };

  const openPanel = (kind: PanelKind, trigger?: HTMLElement | null) => {
    if (trigger) {
      triggerRef.current = trigger;
      setAnchor(trigger.getBoundingClientRect());
    }
    const ed = editorRef.current;
    if (kind === "link") setLinkUrl((ed?.getAttributes("link").href as string | undefined) || "");
    // Phones: format/insert sheets replace the keyboard (like native editors); the link sheet keeps it for typing.
    if (isPhone && kind !== "link") ed?.commands.blur();
    setPanel(kind);
  };

  const togglePanel = (kind: PanelKind, e: React.MouseEvent<HTMLElement>) => {
    if (panel === kind) setPanel(null);
    else openPanel(kind, e.currentTarget);
  };

  const openLinkFromShortcut = () => {
    const btn = linkButtonRef.current;
    openPanel("link", btn && btn.offsetParent ? btn : null);
  };

  const handleFileUpload = async (file: File) => {
    if (!isMediaFile(file)) return;
    const isAudio = file.type.startsWith("audio/");
    try {
      setIsUploading(true);
      setUploadText(isAudio ? "Uploading voice message…" : file.type.startsWith("video/") ? "Uploading video…" : "Uploading image…");
      onUploadStatusChange?.(true, isAudio ? "audio" : "image");

      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      const ed = editorRef.current;
      if (data.url && ed) {
        if (file.type.startsWith("audio/") || file.type.startsWith("video/")) {
          ed.chain().focus().insertContent(`<audio controls src="${data.url}"></audio>`).run();
        } else {
          ed.chain().focus().insertContent({ type: "image", attrs: { src: data.url } }).run();
        }
      }
    } catch (error) {
      console.error("Failed to upload file:", error);
      showUploadError("Upload failed. Make sure Cloudinary credentials are set.");
    } finally {
      setIsUploading(false);
      onUploadStatusChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRecordingFinished = async (blob: Blob) => {
    setIsRecording(false);
    const file = new File([blob], `voice-message-${Date.now()}.webm`, { type: blob.type || "audio/webm" });
    await handleFileUpload(file);
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: { HTMLAttributes: { class: "code-block" } },
        // Registered below with custom options; StarterKit would otherwise add duplicates.
        link: false,
        underline: false,
        dropcursor: { color: "#3b82f6", width: 2 },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: "editor-link", rel: "noopener noreferrer", target: "_blank" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      TaskList,
      TaskItem.configure({ nested: true }),
      ResizableImageExtension,
      Placeholder.configure({ placeholder: placeholder ?? "Start writing your note…" }),
      Typography,
      Table.configure({
        resizable: true,
        handleWidth: 5,
        cellMinWidth: 50,
        lastColumnResizable: true,
      }),
      VoiceNoteExtension,
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    editorProps: {
      attributes: {
        class:
          "pm-prose ProseMirror flex-1 w-full max-w-[52rem] mx-auto min-h-[320px] focus:outline-none text-[16px] md:text-[15.5px] leading-[1.75] text-slate-800 dark:text-slate-200 px-4 pt-4 pb-24 sm:px-8 sm:pt-7 sm:pb-16",
      },
      scrollMargin: { top: 24, bottom: 96, left: 0, right: 0 },
      scrollThreshold: { top: 24, bottom: 96, left: 0, right: 0 },
      handleDrop: (_view, event, _slice, moved) => {
        const file = event.dataTransfer?.files?.[0];
        if (!moved && file && isMediaFile(file)) {
          void handleFileUpload(file);
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const file = event.clipboardData?.files?.[0];
        if (file && isMediaFile(file)) {
          void handleFileUpload(file);
          return true;
        }
        return false;
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
          event.preventDefault();
          openLinkFromShortcut();
          return true;
        }
        return false;
      },
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? readToolbarState(e) : null),
  });

  React.useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  React.useEffect(
    () => () => {
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    },
    []
  );

  // Keep the document in sync with content coming from outside (note switch, collaborators).
  React.useEffect(() => {
    if (!editor) return;
    const isSameContent = editor.getHTML() === content;
    if (!isSameContent) {
      if (!editor.isFocused) {
        editor.commands.setContent(content, { emitUpdate: false });
      } else if (collaborativeUpdateKey) {
        const { from, to } = editor.state.selection;
        editor.commands.setContent(content, { emitUpdate: false });
        try {
          editor.commands.setTextSelection({ from, to });
        } catch {}
      }
    }
  }, [content, editor, collaborativeUpdateKey]);

  const shouldShowTextBubble = React.useCallback(
    ({ editor: ed }: { editor: TiptapEditor }) =>
      !isPhone && !ed.isActive("table") && !ed.state.selection.empty && !ed.isActive("image") && !ed.isActive("audio"),
    [isPhone]
  );
  const shouldShowTableBubble = React.useCallback(({ editor: ed }: { editor: TiptapEditor }) => !isPhone && ed.isActive("table"), [isPhone]);

  const frame = cn(
    "relative flex h-full min-h-0 w-full flex-1 flex-col font-sans",
    variant === "card"
      ? "rounded-2xl sm:rounded-3xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.14)] dark:border-white/[0.08] dark:bg-[#0F172A] dark:shadow-[0_12px_32px_-16px_rgba(0,0,0,0.6)]"
      : "bg-white dark:bg-[#0F172A]",
    className
  );

  if (!editor) return <EditorSkeleton frame={frame} />;

  // useEditorState only recomputes on editor transactions; until the first one arrives,
  // read the toolbar state directly (gating on it would keep the skeleton up forever).
  const s: ToolbarState = state ?? readToolbarState(editor);
  const k = (combo: string) => shortcutLabel(combo, isMac);
  const run = (fn: (c: Chain) => Chain) => fn(editor.chain().focus()).run();
  // Inside phone sheets the keyboard stays closed, so commands run without re-focusing the editor.
  const runInPanel = (fn: (c: Chain) => Chain) => fn(isPhone ? editor.chain() : editor.chain().focus()).run();

  const addImage = () => fileInputRef.current?.click();
  const toggleRecording = () => {
    if (!isRecording && isPhone) editor.commands.blur();
    setIsRecording((prev) => !prev);
  };

  const applyLink = () => {
    const raw = linkUrl.trim();
    if (!raw || raw === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const href = normalizeUrl(raw);
      if (editor.state.selection.empty && !editor.isActive("link")) {
        // Nothing selected: insert the address itself as a link.
        editor
          .chain()
          .focus()
          .insertContent([
            { type: "text", text: raw, marks: [{ type: "link", attrs: { href } }] },
            { type: "text", text: " " },
          ])
          .run();
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      }
    }
    setPanel(null);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setPanel(null);
  };

  const insertTable = (rows: number, cols: number) => {
    setTableRows(rows);
    setTableCols(cols);
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    setPanel(null);
  };

  const finishPanel = () => {
    setPanel(null);
    editor.commands.focus();
  };

  const blockLabel = BLOCK_OPTIONS.find((o) => o.key === s.block)?.label ?? "Normal text";
  const AlignActiveIcon = ALIGN_OPTIONS.find((o) => o.key === s.align)?.icon ?? AlignLeft;
  const docked = isPhone && focused && keyboardOpen && !panel;
  const readMinutes = Math.max(1, Math.round(s.words / 220));

  /* ---------- Phone tool row (in-flow and docked above the keyboard) ---------- */
  const mobileTools: RowTool[] = [
    ...(s.table
      ? ([
          { key: "table-tools", label: "Table", icon: TableProperties, wide: true, tone: "accent", expanded: panel === "tableTools", onClick: (e) => togglePanel("tableTools", e) },
          { key: "sep-table", sep: true },
        ] satisfies RowTool[])
      : []),
    {
      key: "format",
      label: "Format text",
      expanded: panel === "format",
      content: <span className="text-[15px] font-extrabold tracking-tight">Aa</span>,
      onClick: (e) => togglePanel("format", e),
    },
    { key: "bold", label: "Bold", icon: Bold, active: s.bold, onClick: () => run((c) => c.toggleBold()) },
    { key: "italic", label: "Italic", icon: Italic, active: s.italic, onClick: () => run((c) => c.toggleItalic()) },
    { key: "underline", label: "Underline", icon: UnderlineIcon, active: s.underline, onClick: () => run((c) => c.toggleUnderline()) },
    { key: "sep-1", sep: true },
    { key: "bullet", label: "Bullet list", icon: List, active: s.bulletList, onClick: () => run((c) => c.toggleBulletList()) },
    { key: "task", label: "Checklist", icon: ListChecks, active: s.taskList, onClick: () => run((c) => c.toggleTaskList()) },
    { key: "ordered", label: "Numbered list", icon: ListOrdered, active: s.orderedList, onClick: () => run((c) => c.toggleOrderedList()) },
    { key: "sep-2", sep: true },
    { key: "image", label: "Insert image or media", icon: ImagePlus, onClick: addImage },
    {
      key: "voice",
      label: isRecording ? "Cancel recording" : "Record voice note",
      icon: Mic,
      tone: isRecording ? "record" : "default",
      onClick: toggleRecording,
    },
    { key: "link", label: "Link", icon: LinkIcon, active: s.link, expanded: panel === "link", onClick: (e) => togglePanel("link", e) },
    { key: "insert", label: "Insert", icon: Plus, expanded: panel === "insert", onClick: (e) => togglePanel("insert", e) },
    { key: "sep-3", sep: true },
    { key: "undo", label: "Undo", icon: Undo2, disabled: !s.canUndo, onClick: () => run((c) => c.undo()) },
    { key: "redo", label: "Redo", icon: Redo2, disabled: !s.canRedo, onClick: () => run((c) => c.redo()) },
  ];

  /* ---------- Panel contents ---------- */
  const renderPanel = (): { body: React.ReactNode; footer?: React.ReactNode } | null => {
    switch (panel) {
      case "block":
        return {
          body: (
            <div className="flex flex-col gap-0.5">
              {BLOCK_OPTIONS.map((o) => (
                <OptionRow
                  key={o.key}
                  icon={o.icon}
                  label={o.label}
                  hint={k(o.shortcut)}
                  active={s.block === o.key}
                  onClick={() => {
                    applyBlock(editor, o.key, true);
                    setPanel(null);
                  }}
                >
                  <span className={o.preview}>{o.label}</span>
                </OptionRow>
              ))}
            </div>
          ),
        };
      case "color":
        return {
          body: (
            <Swatches
              colors={TEXT_COLORS}
              value={s.color}
              kind="text"
              layout="grid"
              onPick={(v) => {
                if (v) run((c) => c.setColor(v));
                else run((c) => c.unsetColor());
                setPanel(null);
              }}
            />
          ),
        };
      case "highlight":
        return {
          body: (
            <Swatches
              colors={HIGHLIGHT_COLORS}
              value={s.highlight ? s.highlightColor : ""}
              kind="highlight"
              layout="grid"
              onPick={(v) => {
                if (v) run((c) => c.toggleHighlight({ color: v }));
                else run((c) => c.unsetHighlight());
                setPanel(null);
              }}
            />
          ),
        };
      case "align":
        return {
          body: (
            <div className="flex flex-col gap-0.5">
              {ALIGN_OPTIONS.map((o) => (
                <OptionRow
                  key={o.key}
                  icon={o.icon}
                  label={o.label}
                  hint={k(o.shortcut)}
                  active={s.align === o.key}
                  onClick={() => {
                    run((c) => c.setTextAlign(o.key));
                    setPanel(null);
                  }}
                />
              ))}
            </div>
          ),
        };
      case "link":
        return { body: <LinkForm url={linkUrl} onUrlChange={setLinkUrl} hasLink={s.link} onApply={applyLink} onRemove={removeLink} /> };
      case "table":
        return {
          body: <TablePicker rows={tableRows} cols={tableCols} onRows={setTableRows} onCols={setTableCols} onInsert={insertTable} />,
        };
      case "tableTools":
        return isPhone
          ? {
              body: (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {TABLE_ACTIONS.map((a) => (
                    <Tile
                      key={a.key}
                      icon={a.icon}
                      label={a.label}
                      danger={a.danger}
                      onClick={() => {
                        runInPanel(a.run);
                        if (a.closes) setPanel(null);
                      }}
                    />
                  ))}
                </div>
              ),
              footer: (
                <Button variant="primary" className="h-11 flex-1" onClick={finishPanel}>
                  Done
                </Button>
              ),
            }
          : {
              body: (
                <div className="flex flex-col gap-0.5">
                  {TABLE_ACTIONS.map((a, i) => (
                    <React.Fragment key={a.key}>
                      {i === 6 && <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />}
                      <OptionRow
                        icon={a.icon}
                        label={a.label}
                        danger={a.danger}
                        onClick={() => {
                          run(a.run);
                          if (a.closes) setPanel(null);
                        }}
                      />
                    </React.Fragment>
                  ))}
                </div>
              ),
            };
      case "more":
        return {
          body: (
            <div className="flex flex-col gap-0.5">
              <OptionRow icon={Code} label="Inline code" hint={k("Mod-E")} active={s.code} onClick={() => run((c) => c.toggleCode())} />
              <OptionRow icon={SubIcon} label="Subscript" hint={k("Mod-,")} active={s.subscript} onClick={() => run((c) => c.toggleSubscript())} />
              <OptionRow icon={SuperIcon} label="Superscript" hint={k("Mod-.")} active={s.superscript} onClick={() => run((c) => c.toggleSuperscript())} />
              <OptionRow icon={TextQuote} label="Quote" hint={k("Mod-Shift-B")} active={s.blockquote} onClick={() => run((c) => c.toggleBlockquote())} />
              <OptionRow icon={SquareCode} label="Code block" hint={k("Mod-Alt-C")} active={s.codeBlock} onClick={() => run((c) => c.toggleCodeBlock())} />
              <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />
              <OptionRow
                icon={RemoveFormatting}
                label="Clear formatting"
                onClick={() => {
                  run((c) => c.clearNodes().unsetAllMarks());
                  setPanel(null);
                }}
              />
            </div>
          ),
        };
      case "format":
        return {
          body: (
            <div className="flex flex-col gap-5 pt-1">
              <PanelSection label="Style">
                <div className="grid grid-cols-3 gap-2">
                  {BLOCK_OPTIONS.map((o) => {
                    const active = s.block === o.key;
                    return (
                      <button
                        key={o.key}
                        type="button"
                        aria-pressed={active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyBlock(editor, o.key, false)}
                        className={cn(
                          "flex h-12 items-center justify-center rounded-2xl ring-1 ring-inset transition-[transform,background-color] duration-150 active:scale-95 cursor-pointer",
                          active
                            ? "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/30"
                            : "bg-slate-50 text-slate-700 ring-slate-200/70 dark:bg-white/[0.04] dark:text-slate-200 dark:ring-white/[0.07]"
                        )}
                      >
                        <span className={o.preview}>{o.short}</span>
                      </button>
                    );
                  })}
                </div>
              </PanelSection>
              <PanelSection label="Format">
                <div className="grid grid-cols-7 gap-1.5">
                  {(
                    [
                      { key: "bold", label: "Bold", icon: Bold, active: s.bold, fn: (c: Chain) => c.toggleBold() },
                      { key: "italic", label: "Italic", icon: Italic, active: s.italic, fn: (c: Chain) => c.toggleItalic() },
                      { key: "underline", label: "Underline", icon: UnderlineIcon, active: s.underline, fn: (c: Chain) => c.toggleUnderline() },
                      { key: "strike", label: "Strikethrough", icon: Strikethrough, active: s.strike, fn: (c: Chain) => c.toggleStrike() },
                      { key: "code", label: "Inline code", icon: Code, active: s.code, fn: (c: Chain) => c.toggleCode() },
                      { key: "sub", label: "Subscript", icon: SubIcon, active: s.subscript, fn: (c: Chain) => c.toggleSubscript() },
                      { key: "sup", label: "Superscript", icon: SuperIcon, active: s.superscript, fn: (c: Chain) => c.toggleSuperscript() },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      aria-label={t.label}
                      aria-pressed={t.active}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => runInPanel(t.fn)}
                      className={cn(
                        "flex aspect-square min-h-10 items-center justify-center rounded-xl ring-1 ring-inset transition-[transform,background-color] duration-150 active:scale-90 cursor-pointer",
                        t.active
                          ? "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/30"
                          : "bg-slate-50 text-slate-700 ring-slate-200/70 dark:bg-white/[0.04] dark:text-slate-200 dark:ring-white/[0.07]"
                      )}
                    >
                      <t.icon className="h-[18px] w-[18px]" strokeWidth={t.active ? 2.5 : 2} />
                    </button>
                  ))}
                </div>
              </PanelSection>
              <PanelSection label="Text color">
                <Swatches
                  colors={TEXT_COLORS}
                  value={s.color}
                  kind="text"
                  layout="row"
                  onPick={(v) => (v ? runInPanel((c) => c.setColor(v)) : runInPanel((c) => c.unsetColor()))}
                />
              </PanelSection>
              <PanelSection label="Highlight">
                <Swatches
                  colors={HIGHLIGHT_COLORS}
                  value={s.highlight ? s.highlightColor : ""}
                  kind="highlight"
                  layout="row"
                  onPick={(v) => (v ? runInPanel((c) => c.toggleHighlight({ color: v })) : runInPanel((c) => c.unsetHighlight()))}
                />
              </PanelSection>
              <PanelSection label="Alignment">
                <div className="grid grid-cols-4 gap-2">
                  {ALIGN_OPTIONS.map((o) => {
                    const active = s.align === o.key;
                    return (
                      <button
                        key={o.key}
                        type="button"
                        aria-label={o.label}
                        aria-pressed={active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => runInPanel((c) => c.setTextAlign(o.key))}
                        className={cn(
                          "flex h-11 items-center justify-center rounded-xl ring-1 ring-inset transition-[transform,background-color] duration-150 active:scale-95 cursor-pointer",
                          active
                            ? "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/30"
                            : "bg-slate-50 text-slate-700 ring-slate-200/70 dark:bg-white/[0.04] dark:text-slate-200 dark:ring-white/[0.07]"
                        )}
                      >
                        <o.icon className="h-[18px] w-[18px]" />
                      </button>
                    );
                  })}
                </div>
              </PanelSection>
            </div>
          ),
          footer: (
            <>
              <Button variant="ghost" icon={RemoveFormatting} className="h-11" onClick={() => runInPanel((c) => c.clearNodes().unsetAllMarks())}>
                Clear
              </Button>
              <Button variant="primary" className="h-11 flex-1" onClick={finishPanel}>
                Done
              </Button>
            </>
          ),
        };
      case "insert":
        return {
          body: (
            <div className="grid grid-cols-4 gap-2 pt-1">
              <Tile
                icon={ImagePlus}
                label="Image"
                onClick={() => {
                  setPanel(null);
                  addImage();
                }}
              />
              <Tile
                icon={Mic}
                label="Voice note"
                active={isRecording}
                onClick={() => {
                  setPanel(null);
                  if (!isRecording) toggleRecording();
                }}
              />
              <Tile icon={LinkIcon} label="Link" onClick={() => openPanel("link")} />
              <Tile icon={TableIcon} label="Table" onClick={() => openPanel("table")} />
              <Tile
                icon={ListChecks}
                label="Checklist"
                active={s.taskList}
                onClick={() => {
                  setPanel(null);
                  run((c) => c.toggleTaskList());
                }}
              />
              <Tile
                icon={SeparatorHorizontal}
                label="Divider"
                onClick={() => {
                  setPanel(null);
                  run((c) => c.setHorizontalRule());
                }}
              />
              <Tile
                icon={TextQuote}
                label="Quote"
                active={s.blockquote}
                onClick={() => {
                  setPanel(null);
                  run((c) => c.toggleBlockquote());
                }}
              />
              <Tile
                icon={SquareCode}
                label="Code block"
                active={s.codeBlock}
                onClick={() => {
                  setPanel(null);
                  run((c) => c.toggleCodeBlock());
                }}
              />
            </div>
          ),
        };
      default:
        return null;
    }
  };

  const panelContent = renderPanel();

  const recorder = (
    <VoiceRecorderUI
      variant="floating"
      className={isPhone ? "relative inset-auto max-w-md" : "bottom-14"}
      onFinish={handleRecordingFinished}
      onCancel={() => setIsRecording(false)}
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={frame}>
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFileUpload(file);
          }}
          accept="image/*, audio/*, video/*"
          className="hidden"
        />

        {/* ---------------- Toolbar ---------------- */}
        <div
          className={cn(
            "sticky top-0 z-20 shrink-0 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#0F172A]/85",
            variant === "card" && "rounded-t-2xl sm:rounded-t-3xl"
          )}
        >
          {/* Desktop / tablet: grouped toolbar with tooltips */}
          <div role="toolbar" aria-label="Formatting" className="hidden md:flex flex-wrap items-center gap-0.5 px-2 py-1.5">
            <ToolButton icon={Undo2} label="Undo" shortcut={k("Mod-Z")} disabled={!s.canUndo} onClick={() => run((c) => c.undo())} />
            <ToolButton icon={Redo2} label="Redo" shortcut={k("Mod-Shift-Z")} disabled={!s.canRedo} onClick={() => run((c) => c.redo())} />
            <ToolSep />

            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={panel === "block"}
              aria-label={`Text style: ${blockLabel}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => togglePanel("block", e)}
              className={cn(
                "inline-flex h-9 w-[132px] shrink-0 items-center justify-between gap-2 rounded-xl px-2.5 text-[13px] font-semibold transition-colors cursor-pointer",
                panel === "block"
                  ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.07]"
              )}
            >
              <span className="truncate">{blockLabel}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-200", panel === "block" && "rotate-180")} />
            </button>
            <ToolSep />

            <ToolButton icon={Bold} label="Bold" shortcut={k("Mod-B")} active={s.bold} onClick={() => run((c) => c.toggleBold())} />
            <ToolButton icon={Italic} label="Italic" shortcut={k("Mod-I")} active={s.italic} onClick={() => run((c) => c.toggleItalic())} />
            <ToolButton icon={UnderlineIcon} label="Underline" shortcut={k("Mod-U")} active={s.underline} onClick={() => run((c) => c.toggleUnderline())} />
            <ToolButton icon={Strikethrough} label="Strikethrough" shortcut={k("Mod-Shift-S")} active={s.strike} onClick={() => run((c) => c.toggleStrike())} />
            <ToolSep />

            <ToolButton label="Text color" expanded={panel === "color"} onClick={(e) => togglePanel("color", e)}>
              <ColorGlyph color={s.color} />
            </ToolButton>
            <ToolButton label="Highlight" shortcut={k("Mod-Shift-H")} active={s.highlight} expanded={panel === "highlight"} onClick={(e) => togglePanel("highlight", e)}>
              <HighlightGlyph color={s.highlight ? s.highlightColor : ""} />
            </ToolButton>
            <ToolSep />

            <ToolButton icon={List} label="Bullet list" shortcut={k("Mod-Shift-8")} active={s.bulletList} onClick={() => run((c) => c.toggleBulletList())} />
            <ToolButton icon={ListOrdered} label="Numbered list" shortcut={k("Mod-Shift-7")} active={s.orderedList} onClick={() => run((c) => c.toggleOrderedList())} />
            <ToolButton icon={ListChecks} label="Checklist" shortcut={k("Mod-Shift-9")} active={s.taskList} onClick={() => run((c) => c.toggleTaskList())} />
            <ToolSep />

            <ToolButton label="Alignment" wide expanded={panel === "align"} onClick={(e) => togglePanel("align", e)} className="px-2">
              <AlignActiveIcon className="h-4 w-4" />
              <ChevronDown className={cn("h-3 w-3 opacity-60 transition-transform duration-200", panel === "align" && "rotate-180")} />
            </ToolButton>
            <ToolSep />

            <ToolButton
              buttonRef={linkButtonRef}
              icon={LinkIcon}
              label="Link"
              shortcut={k("Mod-K")}
              active={s.link}
              expanded={panel === "link"}
              onClick={(e) => togglePanel("link", e)}
            />
            <ToolButton icon={ImagePlus} label="Image or media" onClick={addImage} />
            <ToolButton
              icon={Mic}
              label={isRecording ? "Cancel recording" : "Record voice note"}
              tone={isRecording ? "record" : "default"}
              onClick={toggleRecording}
            />
            <ToolButton icon={TableIcon} label="Insert table" expanded={panel === "table"} onClick={(e) => togglePanel("table", e)} />
            <ToolButton icon={SeparatorHorizontal} label="Divider" onClick={() => run((c) => c.setHorizontalRule())} />

            <AnimatePresence initial={false}>
              {s.table && (
                <motion.div
                  key="table-group"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="flex items-center gap-0.5"
                >
                  <ToolSep />
                  <ToolButton icon={BetweenHorizontalEnd} label="Add row below" onClick={() => run((c) => c.addRowAfter())} />
                  <ToolButton icon={BetweenVerticalEnd} label="Add column right" onClick={() => run((c) => c.addColumnAfter())} />
                  <ToolButton icon={Rows3} label="Delete row" tone="danger" onClick={() => run((c) => c.deleteRow())} />
                  <ToolButton icon={Columns3} label="Delete column" tone="danger" onClick={() => run((c) => c.deleteColumn())} />
                  <ToolButton icon={Trash2} label="Delete table" tone="danger" onClick={() => run((c) => c.deleteTable())} />
                  <ToolButton icon={TableProperties} label="Table options" expanded={panel === "tableTools"} onClick={(e) => togglePanel("tableTools", e)} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="ml-auto flex items-center gap-0.5 pl-1">
              <ToolButton icon={Ellipsis} label="More formatting" tooltipAlign="end" expanded={panel === "more"} onClick={(e) => togglePanel("more", e)} />
              <ToolButton icon={RemoveFormatting} label="Clear formatting" tooltipAlign="end" onClick={() => run((c) => c.clearNodes().unsetAllMarks())} />
            </div>
          </div>

          {/* Phones: one compact, scrollable row; secondary tools live in bottom sheets */}
          <div className={cn("md:hidden transition-opacity duration-200", docked && "pointer-events-none opacity-0")}>
            <MobileToolRow tools={mobileTools} />
          </div>
        </div>

        {/* ---------------- Bubble menus (desktop) ---------------- */}
        <BubbleMenu
          editor={editor}
          shouldShow={shouldShowTextBubble}
          options={BUBBLE_OPTIONS}
          className="z-30 flex items-center gap-0.5 rounded-2xl border border-slate-200/80 bg-white/95 p-1 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-[#131c31]/95"
        >
          <ToolButton size="sm" tooltip={false} icon={Bold} label="Bold" active={s.bold} onClick={() => run((c) => c.toggleBold())} />
          <ToolButton size="sm" tooltip={false} icon={Italic} label="Italic" active={s.italic} onClick={() => run((c) => c.toggleItalic())} />
          <ToolButton size="sm" tooltip={false} icon={UnderlineIcon} label="Underline" active={s.underline} onClick={() => run((c) => c.toggleUnderline())} />
          <ToolButton size="sm" tooltip={false} icon={Strikethrough} label="Strikethrough" active={s.strike} onClick={() => run((c) => c.toggleStrike())} />
          <ToolButton size="sm" tooltip={false} icon={Code} label="Inline code" active={s.code} onClick={() => run((c) => c.toggleCode())} />
          <ToolSep />
          <ToolButton size="sm" tooltip={false} icon={LinkIcon} label="Link" active={s.link} onClick={(e) => openPanel("link", e.currentTarget)} />
          <ToolButton
            size="sm"
            tooltip={false}
            icon={Highlighter}
            label="Highlight"
            active={s.highlight}
            onClick={() => run((c) => c.toggleHighlight({ color: "#fef08a" }))}
          />
        </BubbleMenu>

        <BubbleMenu
          editor={editor}
          shouldShow={shouldShowTableBubble}
          options={BUBBLE_OPTIONS}
          className="z-30 flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/95 p-1 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.3)] backdrop-blur-xl dark:border-white/10 dark:bg-[#131c31]/95"
        >
          {(
            [
              { label: "Row", icon: Plus, danger: false, fn: (c: Chain) => c.addRowAfter() },
              { label: "Col", icon: Plus, danger: false, fn: (c: Chain) => c.addColumnAfter() },
              { label: "Row", icon: Minus, danger: true, fn: (c: Chain) => c.deleteRow() },
              { label: "Col", icon: Minus, danger: true, fn: (c: Chain) => c.deleteColumn() },
            ] as const
          ).map((a, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(a.fn)}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors cursor-pointer",
                a.danger ? "text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              )}
            >
              <a.icon className="h-3 w-3" strokeWidth={2.6} />
              {a.label}
            </button>
          ))}
        </BubbleMenu>

        {/* ---------------- Writing area ---------------- */}
        <div
          className="relative min-h-0 w-full flex-1 overflow-x-auto overflow-y-auto overscroll-contain"
          onMouseDown={(e) => {
            // Clicking the empty gutter around the page puts the caret at the end.
            const target = e.target as HTMLElement;
            if (target === e.currentTarget || target.classList.contains("pm-editor-host")) {
              e.preventDefault();
              editor.commands.focus("end");
            }
          }}
        >
          <EditorContent editor={editor} className="pm-editor-host flex min-h-full flex-col" />
        </div>

        {/* ---------------- Status bar (desktop) ---------------- */}
        <div className="hidden md:flex h-9 shrink-0 items-center gap-2 border-t border-slate-100 px-4 text-[11px] font-medium text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
          <span className="tabular-nums">
            {s.words.toLocaleString()} {s.words === 1 ? "word" : "words"}
          </span>
          <span aria-hidden>·</span>
          <span>{readMinutes} min read</span>
          <span className="ml-auto tabular-nums">{s.chars.toLocaleString()} characters</span>
        </div>

        {/* ---------------- Overlays ---------------- */}
        <AnimatePresence>
          {isUploading && (
            <motion.div
              key="uploading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 flex items-center justify-center rounded-[inherit] bg-white/60 backdrop-blur-[3px] dark:bg-[#0B1120]/60"
            >
              <motion.div
                initial={{ scale: 0.92, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.96, y: 4 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white px-4 py-3.5 shadow-[0_20px_40px_-16px_rgba(15,23,42,0.4)] ring-1 ring-slate-200/80 dark:bg-[#131c31] dark:ring-white/10"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-bold text-slate-800 dark:text-white">{uploadText}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">This only takes a moment</span>
                </span>
                <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
                  <span className="crm-progress" />
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {uploadError && (
            <motion.div
              key="upload-error"
              role="alert"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              className="absolute left-1/2 top-16 z-40 flex w-[min(92%,420px)] -translate-x-1/2 items-start gap-2.5 rounded-2xl bg-white px-3.5 py-3 text-[13px] font-semibold text-rose-600 shadow-[0_20px_40px_-16px_rgba(15,23,42,0.4)] ring-1 ring-rose-200 dark:bg-[#131c31] dark:text-rose-300 dark:ring-rose-500/30"
            >
              <TriangleAlert className="mt-px h-4 w-4 shrink-0" />
              <span className="flex-1">{uploadError}</span>
              <button type="button" aria-label="Dismiss" onClick={() => setUploadError(null)} className="-m-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Voice recorder: floats over the editor on desktop, above the tab bar on phones */}
        <AnimatePresence>{isRecording && !isPhone && recorder}</AnimatePresence>
        {mounted &&
          createPortal(
            <AnimatePresence>
              {isRecording && isPhone && (
                <div key="phone-recorder" className="fixed inset-x-3 z-[75] bottom-[calc(var(--app-bottom-space)+8px)] md:hidden">
                  {recorder}
                </div>
              )}
            </AnimatePresence>,
            document.body
          )}

        <AnimatePresence>
          {(remoteTypingUser || remoteUploadingUser) && (
            <motion.div
              key="remote"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="pointer-events-none absolute bottom-4 right-4 z-20 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-blue-600 py-1.5 pl-2.5 pr-3.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)] md:bottom-12"
            >
              <span className="flex items-center gap-0.5">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-white"
                    animate={{ y: [0, -3, 0], opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </span>
              <span className="truncate">{remoteUploadingUser ? `${remoteUploadingUser} is uploading media…` : `${remoteTypingUser} is typing…`}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phone toolbar docked above the keyboard */}
        {mounted &&
          createPortal(
            <AnimatePresence>
              {docked && <DockedToolbar key="dock" tools={mobileTools} onHideKeyboard={() => editor.commands.blur()} />}
            </AnimatePresence>,
            document.body
          )}

        <ToolSurface
          open={!!panelContent}
          kind={panel}
          phone={isPhone}
          anchor={anchor}
          triggerRef={triggerRef}
          onClose={closePanel}
          footer={panelContent?.footer}
        >
          {panelContent?.body}
        </ToolSurface>
      </div>
    </MotionConfig>
  );
}
