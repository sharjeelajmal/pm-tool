import { jsonResponse } from "@/lib/apiHeaders";
import { getWorkspaceSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    return jsonResponse({ success: true, session: await getWorkspaceSession() });
  } catch (error) {
    console.error("session failed:", error);
    return jsonResponse({ success: false, error: "Could not load your session" }, 500);
  }
}
