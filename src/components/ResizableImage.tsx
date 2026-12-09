"use client";

import * as React from "react";
import { NodeViewWrapper, ReactNodeViewRenderer, NodeViewProps } from "@tiptap/react";
import { Node, mergeAttributes, type CommandProps, type RawCommands } from "@tiptap/core";
import { AlignCenter, AlignLeft, AlignRight, Trash2, type LucideIcon } from "lucide-react";
import { cn } from "@/components/crm/ui";

type Direction = "left" | "right";

const SIZE_PRESETS = ["25%", "50%", "75%", "100%"] as const;
const ALIGNS: { value: "left" | "center" | "right"; label: string; icon: LucideIcon }[] = [
  { value: "left", label: "Align left", icon: AlignLeft },
  { value: "center", label: "Align center", icon: AlignCenter },
  { value: "right", label: "Align right", icon: AlignRight },
];

const MIN_WIDTH = 120;
const MAX_WIDTH = 1200;

function ControlButton({
  active,
  danger,
  label,
  onClick,
  children,
  className,
}: {
  active?: boolean;
  danger?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-[11px] font-bold tabular-nums transition-colors cursor-pointer pointer-coarse:h-9 pointer-coarse:min-w-9",
        danger
          ? "text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
          : active
          ? "bg-white text-slate-900 shadow-sm"
          : "text-slate-200 hover:bg-white/15 hover:text-white",
        className
      )}
    >
      {children}
    </button>
  );
}

export function ResizableImageComponent({ node, updateAttributes, selected, deleteNode }: NodeViewProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragWidth, setDragWidth] = React.useState<number | null>(null);

  const src = node.attrs.src;
  const alt = node.attrs.alt || "";
  const align: "left" | "center" | "right" = node.attrs.align || "center";
  const rawWidth: string = node.attrs.width || "100%";

  // Pointer events: works with mouse, pen and touch.
  const startResize = (e: React.PointerEvent, direction: Direction) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const targetElement = containerRef.current?.querySelector("img");
    const startWidth = targetElement ? targetElement.getBoundingClientRect().width : 300;
    const factor = direction === "right" ? 1 : -1;
    const widthAt = (clientX: number) => Math.round(Math.max(MIN_WIDTH, Math.min(startWidth + (clientX - startX) * factor, MAX_WIDTH)));

    setIsDragging(true);

    const onMove = (moveEvent: PointerEvent) => setDragWidth(widthAt(moveEvent.clientX));
    const onUp = (upEvent: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setIsDragging(false);
      setDragWidth(null);
      updateAttributes({ width: `${widthAt(upEvent.clientX)}px` });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const currentDisplayWidth = dragWidth !== null ? `${dragWidth}px` : rawWidth;
  const alignClass = align === "left" ? "mr-auto ml-0" : align === "right" ? "ml-auto mr-0" : "mx-auto";
  const showControls = selected || isHovered || isDragging;

  const handle = (direction: Direction, position: string, cursor: string) => (
    <span
      aria-hidden
      onPointerDown={(e) => startResize(e, direction)}
      className={cn("absolute z-20 flex h-7 w-7 items-center justify-center touch-none", position, cursor)}
    >
      <span className="h-3.5 w-3.5 rounded-full border-2 border-blue-500 bg-white shadow-[0_2px_6px_rgba(15,23,42,0.35)] transition-transform hover:scale-125" />
    </span>
  );

  return (
    <NodeViewWrapper
      ref={containerRef}
      className={cn("my-4 flex select-none flex-col", alignClass)}
      style={{ width: currentDisplayWidth, maxWidth: "100%" }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="group relative w-full">
        <div
          className={cn(
            "relative rounded-xl transition-shadow duration-150",
            showControls
              ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-white shadow-[0_18px_40px_-18px_rgba(37,99,235,0.55)] dark:ring-offset-[#0F172A]"
              : "ring-1 ring-transparent"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded media inside the editor, sized by the node */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="pointer-events-auto block h-auto w-full rounded-xl object-contain"
            style={{ maxHeight: "75vh" }}
          />

          {showControls && (
            <>
              {/* Floating control bar inside the image */}
              <div
                className={cn(
                  "absolute top-2 z-30 flex w-max items-center gap-0.5 rounded-xl bg-slate-900/85 p-1 text-white shadow-[0_12px_28px_-12px_rgba(15,23,42,0.7)] ring-1 ring-white/10 backdrop-blur-md",
                  "animate-[crm-pop_0.25s_cubic-bezier(0.22,1,0.36,1)_both]",
                  align === "left" ? "left-2" : align === "right" ? "right-2" : "left-1/2 -translate-x-1/2"
                )}
              >
                {SIZE_PRESETS.map((size) => (
                  <ControlButton key={size} label={`Width ${size}`} active={rawWidth === size} onClick={() => updateAttributes({ width: size })}>
                    {size}
                  </ControlButton>
                ))}
                <span aria-hidden className="mx-0.5 h-4 w-px bg-white/20" />
                {ALIGNS.map((a) => (
                  <ControlButton key={a.value} label={a.label} active={align === a.value} onClick={() => updateAttributes({ align: a.value })}>
                    <a.icon className="h-3.5 w-3.5" />
                  </ControlButton>
                ))}
                <span aria-hidden className="mx-0.5 h-4 w-px bg-white/20" />
                <ControlButton label="Delete image" danger onClick={() => deleteNode()}>
                  <Trash2 className="h-3.5 w-3.5" />
                </ControlButton>
              </div>

              {/* Resize handles: corners + side grips */}
              {handle("left", "-top-3.5 -left-3.5", "cursor-nwse-resize")}
              {handle("right", "-top-3.5 -right-3.5", "cursor-nesw-resize")}
              {handle("left", "-bottom-3.5 -left-3.5", "cursor-nesw-resize")}
              {handle("right", "-bottom-3.5 -right-3.5", "cursor-nwse-resize")}
              <span
                aria-hidden
                onPointerDown={(e) => startResize(e, "left")}
                className="absolute -left-3 top-1/2 z-20 flex h-12 w-6 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
              >
                <span className="h-9 w-1.5 rounded-full bg-blue-500 shadow ring-2 ring-white dark:ring-[#0F172A]" />
              </span>
              <span
                aria-hidden
                onPointerDown={(e) => startResize(e, "right")}
                className="absolute -right-3 top-1/2 z-20 flex h-12 w-6 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
              >
                <span className="h-9 w-1.5 rounded-full bg-blue-500 shadow ring-2 ring-white dark:ring-[#0F172A]" />
              </span>

              {isDragging && dragWidth !== null && (
                <span className="absolute bottom-2 left-1/2 z-30 -translate-x-1/2 rounded-full bg-slate-900/85 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-white backdrop-blur">
                  {dragWidth}px
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </NodeViewWrapper>
  );
}

interface SetImageOptions {
  src: string;
  alt?: string;
  title?: string;
  width?: string;
  align?: string;
}

export const ResizableImageExtension = Node.create({
  name: "image",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      width: {
        default: "100%",
        parseHTML: (element) => element.getAttribute("data-width") || element.style.width || "100%",
        renderHTML: (attributes) => ({
          "data-width": attributes.width,
        }),
      },
      align: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") || "center",
        renderHTML: (attributes) => ({
          "data-align": attributes.align,
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "img[src]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const width = HTMLAttributes["data-width"] || "100%";
    const align = HTMLAttributes["data-align"] || "center";
    const margin = align === "left" ? "0 auto 0 0" : align === "right" ? "0 0 0 auto" : "0 auto";
    const style = `width: ${width}; max-width: 100%; height: auto; display: block; margin: ${margin};`;

    return ["img", mergeAttributes(HTMLAttributes, { style, class: "editor-image rounded-xl" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageComponent);
  },

  addCommands() {
    // `setImage` isn't part of TipTap's built-in command typings here, hence the cast.
    return {
      setImage:
        (options: SetImageOptions) =>
        ({ commands }: CommandProps) =>
          commands.insertContent({
            type: this.name,
            attrs: options,
          }),
    } as unknown as Partial<RawCommands>;
  },
});
