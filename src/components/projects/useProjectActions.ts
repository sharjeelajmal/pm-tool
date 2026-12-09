"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { projectsApi, showcaseUrl } from "@/lib/projects/client";
import type { ProjectDTO } from "@/lib/projects/types";
import { useFeedback } from "@/components/crm/ui";
import { useProjects } from "@/components/projects/ProjectsProvider";
import { isShared, liveLinkOf } from "@/components/projects/utils";
import { copyText } from "@/components/projects/widgets";

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Card / detail actions with toasts + confirmations, shared by the gallery and the detail page. */
export function useProjectActions() {
  const { toast, confirm } = useFeedback();
  const { upsert, removeLocal } = useProjects();
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  const copyClientLink = React.useCallback(
    async (p: Pick<ProjectDTO, "share">) => {
      if (!isShared(p) || !p.share.token) {
        toast("Sharing is off for this project", "info");
        return;
      }
      const ok = await copyText(showcaseUrl(p.share.token));
      toast(ok ? "Client link copied" : "Couldn't copy the link", ok ? "success" : "error");
    },
    [toast]
  );

  const openLive = React.useCallback((p: Pick<ProjectDTO, "links">) => {
    const link = liveLinkOf(p.links);
    if (link) window.open(link.url, "_blank", "noopener,noreferrer");
  }, []);

  const present = React.useCallback((p: Pick<ProjectDTO, "share">) => {
    if (p.share.enabled && p.share.token) window.open(`/showcase/${p.share.token}`, "_blank", "noopener");
  }, []);

  const duplicate = React.useCallback(
    async (p: ProjectDTO, opts: { open?: boolean } = {}) => {
      setBusy(p.id);
      try {
        const { project } = await projectsApi.duplicate(p.id);
        upsert(project);
        toast(`Duplicated as “${project.name}”`);
        if (opts.open) router.push(`/projects/${project.id}`);
        return project;
      } catch (e) {
        toast(message(e, "Couldn't duplicate the project"), "error");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [router, toast, upsert]
  );

  const remove = React.useCallback(
    async (p: ProjectDTO, opts: { redirect?: boolean } = {}) => {
      const ok = await confirm({
        title: `Delete “${p.name}”?`,
        message: "The project, its links and access details are removed, and its client showcase link stops working. This can't be undone.",
        confirmLabel: "Delete project",
        danger: true,
      });
      if (!ok) return false;
      setBusy(p.id);
      try {
        await projectsApi.remove(p.id);
        if (opts.redirect) router.push("/projects");
        removeLocal(p.id);
        toast("Project deleted");
        return true;
      } catch (e) {
        toast(message(e, "Couldn't delete the project"), "error");
        return false;
      } finally {
        setBusy(null);
      }
    },
    [confirm, removeLocal, router, toast]
  );

  return { busy, copyClientLink, openLive, present, duplicate, remove };
}

export type ProjectActions = ReturnType<typeof useProjectActions>;
