import { Suspense } from "react";
import { ProjectsGallery } from "@/components/projects/ProjectsGallery";
import { ProjectCardSkeleton } from "@/components/projects/ProjectCard";

function GalleryFallback() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 flex flex-col gap-6" aria-busy="true">
      <div className="h-[200px] sm:h-[260px] rounded-[24px] bg-slate-200/70 dark:bg-white/[0.06] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<GalleryFallback />}>
      <ProjectsGallery />
    </Suspense>
  );
}
