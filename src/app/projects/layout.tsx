import type { Metadata } from "next";
import { getWorkspaceSession } from "@/lib/session";
import { ProjectsShell } from "@/components/projects/ProjectsShell";
import { BusinessOnlyNotice } from "@/components/projects/BusinessOnlyNotice";

export const metadata: Metadata = {
  title: "Projects · PM Tool",
};

export const dynamic = "force-dynamic";

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  const session = await getWorkspaceSession();

  if (session.portal !== "business") {
    return <BusinessOnlyNotice />;
  }

  return <ProjectsShell session={session}>{children}</ProjectsShell>;
}
