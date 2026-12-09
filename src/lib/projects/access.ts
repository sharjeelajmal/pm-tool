import { getAuthPayload } from "@/lib/authUtil";
import { connectDB } from "@/lib/db";
import { jsonResponse } from "@/lib/apiHeaders";

export const PROJECTS_PORTAL = "business" as const;

export interface ProjectContext {
  username: string;
  isAdmin: boolean;
}

/** Service results: success payloads are sent as-is, failures as { success: false, error } with `status`. */
export type ProjectFail = { success: false; error: string; status: number };

export function fail(error: string, status = 400): ProjectFail {
  return { success: false, error, status };
}

/** Admins and the project's creator may delete it or change its public sharing. */
export function canManageProject(ctx: ProjectContext, createdBy: string | undefined | null): boolean {
  if (ctx.isAdmin) return true;
  return !!createdBy && !!ctx.username && createdBy === ctx.username;
}

/**
 * Wraps a Projects API handler: business workspace only, DB connected, uniform 500s.
 * Any business user can list/view/create/edit/duplicate; per-project "manage" rights (delete, sharing)
 * are checked by the service once the project is loaded — see `canManageProject`.
 */
export async function withProjects(handler: (ctx: ProjectContext) => Promise<Response>): Promise<Response> {
  try {
    const auth = await getAuthPayload();
    if (auth?.portal !== PROJECTS_PORTAL) {
      return jsonResponse({ success: false, error: "Projects are available in the business workspace" }, 403);
    }
    const ctx: ProjectContext = {
      username: typeof auth.username === "string" ? auth.username.trim() : "",
      isAdmin: !!auth.isAdmin,
    };
    await connectDB();
    return await handler(ctx);
  } catch (error) {
    console.error("Projects route failed:", error);
    return jsonResponse({ success: false, error: "Something went wrong. Please try again." }, 500);
  }
}

/** Sends a service result: `{ success: true, … }` → 200, failures → their status (default 400) without `status` in the body. */
export function respond(result: { success: true } | ProjectFail) {
  if (result.success) return jsonResponse(result, 200);
  const { status, ...body } = result;
  return jsonResponse(body, status || 400);
}

export async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}
