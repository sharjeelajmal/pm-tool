"use client";

import * as React from "react";
import type { PresenceChannel } from "pusher-js";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { ArchiveRestore, CheckSquare, Copy, FolderOpen, NotebookPen, Pin, PinOff, Plus, Search, SquarePen, Trash2 } from "lucide-react";
import { getPusherClient } from "@/lib/pusherClient";
import { noteChannel, onlineChannel, userChannel } from "@/lib/realtimeChannels";
import { logout } from "@/actions/auth";
import {
  addCommentApi,
  createCategoryApi,
  deleteCategoryApi,
  deleteCommentApi,
  deleteNoteApi,
  editCommentApi,
  fetchCategoriesApi,
  fetchNotesApi,
  markCommentsAsReadApi,
  restoreNoteApi,
  saveNoteApi,
  togglePinApi,
  unlockNoteApi,
  updateCategoryApi,
} from "@/lib/notesApi";
import { AppShell, ChipTabs, logoutAndRedirect, type ChipTabItem, type MobileTab, type WorkspaceSession } from "@/components/shell";
import { FeedbackProvider, useFeedback } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { UserManagementModal } from "@/components/UserManagementModal";
import { MessageInfoModal } from "@/components/chat/MessageInfoModal";
import { TopNotificationBanner, type AssignedMessageNotification } from "@/components/chat/TopNotificationBanner";
import { AssignedUsersStatusModal } from "@/components/chat/AssignedUsersStatusModal";
import type { Category, CommentItem, DeleteDialogState, Note, NoteAction, RealtimePayload, SortMode, WorkspaceUser } from "./types";
import {
  TONE_SOFT,
  capitalize,
  categoryColor,
  categoryName,
  isDesktopViewport,
  isLibraryFilter,
  isPersistedId,
  noteStatus,
  noteTone,
  norm,
  stripHtml,
  unreadCountFor,
  useIsMac,
  useNow,
  useSticky,
} from "./utils";
import { NoteCard } from "./NoteCard";
import { NotesHome, type HomeStats } from "./NotesHome";
import { LIBRARY_ITEMS, ManageUsersButton, NotesMenu, NotesSidebar, type NavCounts } from "./NotesNav";
import { NoteEditor } from "./NoteEditor";
import { ChatPanel } from "./ChatPanel";
import { ActionSheet } from "./ActionSheet";
import { DeleteCategoryDialog, DeleteNotesDialog, LockSettingsDialog, PinPadDialog } from "./NoteDialogs";

const EMPTY: string[] = [];
const uniq = (values: string[]) => Array.from(new Set(values));
/** Client-only id for notes/comments that have not been saved yet (the API swaps it for a real id). */
const newTempId = () => `temp-${Date.now()}`;

type NoteMenuState = { noteId: string; mode: "context"; x: number; y: number } | { noteId: string; mode: "sheet" };

export function NotesApp({ session }: { session: WorkspaceSession }) {
  return (
    <MotionConfig reducedMotion="user">
      <FeedbackProvider>
        <NotesWorkspace session={session} />
      </FeedbackProvider>
    </MotionConfig>
  );
}

function NotesWorkspace({ session }: { session: WorkspaceSession }) {
  const { toast, confirm } = useFeedback();
  const portal = session.portal;
  const username = session.username;
  const isAdmin = session.isAdmin;
  const isBusiness = portal === "business";
  const isBusinessAdmin = isBusiness && isAdmin;
  const now = useNow();
  const isMac = useIsMac();

  /* ---------------------------------------------------------------- */
  /* State                                                            */
  /* ---------------------------------------------------------------- */

  const [notes, setNotes] = React.useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = React.useState<string>("");
  const activeNote = React.useMemo(() => notes.find((n) => n.id === activeNoteId), [notes, activeNoteId]);
  const [isEditing, setIsEditing] = React.useState<boolean>(false);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [sidebarFilter, setSidebarFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<string>("All");
  const [sortMode, setSortMode] = React.useState<SortMode>("recent");
  const [saveStatus, setSaveStatus] = React.useState<"idle" | "saving" | "saved">("idle");
  const [isDraftDirty, setIsDraftDirty] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [syncError, setSyncError] = React.useState<string>("");
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [usersList, setUsersList] = React.useState<WorkspaceUser[]>([]);
  const [categoryToDelete, setCategoryToDelete] = React.useState<{ id: string; name: string; noteCount: number } | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = React.useState<boolean>(false);
  const [isUserModalOpen, setIsUserModalOpen] = React.useState<boolean>(false);

  // Live collaboration on the open note (keyed by note so a switch never shows stale people).
  const [presence, setPresence] = React.useState<{ noteId: string; users: string[] }>({ noteId: "", users: [] });
  const [remoteTyping, setRemoteTyping] = React.useState<{ noteId: string; user: string } | null>(null);
  const [remoteUploading, setRemoteUploading] = React.useState<{ noteId: string; user: string } | null>(null);
  const [collaborativeUpdateKey, setCollaborativeUpdateKey] = React.useState<number>(0);
  const typingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const broadcastThrottleRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSentRef = React.useRef(0);

  // PIN lock screen
  const [pinModalOpen, setPinModalOpen] = React.useState<boolean>(false);
  const [pinTargetNoteId, setPinTargetNoteId] = React.useState<string>("");
  const [pinInputValue, setPinInputValue] = React.useState<string>("");
  const [pinError, setPinError] = React.useState<string>("");
  const [isVerifyingPin, setIsVerifyingPin] = React.useState<boolean>(false);

  // PIN configuration inside the editor
  const [lockSettingsOpen, setLockSettingsOpen] = React.useState<boolean>(false);
  const [newPinValue, setNewPinValue] = React.useState<string>("");
  const [lockSettingsError, setLockSettingsError] = React.useState<string>("");

  // Selection
  const [selectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedNoteIds, setSelectedNoteIds] = React.useState<Set<string>>(() => new Set());

  // Chat
  const [showChatPanel, setShowChatPanel] = React.useState<boolean>(false);
  const [chatInput, setChatInput] = React.useState<string>("");
  const [isSendingComment, setIsSendingComment] = React.useState<boolean>(false);
  const [selectedMessageInfoId, setSelectedMessageInfoId] = React.useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = React.useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = React.useState<string>("");
  const [isSubmittingEdit, setIsSubmittingEdit] = React.useState<boolean>(false);
  const [isRecording, setIsRecording] = React.useState<boolean>(false);
  const [activeNotification, setActiveNotification] = React.useState<AssignedMessageNotification | null>(null);
  const [onlineUsers, setOnlineUsers] = React.useState<string[]>([]);
  const [showAssignedMembersModal, setShowAssignedMembersModal] = React.useState<boolean>(false);

  // Delete dialog & card menus
  const [deleteDialog, setDeleteDialog] = React.useState<DeleteDialogState | null>(null);
  const [isDeleting, setIsDeleting] = React.useState<boolean>(false);
  const [noteMenu, setNoteMenu] = React.useState<NoteMenuState | null>(null);

  /* ---------------------------------------------------------------- */
  /* Refs (mirrors of state for realtime handlers & history)          */
  /* ---------------------------------------------------------------- */

  const showChatPanelRef = React.useRef(false);
  const chatScrollRef = React.useRef<HTMLDivElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const desktopSearchRef = React.useRef<HTMLInputElement | null>(null);
  const pendingSwitchNoteIdRef = React.useRef<string | null>(null);
  const isEditingRef = React.useRef(false);
  const isDraftDirtyRef = React.useRef(false);
  const activeNoteIdRef = React.useRef("");
  const editorHistoryPushedRef = React.useRef(false);
  const skipPopStateCloseRef = React.useRef(false);
  const notesRef = React.useRef<Note[]>([]);
  const fetchIdRef = React.useRef(0);
  const initialNoteParamRef = React.useRef<string | null>(null);
  const handleSaveRef = React.useRef<() => void>(() => {});

  React.useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);
  React.useEffect(() => {
    isDraftDirtyRef.current = isDraftDirty;
  }, [isDraftDirty]);
  React.useEffect(() => {
    activeNoteIdRef.current = activeNoteId;
  }, [activeNoteId]);
  React.useEffect(() => {
    notesRef.current = notes;
  }, [notes]);
  React.useEffect(() => {
    showChatPanelRef.current = showChatPanel;
  }, [showChatPanel]);

  const collaborators = isEditing && presence.noteId === activeNoteId ? presence.users : EMPTY;
  const remoteTypingUser = isEditing && remoteTyping?.noteId === activeNoteId ? remoteTyping.user : null;
  const remoteUploadingUser = isEditing && remoteUploading?.noteId === activeNoteId ? remoteUploading.user : null;

  const activeMessageInfoComment = React.useMemo(() => {
    if (!selectedMessageInfoId) return null;
    const own = activeNote?.comments?.find((c) => c.id === selectedMessageInfoId);
    if (own) return own;
    for (const n of notes) {
      const found = (n.comments || []).find((c) => c.id === selectedMessageInfoId);
      if (found) return found;
    }
    return null;
  }, [selectedMessageInfoId, activeNote?.comments, notes]);

  /* ---------------------------------------------------------------- */
  /* Chat scrolling & read receipts                                   */
  /* ---------------------------------------------------------------- */

  const scrollToBottom = React.useCallback((instant = true) => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    messagesEndRef.current?.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "end" });
  }, []);

  const applyLocalRead = React.useCallback(
    (noteId: string) => {
      const me = username.trim();
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId && n.comments
            ? {
                ...n,
                comments: n.comments.map((c) => ({
                  ...c,
                  readBy: uniq([...(c.readBy || []), me]),
                  deliveredTo: uniq([...(c.deliveredTo || []), me]),
                })),
              }
            : n
        )
      );
    },
    [username]
  );

  const activeCommentCount = activeNote?.comments?.length ?? 0;
  const activeUnread = activeNote ? unreadCountFor(activeNote, username) : 0;

  // Keep the open chat scrolled to the newest message (panel/sheet animate in, so retry a few times).
  React.useEffect(() => {
    if (!showChatPanel || !activeNoteId) return;
    scrollToBottom(true);
    const frameId = requestAnimationFrame(() => scrollToBottom(true));
    const timers = [50, 150, 320, 500].map((ms) => setTimeout(() => scrollToBottom(true), ms));
    return () => {
      cancelAnimationFrame(frameId);
      timers.forEach(clearTimeout);
    };
  }, [showChatPanel, activeNoteId, activeCommentCount, scrollToBottom]);

  // While the chat is visible, everything that arrives is read.
  React.useEffect(() => {
    if (!isBusiness || !isEditing || !showChatPanel || !activeNoteId || activeUnread === 0) return;
    const noteId = activeNoteId;
    if (isPersistedId(noteId)) void markCommentsAsReadApi(noteId);
    queueMicrotask(() => applyLocalRead(noteId));
  }, [isBusiness, isEditing, showChatPanel, activeNoteId, activeUnread, applyLocalRead]);

  /* ---------------------------------------------------------------- */
  /* Workspace realtime (presence, assigned messages, receipts)       */
  /* ---------------------------------------------------------------- */

  React.useEffect(() => {
    if (!username || !portal) return;
    const pusher = getPusherClient();
    if (!pusher) return;

    const online = pusher.subscribe(onlineChannel(portal)) as PresenceChannel;
    const personal = pusher.subscribe(userChannel(username));
    const channels = [online, personal];
    const bindUserEvent = (event: string, handler: (data: RealtimePayload) => void) => channels.forEach((channel) => channel.bind(event, handler));

    // The online list is the presence channel's member list.
    const syncOnlineUsers = () => {
      const users: string[] = [];
      online.members.each((member: { id: string }) => users.push(member.id));
      setOnlineUsers(users);
    };
    online.bind("pusher:subscription_succeeded", syncOnlineUsers);
    online.bind("pusher:member_added", syncOnlineUsers);
    online.bind("pusher:member_removed", syncOnlineUsers);

    bindUserEvent("global_presence", (data) => {
      if (Array.isArray(data.onlineUsers)) setOnlineUsers(data.onlineUsers);
    });

    bindUserEvent("assigned_note_message", (data) => {
      try {
        if (!data || !data.noteId) return;
        const currentUsername = norm(username);
        const sender = norm(data.sender);
        // 1. Skip self-messages
        if (sender && currentUsername && sender === currentUsername) return;

        const isBusinessAccount = !!isAdmin || currentUsername === "business";
        const assignedList: string[] = Array.isArray(data.assignedTo) ? data.assignedTo : [];
        const isAssigned = assignedList.some((u) => u && norm(u) === currentUsername);
        const isCreator = !!(data.createdBy && norm(data.createdBy) === currentUsername);
        // Members only get notes they are assigned to (or created); the business admin sees all.
        if (!(isBusinessAccount || isAssigned || isCreator)) return;

        // 2. Add the comment so unread badges update immediately.
        const comment = data.comment;
        if (comment) {
          setNotes((prev) =>
            prev.map((n) => {
              if (n.id !== data.noteId) return n;
              const comments = n.comments || [];
              if (comments.some((c) => c.id === comment.id)) return n;
              return { ...n, comments: [...comments, comment] };
            })
          );
        }

        // Already looking at this chat: it gets marked read, no banner.
        if (isEditingRef.current && activeNoteIdRef.current === data.noteId && showChatPanelRef.current) return;

        setActiveNotification({
          id: "notif-" + Date.now(),
          noteId: data.noteId,
          noteTitle: data.noteTitle || "Untitled Note",
          sender: data.sender || "Colleague",
          text: data.text || "New message",
          type: data.type,
          createdAt: data.createdAt || new Date().toISOString(),
        });
      } catch (err) {
        console.error("Error in assigned_note_message handler:", err);
      }
    });

    bindUserEvent("comments_read_global", (data) => {
      if (!data || !data.noteId || !data.username) return;
      const reader = data.username;
      setNotes((prev) =>
        prev.map((n) =>
          n.id === data.noteId
            ? {
                ...n,
                comments: (n.comments || []).map((c) => ({
                  ...c,
                  readBy: uniq([...(c.readBy || []), reader]),
                  deliveredTo: uniq([...(c.deliveredTo || []), reader]),
                })),
              }
            : n
        )
      );
    });

    bindUserEvent("user_deleted", (data) => {
      if (!data || !data.username) return;
      const deletedUser = norm(data.username);
      setUsersList((prev) => prev.filter((u) => norm(u.username) !== deletedUser));
      setNotes((prev) => prev.map((n) => ({ ...n, assignedTo: (n.assignedTo || []).filter((u) => u && norm(u) !== deletedUser) })));
    });

    return () => {
      channels.forEach((channel) => {
        channel.unbind_all();
        pusher.unsubscribe(channel.name);
      });
    };
  }, [username, isAdmin, portal]);

  /* ---------------------------------------------------------------- */
  /* Server sync                                                      */
  /* ---------------------------------------------------------------- */

  const reloadFromServer = React.useCallback(async () => {
    let result: Awaited<ReturnType<typeof fetchNotesApi>>;
    let categoriesResult: Awaited<ReturnType<typeof fetchCategoriesApi>> | null = null;
    try {
      [result, categoriesResult] = await Promise.all([fetchNotesApi(), fetchCategoriesApi()]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not reach the server";
      setSyncError(message);
      return { success: false, notes: [], error: message } as Awaited<ReturnType<typeof fetchNotesApi>>;
    }

    if (!result.success) {
      setSyncError(result.error || "Could not load notes from database");
      console.error("Failed to load notes from DB:", result.error);
      return result;
    }

    if (categoriesResult?.success) setCategories(categoriesResult.categories);
    setSyncError("");

    if (isBusiness) {
      try {
        const usersRes = await fetch("/api/users");
        const usersData = await usersRes.json();
        if (usersData.success) setUsersList(usersData.users);
      } catch {
        // Assignee pickers keep the last list.
      }
    }

    setNotes((prev) => {
      const mergeComments = (serverComments: CommentItem[] = [], localComments: CommentItem[] = []) => {
        const map = new Map<string, CommentItem>();
        serverComments.forEach((c) => map.set(c.id, c));
        localComments.forEach((c) => {
          const existing = map.get(c.id);
          if (!existing) {
            map.set(c.id, c);
          } else {
            map.set(c.id, {
              ...existing,
              readBy: uniq([...(existing.readBy || []), ...(c.readBy || [])]),
              deliveredTo: uniq([...(existing.deliveredTo || []), ...(c.deliveredTo || [])]),
            });
          }
        });
        return Array.from(map.values()).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      };

      const editingId = activeNoteIdRef.current;
      const localDraft = isEditingRef.current && editingId ? prev.find((n) => n.id === editingId) : null;

      const mergedFromServer: Note[] = result.notes.map((serverNote) => {
        const local = prev.find((n) => n.id === serverNote.id);
        const mergedComments = mergeComments(serverNote.comments || [], local?.comments || []);
        if (localDraft && serverNote.id === editingId) {
          return {
            ...serverNote,
            title: localDraft.title,
            content: localDraft.content,
            tags: localDraft.tags,
            patientId: localDraft.patientId,
            categoryId: localDraft.categoryId,
            pin: localDraft.pin,
            isPinned: localDraft.isPinned,
            assignedTo: localDraft.assignedTo,
            createdBy: serverNote.createdBy || localDraft.createdBy,
            comments: mergedComments,
            updatedAt: localDraft.updatedAt,
          };
        }
        return { ...serverNote, comments: mergedComments };
      });

      if (localDraft && !result.notes.some((n) => n.id === editingId)) return [localDraft, ...mergedFromServer];
      return mergedFromServer;
    });

    return result;
  }, [isBusiness]);

  /* ---------------------------------------------------------------- */
  /* Editor open / close + browser history                            */
  /* ---------------------------------------------------------------- */

  const closeEditorWithoutHistory = React.useCallback(() => {
    const editingId = activeNoteIdRef.current;
    setIsEditing(false);
    setIsDraftDirty(false);
    setLockSettingsOpen(false);
    setActiveNoteId("");
    setShowChatPanel(false);
    setSelectedMessageInfoId(null);
    setIsRecording(false);
    if (editingId) {
      setNotes((prev) => {
        const note = prev.find((n) => n.id === editingId);
        if (!note?.pin) return prev;
        return prev.map((n) => (n.id === editingId ? { ...n, content: "", patientId: "" } : n));
      });
    }
  }, []);

  const closeEditor = React.useCallback(() => {
    closeEditorWithoutHistory();
    if (editorHistoryPushedRef.current) {
      skipPopStateCloseRef.current = true;
      editorHistoryPushedRef.current = false;
      window.history.back();
    }
  }, [closeEditorWithoutHistory]);

  const openEditor = React.useCallback(
    (noteId: string, opts?: { chat?: boolean }) => {
      setActiveNoteId(noteId);
      setIsEditing(true);
      // Desktop shows the chat beside the editor; on phones it is a full-screen sheet opened on demand.
      const chatVisible = opts?.chat ?? isDesktopViewport();
      setShowChatPanel(chatVisible);
      if (!editorHistoryPushedRef.current) {
        window.history.pushState({ pronotesEditor: true, noteId }, "", `/?note=${noteId}`);
        editorHistoryPushedRef.current = true;
      } else {
        window.history.replaceState({ pronotesEditor: true, noteId }, "", `/?note=${noteId}`);
      }
      // Messages count as read only once the chat is actually on screen.
      if (isBusiness && chatVisible) {
        if (isPersistedId(noteId)) void markCommentsAsReadApi(noteId);
        applyLocalRead(noteId);
      }
    },
    [isBusiness, applyLocalRead]
  );

  const applySavedNoteToState = React.useCallback((oldId: string, savedNote: Note) => {
    setNotes((prev) => {
      const local = prev.find((n) => n.id === oldId);
      const merged: Note = {
        ...savedNote,
        title: local?.title ?? savedNote.title,
        content: local?.content || savedNote.content,
        patientId: local?.patientId || savedNote.patientId,
        tags: local?.tags ?? savedNote.tags,
        pin: local?.pin ?? savedNote.pin,
        categoryId: local?.categoryId ?? savedNote.categoryId,
        isLocked: local?.isLocked ?? savedNote.isLocked,
        isPinned: local?.isPinned ?? savedNote.isPinned,
        assignedTo: local?.assignedTo ?? savedNote.assignedTo,
        createdBy: local?.createdBy ?? savedNote.createdBy,
        isTrashed: local?.isTrashed ?? savedNote.isTrashed,
        status: local?.status ?? savedNote.status,
        updatedAt: local?.updatedAt ?? savedNote.updatedAt,
      };
      return [merged, ...prev.filter((n) => n.id !== oldId && n.id !== merged.id)];
    });

    if (activeNoteIdRef.current === oldId) {
      setActiveNoteId(savedNote.id);
      if (editorHistoryPushedRef.current) {
        window.history.replaceState({ pronotesEditor: true, noteId: savedNote.id }, "", `/?note=${savedNote.id}`);
      }
    }
  }, []);

  const maskNoteContent = React.useCallback((noteId: string) => {
    setNotes((prev) => {
      const note = prev.find((n) => n.id === noteId);
      if (!note?.pin) return prev;
      return prev.map((n) => (n.id === noteId ? { ...n, content: "", patientId: "" } : n));
    });
  }, []);

  const requestPin = React.useCallback((noteId: string, pendingSwitch: boolean) => {
    pendingSwitchNoteIdRef.current = pendingSwitch ? noteId : null;
    setPinTargetNoteId(noteId);
    setPinInputValue("");
    setPinError("");
    setPinModalOpen(true);
  }, []);

  // Seed a home history entry so the browser back button closes the editor instead of leaving the app.
  React.useEffect(() => {
    const deepLinkNote = new URLSearchParams(window.location.search).get("note");
    // Remember a shared /?note=<id> link so it opens once notes have loaded (the URL is reset to "/" below).
    if (deepLinkNote) initialNoteParamRef.current = deepLinkNote;
    const state = window.history.state;
    if (deepLinkNote || (!state?.pronotesHome && !state?.pronotesEditor)) {
      window.history.replaceState({ pronotesHome: true }, "", "/");
    }

    const onPopState = () => {
      if (skipPopStateCloseRef.current) {
        skipPopStateCloseRef.current = false;
        return;
      }
      if (isEditingRef.current) {
        editorHistoryPushedRef.current = false;
        closeEditorWithoutHistory();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [closeEditorWithoutHistory]);

  // Poll for chat updates while the chat is open.
  React.useEffect(() => {
    if (!showChatPanel || !activeNoteId || !isBusiness) return;
    const intervalId = setInterval(() => void reloadFromServer(), 30000);
    return () => clearInterval(intervalId);
  }, [showChatPanel, activeNoteId, isBusiness, reloadFromServer]);

  // Always load fresh from MongoDB — no local cache.
  React.useEffect(() => {
    const fetchId = ++fetchIdRef.current;
    async function loadNotes() {
      try {
        if (fetchId !== fetchIdRef.current) return;
        const result = await reloadFromServer();
        if (result.success && result.notes.length > 0) {
          const urlNoteId = initialNoteParamRef.current;
          initialNoteParamRef.current = null;
          const target = urlNoteId ? result.notes.find((n) => n.id === urlNoteId) : undefined;
          if (target) {
            if (target.pin && !target.content) requestPin(target.id, false);
            else openEditor(target.id);
          } else {
            setActiveNoteId((prev) => prev || result.notes[0].id);
          }
        }
      } finally {
        if (fetchId === fetchIdRef.current) setIsLoading(false);
      }
    }
    void loadNotes();
  }, [reloadFromServer, openEditor, requestPin]);

  // Keep in sync: refresh every 60s + when the tab becomes visible.
  React.useEffect(() => {
    const refreshNotes = () => {
      if (document.visibilityState !== "visible") return;
      void reloadFromServer();
    };
    const interval = window.setInterval(refreshNotes, 60000);
    document.addEventListener("visibilitychange", refreshNotes);
    window.addEventListener("focus", refreshNotes);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshNotes);
      window.removeEventListener("focus", refreshNotes);
    };
  }, [reloadFromServer]);

  // Debounced autosave.
  React.useEffect(() => {
    if (!isDraftDirty || !activeNote) return;
    const note = activeNote;
    const timer = setTimeout(async () => {
      try {
        const response = await saveNoteApi(note.id, {
          title: note.title,
          content: note.content,
          tags: note.tags,
          patientId: note.patientId,
          categoryId: note.categoryId,
          pin: note.pin || "",
          isPinned: note.isPinned ?? false,
          assignedTo: note.assignedTo || [],
          status: note.status || "Pending",
        });
        if (response.success && response.note) {
          setSaveStatus("saved");
          setIsDraftDirty(false);
          applySavedNoteToState(note.id, response.note);
          await reloadFromServer();
          setTimeout(() => setSaveStatus("idle"), 1500);
        } else {
          setSaveStatus("idle");
          toast(response.error || "Couldn't save your changes", "error");
        }
      } catch (error) {
        console.error("Autosave error:", error);
        setSaveStatus("idle");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeNote, isDraftDirty, reloadFromServer, applySavedNoteToState, toast]);

  /* ---------------------------------------------------------------- */
  /* Opening notes & PIN                                              */
  /* ---------------------------------------------------------------- */

  const toggleNoteSelection = (noteId: string) => {
    setSelectedNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(noteId)) next.delete(noteId);
      else next.add(noteId);
      return next;
    });
  };

  // Locked notes arrive without content until their PIN is entered.
  const openNote = (note: Note) => {
    if (note.pin && !note.content) requestPin(note.id, false);
    else openEditor(note.id);
  };

  const handleNoteCardClick = (note: Note) => {
    if (selectionMode) toggleNoteSelection(note.id);
    else openNote(note);
  };

  const closePinModal = React.useCallback(() => {
    pendingSwitchNoteIdRef.current = null;
    setPinModalOpen(false);
    setPinInputValue("");
    setPinError("");
  }, []);

  const handlePinBackspace = React.useCallback(() => setPinInputValue((prev) => prev.slice(0, -1)), []);

  const handlePinDigitPress = async (digit: string) => {
    if (isVerifyingPin || pinInputValue.length >= 4) return;
    const nextVal = pinInputValue + digit;
    setPinInputValue(nextVal);
    setPinError("");
    if (nextVal.length !== 4) return;

    setIsVerifyingPin(true);
    try {
      const response = await unlockNoteApi(pinTargetNoteId, nextVal);
      if (response.success && response.note) {
        const unlocked = response.note;
        setNotes((prev) =>
          prev.map((note) =>
            note.id === pinTargetNoteId ? { ...note, content: unlocked.content, patientId: unlocked.patientId, pin: unlocked.pin, isLocked: true } : note
          )
        );
        setPinModalOpen(false);
        setPinInputValue("");
        const pendingId = pendingSwitchNoteIdRef.current;
        pendingSwitchNoteIdRef.current = null;
        openEditor(pendingId || pinTargetNoteId);
      } else {
        setPinError(response.error || "Incorrect PIN");
        setPinInputValue("");
      }
    } catch (err) {
      console.error("PIN check failed:", err);
      setPinError("Connection error");
      setPinInputValue("");
    } finally {
      setIsVerifyingPin(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /* Live collaboration on the open note                              */
  /* ---------------------------------------------------------------- */

  const broadcastContent = React.useCallback(
    (content?: string, title?: string) => {
      if (!activeNoteId) return;
      if (broadcastThrottleRef.current) clearTimeout(broadcastThrottleRef.current);
      broadcastThrottleRef.current = setTimeout(() => {
        fetch(`/api/notes/${encodeURIComponent(activeNoteId)}/collaborate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "content_update", content, title }),
        }).catch(() => {});
      }, 250);
    },
    [activeNoteId]
  );

  const broadcastTyping = React.useCallback(() => {
    if (!activeNoteId) return;
    // Listeners keep "typing" visible for 2.5s, so one ping every 1.5s is enough (not one per keystroke).
    const t = Date.now();
    if (t - lastTypingSentRef.current < 1500) return;
    lastTypingSentRef.current = t;
    fetch(`/api/notes/${encodeURIComponent(activeNoteId)}/collaborate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "typing" }),
    }).catch(() => {});
  }, [activeNoteId]);

  const handleUploadStatusChange = React.useCallback(
    (isUploadingMedia: boolean, fileType?: string) => {
      if (!activeNoteId || !isUploadingMedia) return;
      fetch(`/api/notes/${encodeURIComponent(activeNoteId)}/collaborate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "uploading", fileType }),
      }).catch(() => {});
    },
    [activeNoteId]
  );

  React.useEffect(() => {
    if (!isEditing || !activeNoteId) return;
    const pusher = getPusherClient();
    if (!pusher) return;

    const noteId = activeNoteId;
    const channel = pusher.subscribe(noteChannel(noteId)) as PresenceChannel;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;

    // Collaborators are the presence channel's members, minus me.
    const syncCollaborators = () => {
      const others: string[] = [];
      channel.members.each((member: { id: string }) => {
        if (member.id !== username) others.push(member.id);
      });
      setPresence({ noteId, users: others });
    };
    channel.bind("pusher:subscription_succeeded", syncCollaborators);
    channel.bind("pusher:member_added", syncCollaborators);
    channel.bind("pusher:member_removed", syncCollaborators);

    const applyRemoteContent = (content?: string, title?: string) => {
      setNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? { ...note, content: content !== undefined ? content : note.content, title: title !== undefined ? title : note.title, updatedAt: "Just now" }
            : note
        )
      );
      setCollaborativeUpdateKey((k) => k + 1);
    };

    // Notes too big for one Pusher event arrive as a "reload" ping; fetch the saved copy once the writer pauses.
    const reloadRemoteContent = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async () => {
        const result = await fetchNotesApi();
        const fresh = result.success ? result.notes?.find((n) => n.id === noteId) : undefined;
        if (fresh && !disposed) applyRemoteContent(fresh.content, fresh.title);
      }, 600);
    };

    channel.bind("presence", (data: RealtimePayload) => {
      if (data.users && Array.isArray(data.users)) setPresence({ noteId, users: data.users.filter((u) => u !== username) });
    });

    channel.bind("typing", (data: RealtimePayload) => {
      if (data.username && data.username !== username) {
        setRemoteTyping({ noteId, user: data.username });
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setRemoteTyping(null), 2500);
      }
    });

    channel.bind("uploading", (data: RealtimePayload) => {
      if (data.username && data.username !== username) {
        setRemoteUploading({ noteId, user: data.username });
        if (uploadingTimeoutRef.current) clearTimeout(uploadingTimeoutRef.current);
        uploadingTimeoutRef.current = setTimeout(() => setRemoteUploading(null), 4000);
      }
    });

    channel.bind("content_update", (data: RealtimePayload) => {
      if (data.username && data.username !== username) {
        if (data.reload) reloadRemoteContent();
        else applyRemoteContent(data.content, data.title);
      }
    });

    channel.bind("comment_added", (data: RealtimePayload) => {
      const comment = data.comment;
      if (!comment || comment.username === username) return;
      setNotes((prev) =>
        prev.map((note) => {
          if (note.id !== noteId) return note;
          const current = note.comments || [];
          if (current.some((c) => c.id === comment.id)) return note;
          return { ...note, comments: [...current, comment] };
        })
      );
      // Read receipts for a visible chat are sent by the read effect.
      if (showChatPanelRef.current) setTimeout(() => scrollToBottom(false), 30);
    });

    channel.bind("comment_edited", (data: RealtimePayload) => {
      if (!data.commentId) return;
      setNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? {
                ...note,
                comments: (note.comments || []).map((c) => (c.id === data.commentId ? { ...c, text: data.text ?? c.text, isEdited: true, updatedAt: data.updatedAt } : c)),
              }
            : note
        )
      );
    });

    channel.bind("comment_deleted", (data: RealtimePayload) => {
      if (!data.commentId) return;
      setNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? {
                ...note,
                comments: (note.comments || []).map((c) =>
                  c.id === data.commentId ? { ...c, text: data.text ?? c.text, isDeleted: true, mediaData: "", updatedAt: data.updatedAt } : c
                ),
              }
            : note
        )
      );
    });

    channel.bind("comments_read", (data: RealtimePayload) => {
      const reader = data.username;
      if (!reader) return;
      setNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? {
                ...note,
                comments: (note.comments || []).map((c) => ({
                  ...c,
                  readBy: uniq([...(c.readBy || []), reader]),
                  deliveredTo: uniq([...(c.deliveredTo || []), reader]),
                })),
              }
            : note
        )
      );
    });

    return () => {
      disposed = true;
      if (reloadTimer) clearTimeout(reloadTimer);
      channel.unbind_all();
      pusher.unsubscribe(channel.name);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (uploadingTimeoutRef.current) clearTimeout(uploadingTimeoutRef.current);
    };
  }, [isEditing, activeNoteId, username, scrollToBottom]);

  /* ---------------------------------------------------------------- */
  /* Categories                                                       */
  /* ---------------------------------------------------------------- */

  const handleCreateCategory = async (name: string) => {
    try {
      const res = await createCategoryApi(name.trim());
      if (res.success && res.category) {
        setCategories((prev) => [...prev, res.category!]);
        return true;
      }
      toast(res.error || "Couldn't create the category", "error");
    } catch (err) {
      console.error("Failed to create category:", err);
      toast("Couldn't create the category", "error");
    }
    return false;
  };

  const handleRenameCategory = async (categoryId: string, name: string) => {
    if (!name.trim()) return;
    try {
      const res = await updateCategoryApi(categoryId, name.trim());
      if (res.success && res.category) {
        setCategories((prev) => prev.map((c) => (c.id === categoryId ? { ...c, name: res.category!.name } : c)));
      } else {
        toast(res.error || "Couldn't rename the category", "error");
      }
    } catch (err) {
      console.error("Failed to update category name:", err);
      toast("Couldn't rename the category", "error");
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const target = categoryToDelete;
    setIsDeletingCategory(true);
    try {
      const res = await deleteCategoryApi(target.id);
      if (res.success) {
        setCategories((prev) => prev.filter((c) => c.id !== target.id));
        setNotes((prev) => prev.filter((n) => n.categoryId !== target.id));
        if (sidebarFilter === target.id) setSidebarFilter("all");
        if (activeNote && activeNote.categoryId === target.id) {
          if (isEditingRef.current) closeEditor();
          else setActiveNoteId("");
        }
        toast(`Deleted “${target.name}”`);
      } else {
        toast(res.error || "Couldn't delete the category", "error");
      }
    } catch (err) {
      console.error("Failed to delete category:", err);
      toast("Couldn't delete the category", "error");
    } finally {
      setIsDeletingCategory(false);
      setCategoryToDelete(null);
    }
  };

  /* ---------------------------------------------------------------- */
  /* Editing the open note                                            */
  /* ---------------------------------------------------------------- */

  const markDirty = () => {
    setIsDraftDirty(true);
    setSaveStatus("saving");
  };

  const updateActiveNote = (patch: Partial<Note>) => {
    setNotes((prev) => prev.map((note) => (note.id === activeNoteId ? { ...note, ...patch, updatedAt: "Just now" } : note)));
    markDirty();
  };

  const handleContentChange = (content: string) => {
    if (!activeNote) return;
    const isEmptyHtml = !content || content === "<p></p>" || content === "<p><br></p>" || content === '<p><br class="ProseMirror-trailingBreak"></p>';
    if (isEmptyHtml && !activeNote.content) return;
    updateActiveNote({ content });
    broadcastTyping();
    broadcastContent(content, undefined);
  };

  const handleTitleChange = (title: string) => {
    if (!activeNote) return;
    updateActiveNote({ title });
    broadcastContent(undefined, title);
  };

  const handlePatientIdChange = (patientId: string) => activeNote && updateActiveNote({ patientId });
  const handleCategoryIdChange = (categoryId: string) => activeNote && updateActiveNote({ categoryId });
  const handleAssignedToChange = (assignedTo: string[]) => activeNote && updateActiveNote({ assignedTo });
  const handleStatusChange = (status: string) => activeNote && updateActiveNote({ status });

  // Save immediately (manual save / Ctrl+S).
  const handleSave = async () => {
    if (!activeNote) return;
    setSaveStatus("saving");
    try {
      const response = await saveNoteApi(activeNote.id, {
        title: activeNote.title,
        content: activeNote.content,
        tags: activeNote.tags,
        patientId: activeNote.patientId,
        categoryId: activeNote.categoryId,
        pin: activeNote.pin || "",
        isPinned: activeNote.isPinned ?? false,
        assignedTo: activeNote.assignedTo || [],
        status: activeNote.status || "Pending",
      });
      if (response.success && response.note) {
        setSaveStatus("saved");
        setIsDraftDirty(false);
        applySavedNoteToState(activeNote.id, response.note);
        await reloadFromServer();
        setTimeout(() => setSaveStatus("idle"), 1500);
      } else {
        setSaveStatus("idle");
        toast(response.error || "Couldn't save the note", "error");
      }
    } catch (error) {
      console.error("Save error:", error);
      setSaveStatus("idle");
      toast("Couldn't save the note", "error");
    }
  };

  React.useEffect(() => {
    handleSaveRef.current = () => void handleSave();
  });

  /* ---------------------------------------------------------------- */
  /* Chat                                                             */
  /* ---------------------------------------------------------------- */

  const submitMediaComment = async (text: string, type: string = "text", mediaData?: string) => {
    if (!activeNote || (type === "text" && !text.trim())) return;
    const noteId = activeNote.id;
    const commentText = type === "text" ? text.trim() : text;
    if (type === "text") setChatInput("");
    setIsSendingComment(true);

    const tempId = newTempId();
    const tempComment: CommentItem = {
      id: tempId,
      username: username || "You",
      text: commentText,
      type,
      mediaData,
      createdAt: new Date().toISOString(),
      readBy: [username || "You"],
      deliveredTo: [username || "You"],
      isEdited: false,
      isDeleted: false,
    };
    setNotes((prev) => prev.map((note) => (note.id === noteId ? { ...note, comments: [...(note.comments || []), tempComment] } : note)));
    setTimeout(() => scrollToBottom(false), 20);

    try {
      const res = await addCommentApi(noteId, commentText, type, mediaData);
      if (res.success && res.comment) {
        setNotes((prev) =>
          prev.map((note) => (note.id === noteId ? { ...note, comments: (note.comments || []).map((c) => (c.id === tempId ? { ...c, ...res.comment } : c)) } : note))
        );
      } else if (!res.success) {
        toast(res.error || "Message not sent", "error");
      }
    } catch (err) {
      console.error("Failed to send comment:", err);
      toast("Message not sent", "error");
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleSendComment = () => void submitMediaComment(chatInput, "text");

  const handleStartEditComment = (comment: CommentItem) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
  };

  const handleSaveEditComment = async (commentId: string) => {
    if (!activeNoteId || !editingCommentText.trim()) return;
    const noteId = activeNoteId;
    setIsSubmittingEdit(true);
    try {
      const res = await editCommentApi(noteId, commentId, editingCommentText.trim());
      if (res.success) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  comments: (n.comments || []).map((c) =>
                    c.id === commentId ? { ...c, text: res.text || editingCommentText.trim(), isEdited: true, updatedAt: res.updatedAt || new Date().toISOString() } : c
                  ),
                }
              : n
          )
        );
        setEditingCommentId(null);
        setEditingCommentText("");
      } else {
        toast(res.error || "Failed to edit message", "error");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to edit message", "error");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!activeNoteId) return;
    const noteId = activeNoteId;
    const ok = await confirm({
      title: "Delete this message?",
      message: "Everyone in the chat will see “This message was deleted”.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await deleteCommentApi(noteId, commentId);
      if (res.success) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  comments: (n.comments || []).map((c) =>
                    c.id === commentId ? { ...c, text: "This message was deleted", isDeleted: true, mediaData: "", updatedAt: res.updatedAt || new Date().toISOString() } : c
                  ),
                }
              : n
          )
        );
      } else {
        toast(res.error || "Failed to delete message", "error");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete message", "error");
    }
  };

  const uploadFile = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) throw new Error("Upload failed");
    const data = await res.json();
    if (!data.url) throw new Error("No URL returned from upload");
    return data.url as string;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsSendingComment(true);
    try {
      const url = await uploadFile(file);
      await submitMediaComment("Image", "image", url);
    } catch (err) {
      console.error("Failed to upload image:", err);
      toast("Failed to upload image. Please try again.", "error");
      setIsSendingComment(false);
    }
  };

  const handleVoiceFinish = async (audioBlob: Blob) => {
    setIsRecording(false);
    setIsSendingComment(true);
    try {
      const audioFile = new File([audioBlob], `voice-note-${Date.now()}.webm`, { type: audioBlob.type || "audio/webm" });
      const url = await uploadFile(audioFile);
      await submitMediaComment("Voice Note", "audio", url);
    } catch (err) {
      console.error("Failed to upload voice note:", err);
      toast("Failed to upload voice note. Please try again.", "error");
    } finally {
      setIsSendingComment(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /* Notes: create, lock, delete, duplicate, pin                      */
  /* ---------------------------------------------------------------- */

  const handleCreateNote = () => {
    const tempId = newTempId();
    const defaultCategoryId = ["all", "pinned", "locked", "trash", "general"].includes(sidebarFilter) ? "general" : sidebarFilter;
    const newNote: Note = {
      id: tempId,
      title: "New Note",
      content: "",
      updatedAt: "Just now",
      tags: [],
      patientId: "",
      categoryId: defaultCategoryId,
      isLocked: false,
      pin: "",
      status: "Pending",
      createdBy: username || "You",
    };
    setNotes((prev) => [newNote, ...prev]);
    openEditor(tempId);
  };

  const saveLock = async (pin: string) => {
    const noteId = activeNoteId;
    setSaveStatus("saving");
    try {
      const response = await saveNoteApi(noteId, {
        title: activeNote?.title || "",
        content: activeNote?.content || "",
        tags: activeNote?.tags || [],
        patientId: activeNote?.patientId || "",
        categoryId: activeNote?.categoryId,
        assignedTo: activeNote?.assignedTo || [],
        pin,
        isPinned: activeNote?.isPinned ?? false,
        status: activeNote?.status || "Pending",
      });
      if (response.success && response.note) {
        // Reflect the new lock locally so autosave keeps sending it.
        setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, pin, isLocked: !!pin } : n)));
        applySavedNoteToState(noteId, response.note);
        setSaveStatus("saved");
        setIsDraftDirty(false);
        toast(pin ? "Note locked with your PIN" : "Lock removed");
        await reloadFromServer();
        setTimeout(() => setSaveStatus("idle"), 1500);
      } else {
        setSaveStatus("idle");
        toast(response.error || "Couldn't update the lock", "error");
      }
    } catch (err) {
      console.error("Failed to update lock:", err);
      setSaveStatus("idle");
      toast("Couldn't update the lock", "error");
    }
    setLockSettingsOpen(false);
    setNewPinValue("");
  };

  const handleApplyLock = async () => {
    if (!/^\d{4}$/.test(newPinValue)) {
      setLockSettingsError("PIN must be exactly 4 digits");
      return;
    }
    await saveLock(newPinValue);
  };

  const handleRemoveLock = () => saveLock("");

  const saveActiveNoteIfDirty = React.useCallback(async () => {
    if (!isDraftDirtyRef.current || !activeNoteIdRef.current) return;
    const note = notesRef.current.find((n) => n.id === activeNoteIdRef.current);
    if (!note) return;
    try {
      const response = await saveNoteApi(note.id, {
        title: note.title,
        content: note.content,
        tags: note.tags,
        patientId: note.patientId,
        categoryId: note.categoryId,
        assignedTo: note.assignedTo || [],
        pin: note.pin || "",
        isPinned: note.isPinned ?? false,
        status: note.status || "Pending",
      });
      if (response.success && response.note) {
        setIsDraftDirty(false);
        applySavedNoteToState(note.id, response.note);
      }
    } catch (err) {
      console.error("Failed to save before switch:", err);
    }
  }, [applySavedNoteToState]);

  const switchToNoteInEditor = async (note: Note) => {
    if (note.id === activeNoteIdRef.current) return;
    await saveActiveNoteIfDirty();
    maskNoteContent(activeNoteIdRef.current);
    if (note.pin && !note.content) {
      requestPin(note.id, true);
      return;
    }
    openEditor(note.id);
  };

  const openDeleteDialog = (noteIds: string[], options: Omit<DeleteDialogState, "noteIds">) => setDeleteDialog({ noteIds, ...options });

  const requestDeleteNote = (note: Note, fromEditor = false) =>
    openDeleteDialog([note.id], {
      title: note.isTrashed ? "Delete this note permanently?" : "Move to trash?",
      subtitle: note.isTrashed
        ? `“${note.title || "Untitled Note"}” will be permanently removed. This cannot be undone.`
        : `“${note.title || "Untitled Note"}” will be moved to the trash.`,
      fromEditor,
      permanent: !!note.isTrashed,
    });

  const performDelete = async () => {
    if (!deleteDialog) return;
    const { noteIds, fromEditor, permanent } = deleteDialog;
    setIsDeleting(true);
    try {
      const wasActive = noteIds.includes(activeNoteIdRef.current);

      if (fromEditor && noteIds.length === 1) {
        const currentId = noteIds[0];
        const currentIndex = notesRef.current.findIndex((n) => n.id === currentId);
        const updatedNotes = notesRef.current.filter((n) => n.id !== currentId);
        if (updatedNotes.length === 0) {
          const fallbackNote: Note = { id: newTempId(), title: "Untitled Note", content: "", updatedAt: "Just now", tags: ["General"], patientId: "", isLocked: false, pin: "" };
          setNotes([fallbackNote]);
          setActiveNoteId(fallbackNote.id);
        } else {
          setNotes(updatedNotes);
          setActiveNoteId(updatedNotes[Math.max(0, currentIndex - 1)].id);
        }
      } else {
        setNotes((prev) => prev.filter((n) => !noteIds.includes(n.id)));
      }

      setSelectedNoteIds((prev) => {
        const next = new Set(prev);
        noteIds.forEach((id) => next.delete(id));
        return next;
      });
      setSelectionMode(false);

      if (wasActive) {
        closeEditorWithoutHistory();
        if (editorHistoryPushedRef.current) {
          editorHistoryPushedRef.current = false;
          window.history.replaceState({ pronotesHome: true }, "", "/");
        }
      }

      await Promise.all(noteIds.filter((id) => !id.startsWith("temp-")).map((id) => deleteNoteApi(id)));
      toast(permanent ? `Deleted ${noteIds.length > 1 ? `${noteIds.length} notes` : "note"} permanently` : `Moved ${noteIds.length > 1 ? `${noteIds.length} notes` : "note"} to trash`);
      await reloadFromServer();
    } catch (err) {
      console.error("Failed to delete:", err);
      toast("Couldn't delete. Please try again.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteDialog(null);
    }
  };

  const handleRestoreNote = async (note: Note) => {
    const res = await restoreNoteApi(note.id);
    if (!res.success) {
      toast(res.error || "Couldn't restore the note", "error");
      return;
    }
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, isTrashed: false } : n)));
    toast("Note restored", "success");
  };

  const handleDuplicateNote = async (note: Note) => {
    if (note.isLocked && !note.content) {
      toast("Unlock this note first to duplicate its content.", "info");
      return;
    }
    const tempId = newTempId();
    const duplicate: Note = {
      id: tempId,
      title: `${note.title || "Untitled Note"} (Copy)`,
      content: note.content || "",
      updatedAt: "Just now",
      tags: [...(note.tags || [])],
      patientId: note.patientId || "",
      categoryId: note.categoryId,
      assignedTo: note.assignedTo || [],
      isLocked: false,
      pin: "",
      isPinned: false,
      status: note.status || "Pending",
      createdBy: username,
    };
    setNotes((prev) => [duplicate, ...prev]);
    try {
      const response = await saveNoteApi(tempId, {
        title: duplicate.title,
        content: duplicate.content,
        tags: duplicate.tags,
        patientId: duplicate.patientId,
        categoryId: duplicate.categoryId,
        assignedTo: duplicate.assignedTo,
        pin: "",
        isPinned: false,
        status: duplicate.status,
      });
      if (response.success && response.note) {
        applySavedNoteToState(tempId, response.note);
        toast("Note duplicated");
        await reloadFromServer();
      } else {
        toast(response.error || "Couldn't duplicate the note", "error");
      }
    } catch (err) {
      console.error("Failed to duplicate note:", err);
      toast("Couldn't duplicate the note", "error");
    }
  };

  const handleTogglePin = async (note: Note) => {
    if (!isPersistedId(note.id)) {
      toast("Please save the note first, then pin it.", "info");
      return;
    }
    const targetState = !note.isPinned;
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, isPinned: targetState } : n)));
    const result = await togglePinApi(note.id, targetState);
    if (!result.success) {
      console.error("Failed to toggle pin:", result.error);
      setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, isPinned: !targetState } : n)));
      toast(result.error || "Could not update pin. Please try again.", "error");
    }
    await reloadFromServer();
  };

  /* ---------------------------------------------------------------- */
  /* Filters, selection, derived lists                                */
  /* ---------------------------------------------------------------- */

  const changeFilter = (value: string) => {
    setSidebarFilter(value);
    setSelectedNoteIds(new Set());
  };

  const changeStatusFilter = (value: string) => {
    setStatusFilter(value);
    setSelectedNoteIds(new Set());
  };

  const exitSelectionMode = React.useCallback(() => {
    setSelectionMode(false);
    setSelectedNoteIds(new Set());
  }, []);

  const query = searchQuery.trim().toLowerCase();

  // Library/category + search (status is applied after, so status chips can show counts).
  const viewNotes = React.useMemo(() => {
    let base = query
      ? notes.filter(
          (note) =>
            (note.title || "").toLowerCase().includes(query) ||
            stripHtml(note.content).toLowerCase().includes(query) ||
            (!!note.patientId && note.patientId.toLowerCase().includes(query))
        )
      : notes;
    if (sidebarFilter === "trash") {
      base = base.filter((n) => n.isTrashed);
    } else {
      base = base.filter((n) => !n.isTrashed);
      if (sidebarFilter === "pinned") base = base.filter((n) => n.isPinned);
      else if (sidebarFilter === "locked") base = base.filter((n) => n.pin);
      else if (sidebarFilter === "general") base = base.filter((n) => !n.categoryId || n.categoryId === "general");
      else if (sidebarFilter !== "all") base = base.filter((n) => n.categoryId === sidebarFilter);
    }
    return base;
  }, [notes, query, sidebarFilter]);

  const sortedNotes = React.useMemo(() => {
    let base = viewNotes;
    if (isBusiness && statusFilter !== "All") base = base.filter((n) => noteStatus(n) === statusFilter);
    const pinnedFirst = (a: Note, b: Note) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
    if (sortMode === "title") return [...base].sort((a, b) => pinnedFirst(a, b) || (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }));
    if (sortMode === "unread") return [...base].sort((a, b) => unreadCountFor(b, username) - unreadCountFor(a, username) || pinnedFirst(a, b));
    return [...base].sort(pinnedFirst);
  }, [viewNotes, isBusiness, statusFilter, sortMode, username]);

  const statusCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    viewNotes.forEach((n) => {
      const s = noteStatus(n);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [viewNotes]);

  const { navCounts, stats } = React.useMemo(() => {
    const live = notes.filter((n) => !n.isTrashed);
    const byCategory: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    let unread = 0;
    live.forEach((n) => {
      if (n.categoryId && n.categoryId !== "general") byCategory[n.categoryId] = (byCategory[n.categoryId] || 0) + 1;
      const s = noteStatus(n);
      byStatus[s] = (byStatus[s] || 0) + 1;
      unread += unreadCountFor(n, username);
    });
    const counts: NavCounts = {
      all: live.length,
      pinned: live.filter((n) => n.isPinned).length,
      locked: live.filter((n) => n.pin).length,
      trash: notes.length - live.length,
      general: live.filter((n) => !n.categoryId || n.categoryId === "general").length,
      byCategory,
    };
    const homeStats: HomeStats = { total: live.length, pinned: counts.pinned, locked: counts.locked, categories: categories.length, unread, byStatus };
    return { navCounts: counts, stats: homeStats };
  }, [notes, categories.length, username]);

  const view = React.useMemo(() => {
    if (isLibraryFilter(sidebarFilter)) {
      const item = LIBRARY_ITEMS.find((i) => i.id === sidebarFilter)!;
      return { label: item.label, icon: item.icon, tone: item.tone };
    }
    if (sidebarFilter === "general") return { label: "General", icon: FolderOpen, tone: TONE_SOFT.slate };
    return { label: categoryName(sidebarFilter, categories), icon: FolderOpen, tone: TONE_SOFT[categoryColor(sidebarFilter)] };
  }, [sidebarFilter, categories]);

  const validAssignees = (note: Note) =>
    (note.assignedTo || []).filter((u) => u && norm(u) !== "business" && (usersList.length === 0 || usersList.some((ul) => norm(ul.username) === norm(u))));

  const handleBulkDelete = () => {
    if (selectedNoteIds.size === 0) return;
    const count = selectedNoteIds.size;
    const isTrashView = sidebarFilter === "trash";
    const plural = count > 1 ? "s" : "";
    openDeleteDialog([...selectedNoteIds], {
      title: isTrashView ? `Delete ${count} note${plural} permanently?` : `Move ${count} note${plural} to trash?`,
      subtitle: isTrashView
        ? `${count} selected note${plural} will be permanently removed. This cannot be undone.`
        : `${count} selected note${plural} will be moved to the trash.`,
      permanent: isTrashView,
    });
  };

  /* ---------------------------------------------------------------- */
  /* Card menus                                                       */
  /* ---------------------------------------------------------------- */

  const noteActions = (note: Note): NoteAction[] => [
    { key: "open", label: "Open", icon: SquarePen, onSelect: () => openNote(note) },
    { key: "pin", label: note.isPinned ? "Unpin" : "Pin to top", icon: note.isPinned ? PinOff : Pin, onSelect: () => void handleTogglePin(note) },
    { key: "duplicate", label: "Duplicate", icon: Copy, onSelect: () => void handleDuplicateNote(note) },
    {
      key: "select",
      label: "Select",
      icon: CheckSquare,
      onSelect: () => {
        setSelectionMode(true);
        setSelectedNoteIds((prev) => new Set(prev).add(note.id));
      },
    },
    ...(note.isTrashed ? [{ key: "restore", label: "Restore", icon: ArchiveRestore, dividerBefore: true, onSelect: () => void handleRestoreNote(note) }] : []),
    { key: "delete", label: note.isTrashed ? "Delete forever" : "Move to trash", icon: Trash2, danger: true, dividerBefore: !note.isTrashed, onSelect: () => requestDeleteNote(note) },
  ];

  const closeNoteMenu = React.useCallback(() => setNoteMenu(null), []);
  const menuNote = noteMenu ? notes.find((n) => n.id === noteMenu.noteId) : undefined;
  const contextPosition = React.useMemo(() => (noteMenu?.mode === "context" ? { x: noteMenu.x, y: noteMenu.y } : null), [noteMenu]);
  const sheetNote = useSticky(noteMenu?.mode === "sheet" ? menuNote ?? null : null);

  const renderCard = (note: Note, index: number) => (
    <NoteCard
      key={note.id}
      note={note}
      index={index}
      isBusiness={isBusiness}
      categoryName={categoryName(note.categoryId, categories)}
      assignees={validAssignees(note)}
      unread={unreadCountFor(note, username)}
      now={now}
      tone={noteTone(note, isBusiness)}
      selectionMode={selectionMode}
      selected={selectedNoteIds.has(note.id)}
      actions={noteActions(note)}
      onOpen={handleNoteCardClick}
      onToggleSelect={toggleNoteSelection}
      onTogglePin={(n) => void handleTogglePin(n)}
      onLongPress={(n) => setNoteMenu({ noteId: n.id, mode: "sheet" })}
      onContextMenu={(n, pos) => setNoteMenu({ noteId: n.id, mode: "context", ...pos })}
    />
  );

  /* ---------------------------------------------------------------- */
  /* Keyboard shortcuts                                               */
  /* ---------------------------------------------------------------- */

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "k" && !isEditingRef.current) {
        e.preventDefault();
        if (isDesktopViewport()) {
          desktopSearchRef.current?.focus();
          desktopSearchRef.current?.select();
        } else {
          setMobileSearchOpen(true);
        }
      } else if (mod && key === "s" && isEditingRef.current) {
        e.preventDefault();
        handleSaveRef.current();
      } else if (key === "escape" && selectionMode && !isEditingRef.current && !document.querySelector('[role="dialog"]')) {
        exitSelectionMode();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectionMode, exitSelectionMode]);

  /* ---------------------------------------------------------------- */
  /* Shell wiring                                                     */
  /* ---------------------------------------------------------------- */

  // Same sign-out as before: the `logout` server action clears the cookie, then the shell helper
  // calls /api/auth/logout and does a full page load to /login. The action redirects itself, so
  // don't wait on it forever.
  const handleLogout = React.useCallback(async () => {
    await Promise.race([logout().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 1500))]);
    await logoutAndRedirect();
  }, []);

  const handleOpenNotificationNote = (noteId: string) => {
    setActiveNotification(null);
    openEditor(noteId, { chat: true });
  };
  const dismissNotification = React.useCallback(() => setActiveNotification(null), []);

  const categoryNavProps = {
    filter: sidebarFilter,
    onFilter: changeFilter,
    counts: navCounts,
    categories,
    onCreateCategory: handleCreateCategory,
    onRenameCategory: handleRenameCategory,
    onDeleteCategory: (cat: Category) => setCategoryToDelete({ id: cat.id, name: cat.name, noteCount: navCounts.byCategory[cat.id] || 0 }),
  };

  const filterChips: ChipTabItem<string>[] = [
    ...(isBusiness ? LIBRARY_ITEMS.map((i) => ({ value: i.id as string, label: i.id === "all" ? "All" : i.label, icon: i.icon, count: navCounts[i.id] })) : [{ value: "all", label: "All", count: navCounts.all }]),
    { value: "general", label: "General", dotClassName: color("slate").dot, count: navCounts.general },
    ...categories.map((c) => ({ value: c.id, label: c.name, dotClassName: color(categoryColor(c.id)).dot, count: navCounts.byCategory[c.id] || 0 })),
  ];
  const showSubnav = isBusiness || categories.length > 0;

  const mobileTabs: MobileTab[] | undefined = isBusiness
    ? undefined
    : LIBRARY_ITEMS.map((item) => ({
        key: item.id,
        label: item.id === "all" ? "Notes" : item.label,
        icon: item.id === "all" ? NotebookPen : item.icon,
        onClick: () => changeFilter(item.id),
        active: sidebarFilter === item.id,
      }));

  const chatUnread = activeNote ? unreadCountFor(activeNote, username) : 0;

  const renderChat = (variant: "panel" | "sheet") =>
    activeNote ? (
      <ChatPanel
        variant={variant}
        note={activeNote}
        username={username}
        onlineUsers={onlineUsers}
        now={now}
        scrollRef={chatScrollRef}
        endRef={messagesEndRef}
        fileInputRef={fileInputRef}
        input={chatInput}
        onInputChange={setChatInput}
        sending={isSendingComment}
        recording={isRecording}
        onRecordingChange={setIsRecording}
        editingId={editingCommentId}
        editingText={editingCommentText}
        onEditingTextChange={setEditingCommentText}
        savingEdit={isSubmittingEdit}
        onSend={handleSendComment}
        onImageSelected={(e) => void handleImageUpload(e)}
        onVoiceFinish={handleVoiceFinish}
        onStartEdit={handleStartEditComment}
        onCancelEdit={handleCancelEditComment}
        onSaveEdit={(id) => void handleSaveEditComment(id)}
        onDelete={(id) => void handleDeleteComment(id)}
        onInfo={setSelectedMessageInfoId}
        onOpenMembers={() => setShowAssignedMembersModal(true)}
        onClose={() => setShowChatPanel(false)}
        onMediaLoaded={() => scrollToBottom(true)}
      />
    ) : null;

  return (
    <>
      <AppShell
        module="notes"
        title="Notes"
        session={session}
        onLogout={handleLogout}
        primaryAction={{ label: "New note", icon: Plus, onClick: handleCreateNote }}
        sidebar={<NotesSidebar {...categoryNavProps} />}
        sidebarFooter={isBusinessAdmin ? <ManageUsersButton onClick={() => setIsUserModalOpen(true)} /> : undefined}
        menu={
          <NotesMenu
            {...categoryNavProps}
            isBusinessAdmin={isBusinessAdmin}
            onManageUsers={() => setIsUserModalOpen(true)}
            onSelectNotes={() => setSelectionMode(true)}
            onSearch={() => setMobileSearchOpen(true)}
          />
        }
        mobileTabs={mobileTabs}
        subnav={showSubnav ? <ChipTabs size="sm" className="-mx-4 px-4" items={filterChips} value={sidebarFilter} onChange={changeFilter} /> : undefined}
        topBarActions={
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Search notes"
            aria-pressed={mobileSearchOpen}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] active:scale-95 transition-transform cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>
        }
        hideFab={isEditing || selectionMode}
        hideTabBar={isEditing}
      >
        <NotesHome
          isBusiness={isBusiness}
          displayName={isBusiness ? capitalize(username) : ""}
          now={now}
          isMac={isMac}
          isLoading={isLoading}
          syncError={syncError}
          onRetry={() => void reloadFromServer()}
          notes={sortedNotes}
          stats={stats}
          filter={sidebarFilter}
          onFilter={changeFilter}
          viewLabel={view.label}
          viewIcon={view.icon}
          viewTone={view.tone}
          statusFilter={statusFilter}
          onStatusFilter={changeStatusFilter}
          statusCounts={statusCounts}
          sortMode={sortMode}
          onSortMode={setSortMode}
          searchQuery={searchQuery}
          onSearchQuery={setSearchQuery}
          mobileSearchOpen={mobileSearchOpen}
          onMobileSearchOpen={setMobileSearchOpen}
          desktopSearchRef={desktopSearchRef}
          selectionMode={selectionMode}
          selectedCount={selectedNoteIds.size}
          onToggleSelectionMode={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
          onSelectAll={() => setSelectedNoteIds(new Set(sortedNotes.map((n) => n.id)))}
          onClearSelection={() => setSelectedNoteIds(new Set())}
          onBulkDelete={handleBulkDelete}
          renderCard={renderCard}
          onCreateNote={handleCreateNote}
        />
      </AppShell>

      {/* Full-screen editor (above the shell) */}
      <AnimatePresence>
        {isEditing && activeNote && (
          <NoteEditor
            key="note-editor"
            note={activeNote}
            notes={sortedNotes}
            isBusiness={isBusiness}
            categories={categories}
            usersList={usersList}
            saveStatus={saveStatus}
            isDirty={isDraftDirty}
            collaborators={collaborators}
            remoteTypingUser={remoteTypingUser}
            remoteUploadingUser={remoteUploadingUser}
            collaborativeUpdateKey={collaborativeUpdateKey}
            now={now}
            showChat={showChatPanel}
            chatUnread={chatUnread}
            renderChat={renderChat}
            onToggleChat={setShowChatPanel}
            onClose={closeEditor}
            onSave={() => void handleSave()}
            onTogglePin={() => void handleTogglePin(activeNote)}
            onOpenLock={() => {
              setNewPinValue("");
              setLockSettingsError("");
              setLockSettingsOpen(true);
            }}
            onDelete={() => requestDeleteNote(activeNote, true)}
            onRestore={() => void handleRestoreNote(activeNote)}
            onSwitchNote={(n) => void switchToNoteInEditor(n)}
            onTitleChange={handleTitleChange}
            onContentChange={handleContentChange}
            onPatientIdChange={handlePatientIdChange}
            onCategoryChange={handleCategoryIdChange}
            onAssignedChange={handleAssignedToChange}
            onStatusChange={handleStatusChange}
            onUploadStatusChange={handleUploadStatusChange}
          />
        )}
      </AnimatePresence>

      {/* Dialogs */}
      <DeleteNotesDialog dialog={deleteDialog} busy={isDeleting} onCancel={() => setDeleteDialog(null)} onConfirm={() => void performDelete()} />
      <DeleteCategoryDialog category={categoryToDelete} busy={isDeletingCategory} onCancel={() => setCategoryToDelete(null)} onConfirm={() => void handleConfirmDeleteCategory()} />
      <PinPadDialog
        open={pinModalOpen}
        value={pinInputValue}
        error={pinError}
        verifying={isVerifyingPin}
        noteTitle={notes.find((n) => n.id === pinTargetNoteId)?.title}
        onDigit={(d) => void handlePinDigitPress(d)}
        onBackspace={handlePinBackspace}
        onCancel={closePinModal}
      />
      <LockSettingsDialog
        open={lockSettingsOpen && !!activeNote}
        hasPin={!!activeNote?.pin}
        value={newPinValue}
        error={lockSettingsError}
        onChange={(v) => {
          setNewPinValue(v);
          setLockSettingsError("");
        }}
        onApply={handleApplyLock}
        onRemove={handleRemoveLock}
        onClose={() => {
          setLockSettingsOpen(false);
          setNewPinValue("");
          setLockSettingsError("");
        }}
      />
      <MessageInfoModal comment={activeMessageInfoComment} currentUsername={username} onClose={() => setSelectedMessageInfoId(null)} />
      <AssignedUsersStatusModal
        open={showAssignedMembersModal && !!activeNote}
        assignedTo={activeNote?.assignedTo || []}
        createdBy={activeNote?.createdBy}
        currentUsername={username}
        onlineUsers={onlineUsers}
        businessUsername={isBusinessAdmin ? username : "business"}
        onClose={() => setShowAssignedMembersModal(false)}
      />
      {isBusinessAdmin && (
        <UserManagementModal
          open={isUserModalOpen}
          onClose={() => setIsUserModalOpen(false)}
          onUserDeleted={(deletedUsername) => {
            const target = norm(deletedUsername);
            setUsersList((prev) => prev.filter((u) => norm(u.username) !== target));
            setNotes((prev) => prev.map((n) => ({ ...n, assignedTo: (n.assignedTo || []).filter((u) => u && norm(u) !== target) })));
          }}
          onUsersChange={() => void reloadFromServer()}
        />
      )}

      <TopNotificationBanner notification={activeNotification} onOpen={handleOpenNotificationNote} onDismiss={dismissNotification} />

      {/* Card menus: right-click (desktop) and long-press (touch) */}
      <NoteContextMenu
        position={contextPosition && menuNote ? contextPosition : null}
        title={menuNote?.title || "Untitled note"}
        onClose={closeNoteMenu}
        actions={menuNote ? noteActions(menuNote) : []}
      />
      <ActionSheet
        open={noteMenu?.mode === "sheet" && !!menuNote}
        onClose={closeNoteMenu}
        title={sheetNote?.title || "Untitled note"}
        subtitle={sheetNote ? (sheetNote.pin && !sheetNote.content ? "Protected with a PIN" : stripHtml(sheetNote.content).slice(0, 80) || "Empty note") : undefined}
        actions={sheetNote ? noteActions(sheetNote) : []}
      />
    </>
  );
}

/** Right-click menu for a note card, built from the same actions as the ⋯ menu and the long-press sheet. */
function NoteContextMenu({
  position,
  title,
  actions,
  onClose,
}: {
  position: { x: number; y: number } | null;
  title: string;
  actions: NoteAction[];
  onClose: () => void;
}) {
  const items = actions.map<ContextMenuItem>((a) => {
    const Icon = a.icon;
    return { key: a.key, label: a.label, icon: <Icon className="w-4 h-4" />, danger: a.danger, separatorBefore: a.dividerBefore, onSelect: a.onSelect };
  });
  return <ContextMenu position={position} title={title} onClose={onClose} items={items} />;
}
