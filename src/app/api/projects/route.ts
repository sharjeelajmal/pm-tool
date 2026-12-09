import type { NextRequest } from "next/server";
import { readJson, respond, withProjects } from "@/lib/projects/access";
import { createProject, listProjects, projectQueryFromSearch } from "@/lib/projects/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ?q=&status=&type= → { success, projects, stats }
export async function GET(request: NextRequest) {
  return withProjects(async (ctx) => respond(await listProjects(ctx, projectQueryFromSearch(request.nextUrl.searchParams))));
}

export async function POST(request: Request) {
  return withProjects(async (ctx) => respond(await createProject(ctx, await readJson(request))));
}
