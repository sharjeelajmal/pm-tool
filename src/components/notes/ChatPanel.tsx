"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Ban, Check, ChevronLeft, ImagePlus, Info, Loader2, MessageSquare, Mic, MoreVertical, Pencil, SendHorizontal, Trash2, Users, X } from "lucide-react";
import { Avatar, Menu, cn, type MenuItem as UiMenuItem } from "@/components/crm/ui";
import { VoiceNotePlayer } from "@/components/voice/VoiceNotePlayer";
import { VoiceRecorderUI } from "@/components/voice/VoiceRecorderUI";
import { MessageStatusTicks } from "@/components/chat/MessageStatusTicks";
import type { CommentItem, Note } from "./types";
import { dayLabel, sameUser } from "./utils";

export interface ChatPanelProps {
  variant: "panel" | "sheet";
  note: Note;
  username: string;
  onlineUsers: string[];
  now: number;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  endRef: React.RefObject<HTMLDivElement | null>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  input: string;
  onInputChange: (value: string) => void;
  sending: boolean;
  recording: boolean;
  onRecordingChange: (recording: boolean) => void;
  editingId: string | null;
  editingText: string;
  onEditingTextChange: (value: string) => void;
  savingEdit: boolean;
  onSend: () => void;
  onImageSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVoiceFinish: (blob: Blob) => Promise<void>;
  onStartEdit: (comment: CommentItem) => void;
  onCancelEdit: () => void;
  onSaveEdit: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  onInfo: (commentId: string) => void;
  onOpenMembers: () => void;
  onClose: () => void;
  onMediaLoaded: () => void;
}

const FIVE_MIN = 5 * 60 * 1000;

export function ChatPanel(props: ChatPanelProps) {
  const {
    variant,
    note,
    username,
    onlineUsers,
    now,
    scrollRef,
    endRef,
    fileInputRef,
    input,
    onInputChange,
    sending,
    recording,
    onRecordingChange,
    editingId,
    editingText,
    onEditingTextChange,
    savingEdit,
    onSend,
    onImageSelected,
    onVoiceFinish,
    onStartEdit,
    onCancelEdit,
    onSaveEdit,
    onDelete,
    onInfo,
    onOpenMembers,
    onClose,
    onMediaLoaded,
  } = props;
  const sheet = variant === "sheet";
  const comments = note.comments || [];

  const members = React.useMemo(() => {
    const set = new Map<string, string>();
    (note.assignedTo || []).forEach((u) => u && u.toLowerCase().trim() !== "business" && set.set(u.toLowerCase().trim(), u));
    if (note.createdBy && note.createdBy.toLowerCase().trim() !== "business") set.set(note.createdBy.toLowerCase().trim(), note.createdBy);
    return Array.from(set.values());
  }, [note.assignedTo, note.createdBy]);

  const isOnline = (u: string) => onlineUsers.some((ou) => sameUser(ou, u));
  const businessOnline = onlineUsers.some((u) => u && u.toLowerCase().trim() === "business");
  const anyoneOnline = businessOnline || members.some(isOnline);
  const onlineCount = members.filter(isOnline).length + (businessOnline ? 1 : 0);

  return (
    <div className={cn("flex flex-col h-full min-h-0 bg-[var(--app-bg)] lg:bg-slate-50/80 dark:lg:bg-[#0B1120]/70", sheet && "pt-safe")}>
      {/* Header */}
      <div className="shrink-0 flex items-center gap-2 px-2.5 sm:px-3 h-[60px] border-b border-slate-200/70 dark:border-white/[0.07] bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-xl">
        {sheet && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to note"
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 active:bg-slate-100 dark:active:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(37,99,235,0.9)] shrink-0">
          <MessageSquare className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate">Team chat</div>
          <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
            <span className={cn("w-1.5 h-1.5 rounded-full", anyoneOnline ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600")} />
            {onlineCount} online · {comments.length} message{comments.length === 1 ? "" : "s"}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMembers}
          title="Members online / offline"
          className="relative h-10 sm:h-9 pl-1.5 pr-2.5 rounded-xl flex items-center gap-1.5 text-[12px] font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/10 hover:text-blue-600 hover:ring-blue-300 transition-colors cursor-pointer"
        >
          {members.length > 0 ? (
            <span className="flex items-center">
              {members.slice(0, 3).map((m, i) => (
                <Avatar key={m} name={m} size="xs" className={cn("ring-2 ring-white dark:ring-[#0F172A]", i > 0 && "-ml-1.5")} />
              ))}
            </span>
          ) : (
            <Users className="w-4 h-4 ml-1" />
          )}
          <span className="hidden sm:inline">Members</span>
          {anyoneOnline && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0F172A] animate-pulse" />}
        </button>
        {!sheet && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide chat"
            title="Hide chat"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-4 py-4 flex flex-col gap-1">
        {comments.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-3">
            <motion.span
              initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
              className="w-14 h-14 rounded-[18px] bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-300"
            >
              <MessageSquare className="w-6 h-6" />
            </motion.span>
            <div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No messages yet</p>
              <p className="text-xs text-slate-400 mt-0.5">Start the conversation with your team.</p>
            </div>
          </div>
        ) : (
          comments.map((c, i) => {
            const prev = comments[i - 1];
            const day = dayLabel(c.createdAt, now);
            const showDay = !prev || dayLabel(prev.createdAt, now) !== day;
            const isMe = c.username === username;
            const grouped = !showDay && prev && prev.username === c.username;
            return (
              <React.Fragment key={c.id}>
                {showDay && day && (
                  <div className="flex justify-center my-2">
                    <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold text-slate-500 dark:text-slate-400 bg-white/80 dark:bg-white/[0.06] ring-1 ring-slate-200/70 dark:ring-white/[0.06] shadow-sm">{day}</span>
                  </div>
                )}
                <ChatMessage
                  comment={c}
                  isMe={isMe}
                  grouped={!!grouped}
                  username={username}
                  canModify={now === 0 || now - new Date(c.createdAt).getTime() <= FIVE_MIN}
                  editing={editingId === c.id}
                  editingText={editingText}
                  onEditingTextChange={onEditingTextChange}
                  savingEdit={savingEdit}
                  onStartEdit={onStartEdit}
                  onCancelEdit={onCancelEdit}
                  onSaveEdit={onSaveEdit}
                  onDelete={onDelete}
                  onInfo={onInfo}
                  onMediaLoaded={onMediaLoaded}
                />
              </React.Fragment>
            );
          })
        )}
        <div ref={endRef} className="h-0 w-full shrink-0" />
      </div>

      {/* Composer */}
      <div className={cn("shrink-0 border-t border-slate-200/70 dark:border-white/[0.07] bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-xl px-2.5 pt-2.5", sheet ? "pb-[calc(10px+env(safe-area-inset-bottom,0px))]" : "pb-2.5")}>
        <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={onImageSelected} />
        {recording ? (
          <VoiceRecorderUI variant="inline" onFinish={onVoiceFinish} onCancel={() => onRecordingChange(false)} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSend();
            }}
            className="flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending}
              aria-label="Send an image"
              title="Send an image"
              className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Message your team…"
              disabled={sending}
              enterKeyHint="send"
              className="flex-1 min-w-0 h-11 rounded-2xl px-4 bg-slate-100/90 dark:bg-white/[0.05] border border-transparent focus:border-blue-500/50 focus:bg-white dark:focus:bg-[#0B1120] focus:ring-4 focus:ring-blue-500/10 text-base lg:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 outline-none transition-all"
            />
            {input.trim() ? (
              <motion.button
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.9 }}
                type="submit"
                disabled={sending}
                aria-label="Send message"
                className="shrink-0 w-11 h-11 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <SendHorizontal className="w-[18px] h-[18px]" />}
              </motion.button>
            ) : (
              <button
                type="button"
                onClick={() => onRecordingChange(true)}
                disabled={sending}
                aria-label="Record a voice note"
                title="Record a voice note"
                className="shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center text-slate-500 hover:text-rose-500 bg-slate-100/90 dark:bg-white/[0.05] hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-[18px] h-[18px]" />}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

function ChatMessage({
  comment: c,
  isMe,
  grouped,
  username,
  canModify,
  editing,
  editingText,
  onEditingTextChange,
  savingEdit,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onInfo,
  onMediaLoaded,
}: {
  comment: CommentItem;
  isMe: boolean;
  grouped: boolean;
  username: string;
  canModify: boolean;
  editing: boolean;
  editingText: string;
  onEditingTextChange: (value: string) => void;
  savingEdit: boolean;
  onStartEdit: (comment: CommentItem) => void;
  onCancelEdit: () => void;
  onSaveEdit: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  onInfo: (commentId: string) => void;
  onMediaLoaded: () => void;
}) {
  const isImage = c.type === "image";
  const isAudio = c.type === "audio";
  const isDeleted = !!c.isDeleted;
  const time = new Date(c.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const items: UiMenuItem[] = [{ label: "Message info", icon: Info, onClick: () => onInfo(c.id) }];
  if (isMe && !isDeleted) {
    if (!c.type || c.type === "text") {
      items.push({ label: "Edit", icon: Pencil, onClick: () => onStartEdit(c), disabled: !canModify, hint: canModify ? undefined : "Expired" });
    }
    items.push({ label: "Delete", icon: Trash2, onClick: () => onDelete(c.id), danger: true, disabled: !canModify, hint: canModify ? undefined : "Expired" });
  }

  const menu = (
    <Menu
      align={isMe ? "end" : "start"}
      width={190}
      items={items}
      trigger={(p) => (
        <button
          {...p}
          type="button"
          aria-label="Message options"
          title="Message options"
          className="shrink-0 self-center w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10 transition-all cursor-pointer lg:opacity-0 lg:group-hover/msg:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      )}
    />
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22 }}
      className={cn("group/msg flex items-end gap-2 max-w-[88%]", isMe ? "self-end flex-row-reverse" : "self-start", grouped ? "mt-0.5" : "mt-2.5")}
    >
      {!isMe && (grouped ? <span className="w-7 shrink-0" /> : <Avatar name={c.username} size="sm" className="mb-5" />)}
      <div className={cn("flex flex-col min-w-0", isMe ? "items-end" : "items-start")}>
        {!isMe && !grouped && <span className="px-1 mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">{c.username}</span>}
        <div className={cn("flex items-center gap-1", isMe && "flex-row-reverse")}>
          <div
            className={cn(
              isAudio && !isDeleted
                ? "text-xs select-none"
                : cn(
                    "text-[13.5px] leading-relaxed overflow-hidden shadow-sm",
                    isImage && !isDeleted && !editing ? "p-1 rounded-2xl" : "px-3.5 py-2 rounded-[18px]",
                    isMe
                      ? "bg-blue-600 text-white rounded-br-md"
                      : "bg-white dark:bg-[#1E293B] text-slate-800 dark:text-slate-100 ring-1 ring-slate-200/70 dark:ring-white/[0.06] rounded-bl-md"
                  )
            )}
          >
            {editing ? (
              <div className="flex flex-col gap-1.5 min-w-[200px]">
                <input
                  type="text"
                  value={editingText}
                  onChange={(e) => onEditingTextChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onSaveEdit(c.id);
                    if (e.key === "Escape") onCancelEdit();
                  }}
                  autoFocus
                  disabled={savingEdit}
                  className="w-full bg-white/15 text-base lg:text-[13px] px-2.5 py-1.5 rounded-lg border border-white/30 text-white placeholder-white/70 outline-none focus:border-white/60"
                />
                <div className="flex items-center justify-end gap-1">
                  <button type="button" onClick={onCancelEdit} disabled={savingEdit} className="w-8 h-8 rounded-lg hover:bg-white/20 text-white flex items-center justify-center cursor-pointer" title="Cancel">
                    <X className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => onSaveEdit(c.id)} disabled={savingEdit} className="w-8 h-8 rounded-lg bg-white text-blue-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer" title="Save">
                    {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ) : isDeleted ? (
              <span className={cn("flex items-center gap-1.5 italic py-0.5", isMe ? "text-white/75" : "text-slate-400")}>
                <Ban className="w-3.5 h-3.5 opacity-70" />
                This message was deleted
              </span>
            ) : isImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- user uploads of unknown size/host
              <img src={c.mediaData} alt="Shared image" className="block max-w-full max-h-60 rounded-[14px] object-contain" onLoad={onMediaLoaded} />
            ) : isAudio ? (
              <VoiceNotePlayer src={c.mediaData || ""} isMe={isMe} />
            ) : (
              <span className="whitespace-pre-wrap break-words">{c.text}</span>
            )}
          </div>
          {!editing && menu}
        </div>
        <div className={cn("flex items-center gap-1 mt-1 px-1", isMe ? "justify-end" : "justify-start")}>
          <span className="text-[10px] text-slate-400">{time}</span>
          {c.isEdited && !isDeleted && <span className="text-[10px] text-slate-400 italic">· edited</span>}
          {isMe && !isDeleted && <MessageStatusTicks readBy={c.readBy} deliveredTo={c.deliveredTo} currentUsername={username} />}
        </div>
      </div>
    </motion.div>
  );
}
