import type { LucideIcon } from "lucide-react";
import type { ColorName } from "@/components/crm/theme";

export interface CommentItem {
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

// Fields sent by realtimeHub over Pusher; each event carries a subset.
export interface RealtimePayload {
  username?: string;
  users?: string[];
  onlineUsers?: string[];
  noteId?: string;
  noteTitle?: string;
  sender?: string;
  text?: string;
  type?: string;
  createdAt?: string;
  assignedTo?: string[];
  createdBy?: string;
  comment?: CommentItem;
  commentId?: string;
  updatedAt?: string;
  content?: string;
  title?: string;
  fileType?: string;
  reload?: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  tags: string[];
  patientId?: string;
  isLocked?: boolean;
  pin?: string;
  isPinned?: boolean;
  categoryId?: string;
  assignedTo?: string[];
  createdBy?: string;
  isTrashed?: boolean;
  status?: string;
  comments?: CommentItem[];
}

export interface Category {
  id: string;
  name: string;
}

export interface WorkspaceUser {
  id: string;
  username: string;
}

/** Library views; any other filter value is a category id ("general" included). */
export type LibraryFilter = "all" | "pinned" | "locked" | "trash";
export const LIBRARY_FILTERS: LibraryFilter[] = ["all", "pinned", "locked", "trash"];

export const NOTE_STATUSES = ["Pending", "In Review", "Done"] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];

export type SortMode = "recent" | "title" | "unread";

export interface NoteAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  dividerBefore?: boolean;
}

export interface DeleteDialogState {
  noteIds: string[];
  title: string;
  subtitle: string;
  fromEditor?: boolean;
  permanent?: boolean;
}

export type { ColorName };
