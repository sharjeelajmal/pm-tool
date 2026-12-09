import { respond, withProjects } from "@/lib/projects/access";
import { duplicateProject } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: Ctx) {
  const { id } = await context.params;
  return withProjects(async (ctx) => respond(await duplicateProject(ctx, id)));
}
