import { randomBytes } from "crypto";
import { cache } from "react";
import { after, connection } from "next/server";
import { connectDB } from "@/lib/db";
import { DEFAULT_PROJECT_SHARE, Project, type ProjectRecord } from "@/models/Project";
import { canManageProject, fail, PROJECTS_PORTAL, type ProjectContext } from "@/lib/projects/access";
import {
  isProjectId,
  isShareToken,
  parseProjectCreate,
  parseProjectUpdate,
  parseShareInput,
  PROJECT_LIMITS,
  type ProjectPatch,
} from "@/lib/projects/validation";
import { toProjectDTO, toPublicProjectDTO, toShare } from "@/lib/projects/serialize";
import { buildSampleProject } from "@/lib/projects/sample";
import {
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type ProjectDTO,
  type ProjectInput,
  type ProjectShare,
  type ProjectStats,
  type ProjectStatus,
  type ProjectType,
  type PublicProjectDTO,
} from "@/lib/projects/types";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const NOT_FOUND = "Project not found";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function truncate(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

/** 24 random bytes → 32 URL-safe characters. */
function newShareToken() {
  return randomBytes(24).toString("base64url");
}

async function findProject(id: string): Promise<ProjectRecord | null> {
  if (!isProjectId(id)) return null;
  return Project.findOne({ _id: id, portal: PROJECTS_PORTAL }).lean<ProjectRecord>();
}

async function insertProject(ctx: ProjectContext, input: ProjectInput): Promise<ProjectDTO> {
  const doc = await Project.create({
    ...input,
    portal: PROJECTS_PORTAL,
    // Fresh records are never shared: no token until sharing is first enabled.
    share: { ...DEFAULT_PROJECT_SHARE },
    views: 0,
    createdBy: ctx.username,
    updatedBy: ctx.username,
  });
  return toProjectDTO(doc.toObject() as ProjectRecord, ctx);
}

/* ------------------------------------------------------------------ */
/* List + stats                                                        */
/* ------------------------------------------------------------------ */

export interface ProjectQuery {
  q: string;
  status: ProjectStatus | "";
  type: ProjectType | "";
}

export function projectQueryFromSearch(params: URLSearchParams): ProjectQuery {
  const status = (params.get("status") || "").trim();
  const type = (params.get("type") || "").trim();
  return {
    q: (params.get("q") || "").trim().slice(0, 100),
    status: (PROJECT_STATUSES as readonly string[]).includes(status) ? (status as ProjectStatus) : "",
    type: (PROJECT_TYPES as readonly string[]).includes(type) ? (type as ProjectType) : "",
  };
}

const SEARCH_FIELDS = [
  "name",
  "tagline",
  "summary",
  "client.name",
  "client.company",
  "industry",
  "tags",
  "tech.name",
] as const;

async function computeStats(): Promise<ProjectStats> {
  const rows = await Project.aggregate<{ _id: string | null; count: number; featured: number; shared: number }>([
    { $match: { portal: PROJECTS_PORTAL } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        featured: { $sum: { $cond: [{ $eq: ["$featured", true] }, 1, 0] } },
        shared: { $sum: { $cond: [{ $eq: ["$share.enabled", true] }, 1, 0] } },
      },
    },
  ]);

  const byStatus = Object.fromEntries(PROJECT_STATUSES.map((status) => [status, 0])) as Record<ProjectStatus, number>;
  const stats: ProjectStats = { total: 0, byStatus, featured: 0, shared: 0 };
  for (const row of rows) {
    stats.total += row.count;
    stats.featured += row.featured;
    stats.shared += row.shared;
    if (row._id && row._id in byStatus) byStatus[row._id as ProjectStatus] += row.count;
  }
  return stats;
}

/** Filtered list (featured first, then recently updated). Stats always describe the whole portfolio. */
export async function listProjects(ctx: ProjectContext, query: ProjectQuery) {
  const filter: Record<string, unknown> = { portal: PROJECTS_PORTAL };
  if (query.status) filter.status = query.status;
  if (query.type) filter.type = query.type;

  // Every word must match at least one searchable field ("transport system" finds "Transport Management System").
  const words = query.q.split(/\s+/).filter(Boolean).slice(0, 8);
  if (words.length) {
    filter.$and = words.map((word) => {
      const pattern = new RegExp(escapeRegex(word), "i");
      return { $or: SEARCH_FIELDS.map((field) => ({ [field]: pattern })) };
    });
  }

  const [docs, stats] = await Promise.all([
    Project.find(filter).sort({ featured: -1, updatedAt: -1, _id: -1 }).limit(500).lean<ProjectRecord[]>(),
    computeStats(),
  ]);
  return { success: true as const, projects: docs.map((doc) => toProjectDTO(doc, ctx)), stats };
}

/* ------------------------------------------------------------------ */
/* CRUD                                                                */
/* ------------------------------------------------------------------ */

export async function getProject(ctx: ProjectContext, id: string) {
  const project = await findProject(id);
  if (!project) return fail(NOT_FOUND, 404);
  return { success: true as const, project: toProjectDTO(project, ctx) };
}

export async function createProject(ctx: ProjectContext, raw: unknown) {
  const parsed = parseProjectCreate(raw);
  if (!parsed.ok) return fail(parsed.error);
  return { success: true as const, project: await insertProject(ctx, parsed.data) };
}

/** Mongo $set for a partial update; nested client/overview are merged key by key. */
function toSetDocument(patch: ProjectPatch, username: string): Record<string, unknown> {
  const { client, overview, ...rest } = patch;
  const set: Record<string, unknown> = { ...rest, updatedBy: username };
  for (const [key, value] of Object.entries(client ?? {})) set[`client.${key}`] = value;
  for (const [key, value] of Object.entries(overview ?? {})) set[`overview.${key}`] = value;
  return set;
}

export async function updateProject(ctx: ProjectContext, id: string, raw: unknown) {
  if (!isProjectId(id)) return fail(NOT_FOUND, 404);
  const parsed = parseProjectUpdate(raw);
  if (!parsed.ok) return fail(parsed.error);

  const updated = await Project.findOneAndUpdate(
    { _id: id, portal: PROJECTS_PORTAL },
    { $set: toSetDocument(parsed.data, ctx.username) },
    { returnDocument: "after", runValidators: true }
  ).lean<ProjectRecord>();
  if (!updated) return fail(NOT_FOUND, 404);
  return { success: true as const, project: toProjectDTO(updated, ctx) };
}

export async function deleteProject(ctx: ProjectContext, id: string) {
  if (!isProjectId(id)) return fail(NOT_FOUND, 404);
  const project = await Project.findOne({ _id: id, portal: PROJECTS_PORTAL }, { createdBy: 1 }).lean<ProjectRecord>();
  if (!project) return fail(NOT_FOUND, 404);
  if (!canManageProject(ctx, project.createdBy)) {
    return fail("Only an admin or the person who added this project can delete it", 403);
  }
  await Project.deleteOne({ _id: id, portal: PROJECTS_PORTAL });
  return { success: true as const };
}

/** "Copy of …" owned by the current user: not featured, not shared, 0 views. */
export async function duplicateProject(ctx: ProjectContext, id: string) {
  const source = await findProject(id);
  if (!source) return fail(NOT_FOUND, 404);

  const dto = toProjectDTO(source, ctx);
  // Re-validating the stored record strips id/share/views/owner fields and keeps sub-item ids.
  const parsed = parseProjectCreate({
    ...dto,
    name: truncate(`Copy of ${dto.name || "project"}`, PROJECT_LIMITS.name),
    featured: false,
  });
  if (!parsed.ok) return fail(`This project can't be duplicated: ${parsed.error}`);
  return { success: true as const, project: await insertProject(ctx, parsed.data) };
}

/* ------------------------------------------------------------------ */
/* Sharing                                                             */
/* ------------------------------------------------------------------ */

export async function updateProjectShare(ctx: ProjectContext, id: string, raw: unknown) {
  if (!isProjectId(id)) return fail(NOT_FOUND, 404);
  const parsed = parseShareInput(raw);
  if (!parsed.ok) return fail(parsed.error);

  const project = await Project.findOne({ _id: id, portal: PROJECTS_PORTAL }, { createdBy: 1, share: 1 }).lean<ProjectRecord>();
  if (!project) return fail(NOT_FOUND, 404);
  if (!canManageProject(ctx, project.createdBy)) {
    return fail("Only an admin or the person who added this project can change sharing", 403);
  }

  const input = parsed.data;
  const current = toShare(project.share);
  const next: ProjectShare = {
    enabled: input.enabled ?? current.enabled,
    token: current.token,
    showClient: input.showClient ?? current.showClient,
    showTeam: input.showTeam ?? current.showTeam,
    showTimeline: input.showTimeline ?? current.showTimeline,
  };
  // A token is issued the first time sharing is turned on, or on demand (old links stop working).
  if (input.regenerate || (next.enabled && !next.token)) next.token = newShareToken();

  const set: Record<string, unknown> = {
    "share.enabled": next.enabled,
    "share.showClient": next.showClient,
    "share.showTeam": next.showTeam,
    "share.showTimeline": next.showTimeline,
  };
  if (next.token && next.token !== current.token) set["share.token"] = next.token;

  // Sharing is metadata: don't bump updatedAt (that would reorder the portfolio list).
  const updated = await Project.findOneAndUpdate(
    { _id: id, portal: PROJECTS_PORTAL },
    { $set: set },
    { returnDocument: "after", timestamps: false }
  ).lean<ProjectRecord>();
  if (!updated) return fail(NOT_FOUND, 404);
  return { success: true as const, share: toShare(updated.share) };
}

/* ------------------------------------------------------------------ */
/* Sample                                                              */
/* ------------------------------------------------------------------ */

export async function createSampleProject(ctx: ProjectContext) {
  const parsed = parseProjectCreate(buildSampleProject());
  if (!parsed.ok) return fail(`Sample project is invalid: ${parsed.error}`, 500);
  return { success: true as const, project: await insertProject(ctx, parsed.data) };
}

/* ------------------------------------------------------------------ */
/* Public showcase                                                     */
/* ------------------------------------------------------------------ */

// Counts a showcase view after the response is sent; a failed increment never breaks the page.
function recordView(projectId: ProjectRecord["_id"]) {
  const increment = async () => {
    try {
      await Project.updateOne({ _id: projectId }, { $inc: { views: 1 } }, { timestamps: false });
    } catch (error) {
      console.error("Showcase view count failed:", error);
    }
  };
  try {
    after(increment);
  } catch {
    // Outside a request scope (scripts/tests): just fire it.
    void increment();
  }
}

async function loadPublicProject(token: string): Promise<PublicProjectDTO | null> {
  // Always request-time: a page calling this must never be prerendered/cached (sharing can be switched
  // off at any moment, and every visit counts a view).
  await connection();
  if (!isShareToken(token)) return null;
  await connectDB();
  const project = await Project.findOne({
    portal: PROJECTS_PORTAL,
    "share.enabled": true,
    "share.token": token,
  }).lean<ProjectRecord>();
  if (!project) return null;
  recordView(project._id);
  return toPublicProjectDTO(project);
}

/**
 * Client-safe project for /showcase/:token (no auth). Returns null when the token is unknown or sharing is
 * off; counts one view per request (deduplicated with React `cache`, so generateMetadata + page = 1 view).
 * Calls `connection()`, so any page using it renders per request (never prerendered/cached).
 * Must be called inside a request (page, generateMetadata, route handler). Throws only on infrastructure
 * errors (e.g. database unreachable).
 */
export const getPublicProjectByToken: (token: string) => Promise<PublicProjectDTO | null> = cache(loadPublicProject);
