"use client";

import * as React from "react";
import { Ban, CheckCheck, Clock, Pencil } from "lucide-react";
import { Avatar, Button, Modal, cn } from "@/components/crm/ui";
import { VoiceNotePlayer } from "@/components/voice/VoiceNotePlayer";
import { formatFullDate, useSticky } from "@/components/notes/utils";

export interface CommentInfoItem {
  id: string;
  username: string;
  text: string;
  type?: string;
  mediaData?: string;
  createdAt: string;
  readBy?: string[];
  deliveredTo?: string[];
  isEdited?: boolean;
  isDeleted?: boolean;
  updatedAt?: string;
}

interface MessageInfoModalProps {
  /** The message to describe; null closes the sheet. */
  comment: CommentInfoItem | null;
  currentUsername?: string;
  onClose: () => void;
}

const same = (a?: string, b?: string) => (a || "").toLowerCase().trim() === (b || "").toLowerCase().trim();

function Ticks({ double = true, className }: { double?: boolean; className?: string }) {
  return (
    <svg width={double ? 16 : 12} height="12" viewBox={double ? "0 0 16 11" : "0 0 12 11"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M1 6.5l3.5 3.5L11 2" />
      {double && <path d="M5 6.5l3.5 3.5L15 2" />}
    </svg>
  );
}

function Section({ icon, title, count, children }: { icon: React.ReactNode; title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="p-4">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-[9px] bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0">{icon}</span>
        <h4 className="text-[13px] font-bold text-slate-800 dark:text-slate-100">{title}</h4>
        {count !== undefined && (
          <span className="ml-auto min-w-6 h-6 px-2 rounded-full bg-slate-100 dark:bg-white/[0.06] text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center tabular-nums">
            {count}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function PersonRow({ name, trailing }: { name: string; trailing?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 min-h-9">
      <Avatar name={name} size="sm" />
      <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 truncate">{name}</span>
      {trailing && <span className="ml-auto shrink-0">{trailing}</span>}
    </li>
  );
}

export function MessageInfoModal({ comment, currentUsername, onClose }: MessageInfoModalProps) {
  // Keep showing the last message while the sheet animates out.
  const shown = useSticky(comment);

  return (
    <Modal
      open={!!comment}
      onClose={onClose}
      title="Message info"
      description="Delivery and read status"
      icon={CheckCheck}
      size="md"
      footer={<Button onClick={onClose}>Close</Button>}
    >
      {shown && <MessageInfoBody comment={shown} currentUsername={currentUsername} />}
    </Modal>
  );
}

function MessageInfoBody({ comment, currentUsername }: { comment: CommentInfoItem; currentUsername?: string }) {
  const isMe = same(comment.username, currentUsername);
  const readers = (comment.readBy || []).filter((u) => u && !same(u, comment.username));
  const delivered = (comment.deliveredTo || []).filter((u) => u && !same(u, comment.username));

  return (
    <div className="flex flex-col gap-4">
      {/* The message itself */}
      <div className={cn("flex", isMe ? "justify-end" : "justify-start")}>
        <div
          className={cn(
            "max-w-[85%] rounded-[20px] px-4 py-3 shadow-sm",
            isMe
              ? "rounded-br-md bg-blue-600 text-white"
              : "rounded-bl-md bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100"
          )}
        >
          <div className="flex items-center justify-between gap-3 mb-1">
            <span className={cn("text-[11px] font-bold", isMe ? "text-white/80" : "text-slate-500 dark:text-slate-400")}>{isMe ? "You" : comment.username}</span>
            {comment.isEdited && (
              <span className={cn("text-[10px] font-semibold flex items-center gap-1", isMe ? "text-white/70" : "text-amber-500")}>
                <Pencil className="w-2.5 h-2.5" /> Edited
              </span>
            )}
          </div>
          {comment.isDeleted ? (
            <p className="flex items-center gap-2 text-[13px] italic opacity-70">
              <Ban className="w-3.5 h-3.5" /> This message was deleted
            </p>
          ) : comment.type === "image" && comment.mediaData ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-uploaded image URL from /api/upload, any host
            <img src={comment.mediaData} alt="Shared image" className="max-h-52 rounded-xl object-contain" />
          ) : comment.type === "audio" ? (
            <VoiceNotePlayer src={comment.mediaData || ""} isMe={isMe} />
          ) : (
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{comment.text}</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] bg-white dark:bg-white/[0.02] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
        <Section icon={<Ticks className="text-sky-500" />} title="Read by" count={readers.length}>
          {readers.length === 0 ? (
            <p className="mt-2 pl-[38px] text-xs text-slate-400 dark:text-slate-500">Not read yet</p>
          ) : (
            <ul className="mt-2 pl-[38px] flex flex-col gap-1">
              {readers.map((user) => (
                <PersonRow key={user} name={user} />
              ))}
            </ul>
          )}
        </Section>

        <Section icon={<Ticks className="text-slate-400" />} title="Delivered to" count={delivered.length}>
          {delivered.length === 0 ? (
            <p className="mt-2 pl-[38px] text-xs text-slate-400 dark:text-slate-500">Delivered to server</p>
          ) : (
            <ul className="mt-2 pl-[38px] flex flex-col gap-1">
              {delivered.map((user) => (
                <PersonRow
                  key={user}
                  name={user}
                  trailing={readers.some((r) => same(r, user)) ? <span className="text-[11px] font-bold text-sky-500">Read</span> : undefined}
                />
              ))}
            </ul>
          )}
        </Section>

        <Section icon={<Clock className="w-3.5 h-3.5 text-slate-400" />} title="Sent">
          <p className="mt-1.5 pl-[38px] text-xs text-slate-500 dark:text-slate-400 tabular-nums">{formatFullDate(comment.createdAt)}</p>
        </Section>

        {comment.isEdited && comment.updatedAt && (
          <Section icon={<Pencil className="w-3.5 h-3.5 text-amber-500" />} title="Edited">
            <p className="mt-1.5 pl-[38px] text-xs text-slate-500 dark:text-slate-400 tabular-nums">{formatFullDate(comment.updatedAt)}</p>
          </Section>
        )}
      </div>
    </div>
  );
}
