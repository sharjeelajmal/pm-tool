import type { Metadata } from "next";
import { EditProjectEditor } from "@/components/projects/editor/EditorPages";

export const metadata: Metadata = {
  title: "Edit project · PM Tool",
};

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditProjectEditor id={id} />;
}
