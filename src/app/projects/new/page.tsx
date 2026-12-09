import type { Metadata } from "next";
import { NewProjectEditor } from "@/components/projects/editor/EditorPages";

export const metadata: Metadata = {
  title: "New project · PM Tool",
};

export default function NewProjectPage() {
  return <NewProjectEditor />;
}
