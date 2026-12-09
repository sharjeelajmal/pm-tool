"use client";

import * as React from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewProps } from "@tiptap/react";
import { cn } from "@/components/crm/ui";
import { VoiceNotePlayer } from "./VoiceNotePlayer";

export function VoiceNoteNodeView({ node, deleteNode, selected }: NodeViewProps) {
  const src = node.attrs.src;

  return (
    <NodeViewWrapper className="my-4 flex items-center justify-center select-none">
      <div
        className={cn(
          "w-full max-w-[340px] rounded-[22px] transition-shadow duration-200",
          selected && "ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-[#0F172A]"
        )}
      >
        <VoiceNotePlayer src={src} onDelete={deleteNode} tail={false} />
      </div>
    </NodeViewWrapper>
  );
}

export const VoiceNoteExtension = Node.create({
  name: "audio",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "audio[src]",
      },
      {
        tag: "div.audio-wrapper audio[src]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      { class: "audio-wrapper my-4 flex items-center justify-center" },
      ["audio", mergeAttributes(HTMLAttributes, { controls: true, class: "w-full max-w-md" })],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VoiceNoteNodeView);
  },
});
