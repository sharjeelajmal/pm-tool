import { jsonResponse } from "@/lib/apiHeaders";
import { getPublicProjectByToken } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ token: string }> };

// PUBLIC (no login): the client-safe view of a shared project.
export async function GET(_request: Request, context: Ctx) {
  try {
    const { token } = await context.params;
    const project = await getPublicProjectByToken(token);
    if (!project) {
      return jsonResponse({ success: false, error: "This project link is no longer available" }, 404);
    }
    return jsonResponse({ success: true, project });
  } catch (error) {
    console.error("Showcase route failed:", error);
    return jsonResponse({ success: false, error: "Something went wrong. Please try again." }, 500);
  }
}
