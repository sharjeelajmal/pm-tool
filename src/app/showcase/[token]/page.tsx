import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProjectByToken } from "@/lib/projects/service";
import { ShowcaseView } from "@/components/projects/showcase/ShowcaseView";

// One lookup per request: generateMetadata and the page share it (the service also counts the view).
const loadShowcase = cache((token: string) => getPublicProjectByToken(token));

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const project = await loadShowcase(token);
  if (!project) {
    return { title: "Showcase unavailable · PM Tool", robots: { index: false, follow: false } };
  }
  const description = project.tagline || project.summary || `${project.name} — project showcase`;
  const image = project.coverUrl || project.gallery[0]?.url;
  return {
    title: project.tagline ? `${project.name} — ${project.tagline}` : project.name,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title: project.name,
      description,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: project.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ShowcasePage({ params }: Props) {
  const { token } = await params;
  const project = await loadShowcase(token);
  if (!project) notFound();
  return <ShowcaseView project={project} />;
}
