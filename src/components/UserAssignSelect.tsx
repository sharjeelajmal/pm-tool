"use client";

import * as React from "react";
import { Check, Search, UserPlus, Users } from "lucide-react";
import { Avatar, Popover, cn } from "@/components/crm/ui";
import { PropertyPill } from "@/components/notes/PropertyPill";
import { useMediaQuery } from "@/components/notes/utils";

interface User {
  id: string;
  username: string;
}

interface UserAssignSelectProps {
  users: User[];
  selectedUsernames: string[];
  onChange: (usernames: string[]) => void;
  className?: string;
}

const isBusinessAccount = (u: string) => u.toLowerCase().trim() === "business";

export function UserAssignSelect({ users, selectedUsernames, onChange, className }: UserAssignSelectProps) {
  const [search, setSearch] = React.useState("");
  const finePointer = useMediaQuery("(pointer: fine)");

  const filteredUsers = users.filter((u) => !isBusinessAccount(u.username) && u.username.toLowerCase().includes(search.toLowerCase()));

  const validSelected = selectedUsernames.filter(
    (u) => !isBusinessAccount(u) && users.some((user) => user.username.toLowerCase().trim() === u.toLowerCase().trim())
  );

  const toggleUser = (username: string) => {
    if (selectedUsernames.includes(username)) {
      onChange(selectedUsernames.filter((u) => u !== username));
    } else {
      onChange([...selectedUsernames, username]);
    }
  };

  const showSearch = users.length > 6;

  return (
    <Popover
      width={264}
      className="p-0"
      trigger={(p) => (
        <button
          {...p}
          type="button"
          onClick={(e) => {
            setSearch("");
            p.onClick(e);
          }}
          aria-label="Assign users"
          className={cn("rounded-xl max-w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40", className)}
        >
          <PropertyPill
            icon={validSelected.length ? undefined : UserPlus}
            open={p["aria-expanded"]}
            leading={
              validSelected.length > 0 ? (
                <span className="flex items-center -ml-0.5">
                  {validSelected.slice(0, 3).map((u, i) => (
                    <Avatar key={u} name={u} size="xs" className={cn("ring-2 ring-white dark:ring-[#0F172A]", i > 0 && "-ml-1.5")} />
                  ))}
                </span>
              ) : undefined
            }
            value={validSelected.length === 0 ? "Unassigned" : validSelected.length === 1 ? validSelected[0] : `${validSelected.length} assigned`}
          />
        </button>
      )}
    >
      {() => (
        <div className="flex flex-col">
          <div className="px-3 pt-3 pb-2 flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Assign to</span>
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">{validSelected.length} selected</span>
          </div>
          {showSearch && (
            <div className="px-2 pb-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  autoFocus={finePointer}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search people…"
                  className="w-full h-9 pl-8 pr-2 text-base sm:text-xs rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                />
              </div>
            </div>
          )}
          <div className="max-h-64 overflow-y-auto px-1.5 pb-1.5 flex flex-col gap-0.5">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const isSelected = selectedUsernames.includes(user.username);
                return (
                  <button
                    key={user.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={isSelected}
                    onClick={() => toggleUser(user.username)}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-2 py-2 min-h-[44px] rounded-xl text-left text-[13px] font-semibold transition-colors cursor-pointer",
                      isSelected ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300" : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    )}
                  >
                    <Avatar name={user.username} size="sm" />
                    <span className="flex-1 truncate">{user.username}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "w-[18px] h-[18px] rounded-[6px] border-2 flex items-center justify-center shrink-0 transition-all duration-200",
                        isSelected ? "border-blue-600 bg-blue-600 text-white shadow-[0_4px_10px_-4px_rgba(37,99,235,0.8)]" : "border-slate-300 dark:border-white/20"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-6 flex flex-col items-center gap-2 text-center text-xs text-slate-400">
                <Users className="w-5 h-5 opacity-60" />
                {users.length === 0 ? "No team members yet" : "No people found"}
              </div>
            )}
          </div>
        </div>
      )}
    </Popover>
  );
}
