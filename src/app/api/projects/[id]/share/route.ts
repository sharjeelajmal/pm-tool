import { readJson, respond, withProjects } from "@/lib/projects/access";
import { updateProjectShare } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// Admin or the project's creator only (checked in the service once the project is loaded).
export async function PUT(request: Request, context: Ctx) {
  const { id } = await context.params;
  return withProjects(async (ctx) => respond(await updateProjectShare(ctx, id, await readJson(request))));
}
