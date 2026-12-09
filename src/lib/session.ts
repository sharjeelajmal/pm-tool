import { getAuthPayload } from "@/lib/authUtil";
import { getCrmContext } from "@/lib/crm/access";

export type Portal = "personal" | "business";

export interface WorkspaceSession {
  portal: Portal;
  username: string;
  isAdmin: boolean;
  /** Which apps the signed-in user can open. Notes is always available. */
  modules: {
    notes: true;
    crm: boolean;
    projects: boolean;
  };
}

// Single source of truth for "who am I and what can I open", used by the app shell.
export async function getWorkspaceSession(): Promise<WorkspaceSession> {
  const auth = await getAuthPayload();
  const portal: Portal = auth.portal === "business" ? "business" : "personal";

  let crm = false;
  if (portal === "business") {
    try {
      crm = (await getCrmContext()).ok;
    } catch (error) {
      console.error("Session CRM access check failed:", error);
    }
  }

  return {
    portal,
    username: auth.username,
    isAdmin: !!auth.isAdmin,
    modules: { notes: true, crm, projects: portal === "business" },
  };
}
