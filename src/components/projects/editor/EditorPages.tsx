"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, FolderSearch } from "lucide-react";
import { emptyProjectInput } from "@/lib/projects/types";
import { Skeleton } from "@/components/crm/ui";
import { useProject } from "@/components/projects/ProjectsProvider";
import { ProjectEditor, toProjectInput } from "@/components/projects/editor/ProjectEditor";

export function NewProjectEditor() {
  const [initial] = React.useState(emptyProjectInput);
  return <ProjectEditor initial={initial} />;
}

function EditorSkeleton() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6 lg:pt-8 flex flex-col gap-5" aria-busy="true" aria-label="Loading editor">
      <Skeleton className="h-4 w-40" />
      <div className="flex items-center gap-3.5">
        <Skeleton className="w-[52px] h-[52px] rounded-2xl" />
        <div className="flex-1 flex flex-col gap-2">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="flex gap-6">
        <div className="hidden lg:flex w-52 flex-col gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-9 rounded-xl" />
          ))}
        </div>
        <Skeleton className="flex-1 max-w-3xl h-[520px] rounded-[1.25rem]" />
      </div>
    </div>
  );
}

/** Edit page: waits for the fresh copy from the API so the form never starts from stale data. */
export function EditProjectEditor({ id }: { id: string }) {
  const { project, fresh, error } = useProject(id);

  if (error && !project) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 pt-10 flex justify-center">
        <div className="surface-card max-w-md w-full p-8 text-center flex flex-col items-center">
          <span className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-400 flex items-center justify-center mb-4">
            <FolderSearch className="w-7 h-7" />
          </span>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Project not found</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{error}</p>
          <Link href="/projects" className="mt-6 inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4" /> All projects
          </Link>
        </div>
      </div>
    );
  }

  if (!project || !fresh) return <EditorSkeleton />;
  return <ProjectEditor key={project.id} initial={toProjectInput(project)} projectId={project.id} />;
}
