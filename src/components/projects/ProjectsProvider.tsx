"use client";

import * as React from "react";
import { projectsApi } from "@/lib/projects/client";
import type { ProjectDTO, ProjectStats } from "@/lib/projects/types";
import { computeStats } from "@/components/projects/utils";

interface ProjectsContextValue {
  /** null until the first load finishes. */
  projects: ProjectDTO[] | null;
  stats: ProjectStats;
  error: string | null;
  refresh: () => Promise<void>;
  /** Insert or replace one project in the cached list (after create / update / duplicate). */
  upsert: (project: ProjectDTO) => void;
  /** Remove a project from the cached list (after delete). */
  removeLocal: (id: string) => void;
}

const ProjectsContext = React.createContext<ProjectsContextValue | null>(null);

export function useProjects() {
  const ctx = React.useContext(ProjectsContext);
  if (!ctx) throw new Error("useProjects must be used inside ProjectsProvider");
  return ctx;
}

/**
 * Loads the whole portfolio once for the module (portfolios are small), so the sidebar counts,
 * gallery filters and detail pages all render instantly from the same cache.
 */
export function ProjectsProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = React.useState<ProjectDTO[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    try {
      const res = await projectsApi.list();
      setProjects(res.projects);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load projects");
      setProjects((prev) => prev ?? []);
    }
  }, []);

  // Initial load (state is only set in the promise callbacks).
  React.useEffect(() => {
    let cancelled = false;
    projectsApi
      .list()
      .then((res) => {
        if (cancelled) return;
        setProjects(res.projects);
        setError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Could not load projects");
        setProjects((prev) => prev ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const upsert = React.useCallback((project: ProjectDTO) => {
    setProjects((prev) => {
      const list = prev ?? [];
      const index = list.findIndex((p) => p.id === project.id);
      if (index === -1) return [project, ...list];
      const next = list.slice();
      next[index] = project;
      return next;
    });
  }, []);

  const removeLocal = React.useCallback((id: string) => {
    setProjects((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
  }, []);

  const stats = React.useMemo(() => computeStats(projects ?? []), [projects]);

  const value = React.useMemo<ProjectsContextValue>(
    () => ({ projects, stats, error, refresh, upsert, removeLocal }),
    [projects, stats, error, refresh, upsert, removeLocal]
  );

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}

/**
 * One project: renders instantly from the cached list, then refreshes from the API.
 * `fresh` is true once the API answered (editors wait for it so they never edit stale data).
 */
export function useProject(id: string) {
  const { projects, upsert } = useProjects();
  const cached = React.useMemo(() => projects?.find((p) => p.id === id) ?? null, [projects, id]);
  const [state, setState] = React.useState<{ id: string; project: ProjectDTO | null; error: string | null } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    projectsApi
      .get(id)
      .then((res) => {
        if (cancelled) return;
        setState({ id, project: res.project, error: null });
        upsert(res.project);
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ id, project: null, error: e instanceof Error ? e.message : "Could not load this project" });
      });
    return () => {
      cancelled = true;
    };
  }, [id, upsert]);

  const current = state && state.id === id ? state : null;
  // Prefer the cache once loaded: local edits (share toggles, etc.) are upserted there.
  const project = current?.project ? cached ?? current.project : current?.error ? null : cached;
  const setProject = React.useCallback((next: ProjectDTO) => upsert(next), [upsert]);

  return {
    project,
    fresh: !!current?.project,
    error: current?.error ?? null,
    loading: !project && !current?.error,
    setProject,
  };
}
