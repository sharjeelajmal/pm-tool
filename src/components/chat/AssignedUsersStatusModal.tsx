"use client";

import * as React from "react";
import { Building2, Crown, ShieldCheck, Users } from "lucide-react";
import { Avatar, Button, Modal, cn } from "@/components/crm/ui";

interface AssignedUsersStatusModalProps {
  open?: boolean;
  assignedTo: string[];
  createdBy?: string;
  currentUsername?: string;
  onlineUsers: string[];
  businessUsername?: string;
  onClose: () => void;
}

const norm = (value?: string) => (value || "").toLowerCase().trim();

function PresencePill({ online }: { online: boolean }) {
  return online ? (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold ring-1 ring-emerald-500/20">
      <span className="relative flex w-1.5 h-1.5">
        <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-60 motion-reduce:animate-none" />
        <span className="relative w-1.5 h-1.5 rounded-full bg-emerald-500" />
      </span>
      Online
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      Offline
    </span>
  );
}

function Tag({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={cn("inline-flex items-center gap-1 h-[18px] px-1.5 rounded-full text-[10px] font-bold", className)}>{children}</span>;
}

export function AssignedUsersStatusModal({
  open = true,
  assignedTo = [],
  createdBy,
  currentUsername,
  onlineUsers = [],
  businessUsername = "business",
  onClose,
}: AssignedUsersStatusModalProps) {
  const normCurrent = norm(currentUsername);
  const normBusiness = norm(businessUsername) || "business";
  const isOnline = (user: string) => onlineUsers.some((u) => u && norm(u) === norm(user));

  const isBusinessOnline = isOnline(normBusiness);
  const isMeBusiness = normCurrent === normBusiness;

  const members = React.useMemo(() => {
    const list = new Set<string>();
    assignedTo.forEach((u) => {
      if (u && norm(u) !== normBusiness) list.add(u.trim());
    });
    if (createdBy && norm(createdBy) !== normBusiness) list.add(createdBy.trim());
    return Array.from(list);
  }, [assignedTo, createdBy, normBusiness]);

  const total = 1 + members.length;
  const onlineCount = (isBusinessOnline ? 1 : 0) + members.filter(isOnline).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chat members"
      description={`${onlineCount} of ${total} online now`}
      icon={Users}
      size="sm"
      footer={<Button onClick={onClose}>Close</Button>}
    >
      <ul className="flex flex-col gap-2">
        {/* The business account is always part of every chat. */}
        <li className="flex items-center gap-3 p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 ring-1 ring-blue-200/60 dark:ring-blue-500/20">
          <span className="relative shrink-0">
            <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <Building2 className="w-[18px] h-[18px]" />
            </span>
            <span className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#0F172A]", isBusinessOnline ? "bg-emerald-500" : "bg-slate-400")} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[13px] font-bold text-slate-900 dark:text-white">Business account</span>
              {isMeBusiness && <Tag className="bg-blue-600 text-white">You</Tag>}
            </span>
            <span className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
              <span className="truncate">@{businessUsername}</span>
              <Tag className="bg-indigo-100/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 shrink-0">
                <ShieldCheck className="w-2.5 h-2.5" /> Always included
              </Tag>
            </span>
          </span>
          <PresencePill online={isBusinessOnline} />
        </li>

        {members.map((user) => {
          const isMe = norm(user) === normCurrent;
          const isCreator = !!createdBy && norm(user) === norm(createdBy);
          const online = isOnline(user);
          return (
            <li key={user} className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-white/[0.02] ring-1 ring-slate-200/70 dark:ring-white/[0.07]">
              <span className="relative shrink-0">
                <Avatar name={user} size="md" className="w-10 h-10" />
                <span className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#0F172A]", online ? "bg-emerald-500" : "bg-slate-400")} />
              </span>
              <span className="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">
                <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate max-w-full">{user}</span>
                {isMe && <Tag className="bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">You</Tag>}
                {isCreator && (
                  <Tag className="bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <Crown className="w-2.5 h-2.5" /> Creator
                  </Tag>
                )}
              </span>
              <PresencePill online={online} />
            </li>
          );
        })}

        {members.length === 0 && <li className="text-center text-xs text-slate-400 dark:text-slate-500 py-3">No one else is assigned to this note yet.</li>}
      </ul>
    </Modal>
  );
}
