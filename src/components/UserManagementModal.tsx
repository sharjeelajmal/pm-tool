"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, KeyRound, Pencil, Trash2, User, UserPlus, Users } from "lucide-react";
import { Avatar, Button, Field, IconButton, Input, Modal, Skeleton, cn } from "@/components/crm/ui";

interface ManagedUser {
  id: string;
  username: string;
  password: string;
}

interface UserManagementModalProps {
  /** Controls visibility; defaults to true so the modal can also be mounted conditionally. */
  open?: boolean;
  onClose: () => void;
  onUserDeleted?: (deletedUsername: string) => void;
  onUsersChange?: () => void;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

const asError = (data: Record<string, unknown>, fallback: string) => (typeof data.error === "string" && data.error) || fallback;

export function UserManagementModal({ open = true, onClose, onUserDeleted, onUsersChange }: UserManagementModalProps) {
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const usernameRef = React.useRef<HTMLInputElement>(null);

  // Bumped after every change so the list below re-fetches.
  const [reloadKey, setReloadKey] = React.useState(0);
  const fetchUsers = () => setReloadKey((k) => k + 1);

  // Load the list whenever the modal opens (and after each add / edit / delete).
  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/users")
      .then(readJson)
      .then((data) => {
        if (cancelled) return;
        if (data.success && Array.isArray(data.users)) setUsers(data.users as ManagedUser[]);
        else setError(asError(data, "Failed to load users"));
      })
      .catch(() => {
        if (!cancelled) setError("An error occurred");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, reloadKey]);

  const resetForm = () => {
    setEditingId(null);
    setUsername("");
    setPassword("");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    setIsSubmitting(true);
    setError("");
    try {
      const url = editingId ? `/api/users/${editingId}` : "/api/users";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await readJson(res);
      if (data.success) {
        setUsername("");
        setPassword("");
        setEditingId(null);
        fetchUsers();
        onUsersChange?.();
      } else {
        setError(asError(data, "Failed to save user"));
      }
    } catch {
      setError("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (user: ManagedUser) => {
    setEditingId(user.id);
    setUsername(user.username);
    setPassword(user.password);
    setError("");
    setConfirmDeleteId(null);
    usernameRef.current?.focus({ preventScroll: false });
  };

  const handleDelete = async (user: ManagedUser) => {
    setDeletingId(user.id);
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      const data = await readJson(res);
      if (data.success) {
        if (editingId === user.id) resetForm();
        fetchUsers();
        const removed = (typeof data.username === "string" && data.username) || user.username;
        if (removed) onUserDeleted?.(removed);
        onUsersChange?.();
      } else {
        setError(asError(data, "Failed to delete user"));
      }
    } catch {
      setError("An error occurred");
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const editingUser = editingId ? users.find((u) => u.id === editingId) : undefined;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage users"
      description="Add or edit access to the business workspace"
      icon={Users}
      size="lg"
      bodyClassName="p-0 sm:p-0"
    >
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:divide-x divide-slate-100 dark:divide-white/[0.06]">
        {/* Form */}
        <section className="px-5 sm:px-6 py-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-[13px] font-extrabold text-slate-900 dark:text-white">{editingId ? "Edit user" : "Add a new user"}</h3>
            {editingUser && (
              <span className="inline-flex items-center gap-1.5 h-6 pl-1 pr-2 rounded-full bg-blue-50 dark:bg-blue-500/10 text-[11px] font-bold text-blue-700 dark:text-blue-300 min-w-0">
                <Avatar name={editingUser.username} size="xs" />
                <span className="truncate max-w-[120px]">{editingUser.username}</span>
              </span>
            )}
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Username" required>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  ref={usernameRef}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="e.g. sarah"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-11 pl-9"
                />
              </div>
            </Field>
            <Field label="Password" required>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="h-11 pl-9 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <p role="alert" className="flex items-start gap-2 rounded-xl px-3 py-2.5 bg-rose-50 dark:bg-rose-500/10 ring-1 ring-rose-200/80 dark:ring-rose-500/20 text-[13px] font-semibold text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                    {error}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-2 pt-1">
              {editingId && (
                <Button onClick={resetForm} className="h-11 max-sm:flex-1">
                  Cancel
                </Button>
              )}
              <Button type="submit" variant="primary" icon={editingId ? Pencil : UserPlus} loading={isSubmitting} className="h-11 flex-1">
                {editingId ? "Update user" : "Add user"}
              </Button>
            </div>
          </form>
        </section>

        {/* List */}
        <section className="px-5 sm:px-6 py-5 border-t md:border-t-0 border-slate-100 dark:border-white/[0.06] pb-[calc(20px+var(--safe-bottom,0px))] sm:pb-5">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-[13px] font-extrabold text-slate-900 dark:text-white">Team members</h3>
            {!isLoading && (
              <span className="h-5 min-w-5 px-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center tabular-nums">
                {users.length}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[60px] rounded-2xl" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
              <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center mb-3">
                <Users className="w-5 h-5 text-slate-400" />
              </span>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No team members yet</p>
              <p className="text-xs text-slate-400 mt-1">Add someone with the form to give them access.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {users.map((user) => {
                  const confirming = confirmDeleteId === user.id;
                  return (
                    <motion.li
                      key={user.id}
                      layout="position"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
                      className={cn(
                        "group rounded-2xl ring-1 transition-colors",
                        confirming
                          ? "bg-rose-50/70 dark:bg-rose-500/[0.07] ring-rose-200 dark:ring-rose-500/25"
                          : editingId === user.id
                            ? "bg-blue-50/60 dark:bg-blue-500/[0.07] ring-blue-200 dark:ring-blue-500/25"
                            : "bg-white dark:bg-white/[0.02] ring-slate-200/70 dark:ring-white/[0.07] hover:ring-slate-300 dark:hover:ring-white/15"
                      )}
                    >
                      <div className="flex items-center gap-3 p-3">
                        <Avatar name={user.username} size="md" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate">{user.username}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                            <KeyRound className="w-3 h-3 shrink-0" />
                            <span className="font-mono truncate">{user.password}</span>
                          </p>
                        </div>
                        {!confirming && (
                          <div className="flex items-center gap-1 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity">
                            <IconButton icon={Pencil} label={`Edit ${user.username}`} size="md" onClick={() => handleEdit(user)} />
                            <IconButton icon={Trash2} label={`Delete ${user.username}`} size="md" tone="danger" onClick={() => setConfirmDeleteId(user.id)} />
                          </div>
                        )}
                      </div>
                      <AnimatePresence initial={false}>
                        {confirming && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                            <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
                              <p className="flex-1 min-w-[140px] text-xs font-semibold text-rose-700 dark:text-rose-300">Remove {user.username}? They lose access and are unassigned from notes.</p>
                              <div className="flex gap-2 max-sm:w-full">
                                <Button size="sm" onClick={() => setConfirmDeleteId(null)} disabled={deletingId === user.id} className="h-10 max-sm:flex-1">
                                  Keep
                                </Button>
                                <Button size="sm" variant="danger" icon={Trash2} loading={deletingId === user.id} onClick={() => void handleDelete(user)} className="h-10 max-sm:flex-1">
                                  Delete
                                </Button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
