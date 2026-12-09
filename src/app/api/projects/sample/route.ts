import { respond, withProjects } from "@/lib/projects/access";
import { createSampleProject } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Creates the fully filled "Transport Management System" example, owned by the current user.
export async function POST() {
  return withProjects(async (ctx) => respond(await createSampleProject(ctx)));
}
