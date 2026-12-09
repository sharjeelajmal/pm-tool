import { readJson, respond, withProjects } from "@/lib/projects/access";
import { deleteProject, getProject, updateProject } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Ctx) {
  const { id } = await context.params;
  return withProjects(async (ctx) => respond(await getProject(ctx, id)));
}

// Partial<ProjectInput>: only the keys sent are changed.
export async function PUT(request: Request, context: Ctx) {
  const { id } = await context.params;
  return withProjects(async (ctx) => respond(await updateProject(ctx, id, await readJson(request))));
}

// Admin or the project's creator only (checked in the service once the project is loaded).
export async function DELETE(_request: Request, context: Ctx) {
  const { id } = await context.params;
  return withProjects(async (ctx) => respond(await deleteProject(ctx, id)));
}
