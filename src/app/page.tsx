import type { Metadata } from "next";
import { getWorkspaceSession } from "@/lib/session";
import { NotesApp } from "@/components/notes/NotesApp";

export const metadata: Metadata = {
  title: "Notes · PM Tool",
};

export default async function Home() {
  const session = await getWorkspaceSession();
  return <NotesApp session={session} />;
}
