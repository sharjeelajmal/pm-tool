import type { ProjectRecord } from "@/models/Project";
import { DEFAULT_PROJECT_SHARE } from "@/models/Project";
import { canManageProject, type ProjectContext } from "@/lib/projects/access";
import {
  FEATURE_STATUSES,
  LINK_KINDS,
  MILESTONE_STATUSES,
  PROJECT_ACCENTS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  TECH_GROUPS,
  type ProjectClient,
  type ProjectCredential,
  type ProjectDTO,
  type ProjectFeature,
  type ProjectImage,
  type ProjectLink,
  type ProjectMember,
  type ProjectMetric,
  type ProjectMilestone,
  type ProjectOverview,
  type ProjectShare,
  type ProjectTech,
  type PublicProjectDTO,
} from "@/lib/projects/types";

// Documents are read defensively: older/partial records fall back to the contract's empty values.

type Loose = Record<string, unknown>;

export function iso(value: unknown): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value as string);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

const s = (value: unknown): string => (typeof value === "string" ? value : value == null ? "" : String(value));

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function arr(value: unknown): Loose[] {
  return Array.isArray(value) ? value.filter((item): item is Loose => !!item && typeof item === "object") : [];
}

const toFeature = (f: Loose): ProjectFeature => ({
  id: s(f.id),
  title: s(f.title),
  description: s(f.description),
  status: pick(f.status, FEATURE_STATUSES, "done"),
});

const toTech = (t: Loose): ProjectTech => ({ id: s(t.id), name: s(t.name), group: pick(t.group, TECH_GROUPS, "tools") });

const toMetric = (m: Loose): ProjectMetric => ({ id: s(m.id), label: s(m.label), value: s(m.value) });

const toLink = (l: Loose): ProjectLink => ({
  id: s(l.id),
  kind: pick(l.kind, LINK_KINDS, "other"),
  label: s(l.label),
  url: s(l.url),
  isPublic: !!l.isPublic,
});

const toCredential = (c: Loose): ProjectCredential => ({
  id: s(c.id),
  label: s(c.label),
  url: s(c.url),
  username: s(c.username),
  password: s(c.password),
  notes: s(c.notes),
  isPublic: !!c.isPublic,
});

const toMilestone = (m: Loose): ProjectMilestone => ({
  id: s(m.id),
  title: s(m.title),
  date: s(m.date),
  status: pick(m.status, MILESTONE_STATUSES, "upcoming"),
  description: s(m.description),
});

const toMember = (m: Loose): ProjectMember => ({ id: s(m.id), name: s(m.name), role: s(m.role) });

const toImage = (i: Loose): ProjectImage => ({ id: s(i.id), url: s(i.url), caption: s(i.caption) });

function toClient(value: unknown): ProjectClient {
  const c = (value && typeof value === "object" ? value : {}) as Loose;
  return {
    name: s(c.name),
    company: s(c.company),
    country: s(c.country),
    email: s(c.email),
    phone: s(c.phone),
    website: s(c.website),
  };
}

function toOverview(value: unknown): ProjectOverview {
  const o = (value && typeof value === "object" ? value : {}) as Loose;
  return { problem: s(o.problem), solution: s(o.solution), results: s(o.results) };
}

export function toShare(value: unknown): ProjectShare {
  const sh = (value && typeof value === "object" ? value : {}) as Loose;
  const flag = (key: "enabled" | "showClient" | "showTeam" | "showTimeline"): boolean =>
    typeof sh[key] === "boolean" ? (sh[key] as boolean) : DEFAULT_PROJECT_SHARE[key];
  return {
    enabled: flag("enabled"),
    token: typeof sh.token === "string" && sh.token ? sh.token : null,
    showClient: flag("showClient"),
    showTeam: flag("showTeam"),
    showTimeline: flag("showTimeline"),
  };
}

function toBudget(value: unknown): ProjectDTO["budget"] {
  if (!value || typeof value !== "object") return null;
  const b = value as Loose;
  const amount = typeof b.amount === "number" && Number.isFinite(b.amount) ? b.amount : null;
  if (amount === null) return null;
  return { amount, currency: s(b.currency) || "USD" };
}

/** Fields shared by the internal and public views. */
function baseFields(p: ProjectRecord) {
  return {
    name: s(p.name),
    tagline: s(p.tagline),
    summary: s(p.summary),
    status: pick(p.status, PROJECT_STATUSES, "planning"),
    type: pick(p.type, PROJECT_TYPES, "web_app"),
    industry: s(p.industry),
    accent: pick(p.accent, PROJECT_ACCENTS, "blue"),
    logoUrl: s(p.logoUrl),
    coverUrl: s(p.coverUrl),
    tags: Array.isArray(p.tags) ? p.tags.map(s).filter(Boolean) : [],
    overview: toOverview(p.overview),
    features: arr(p.features).map(toFeature),
    tech: arr(p.tech).map(toTech),
    metrics: arr(p.metrics).map(toMetric),
    gallery: arr(p.gallery).map(toImage),
    startDate: s(p.startDate),
    launchDate: s(p.launchDate),
  };
}

export function toProjectDTO(p: ProjectRecord, ctx: ProjectContext): ProjectDTO {
  const createdBy = s(p.createdBy);
  return {
    id: String(p._id),
    ...baseFields(p),
    featured: !!p.featured,
    client: toClient(p.client),
    links: arr(p.links).map(toLink),
    credentials: arr(p.credentials).map(toCredential),
    milestones: arr(p.milestones).map(toMilestone),
    team: arr(p.team).map(toMember),
    budget: toBudget(p.budget),
    internalNotes: s(p.internalNotes),
    share: toShare(p.share),
    views: typeof p.views === "number" && p.views > 0 ? p.views : 0,
    createdBy,
    updatedBy: s(p.updatedBy),
    createdAt: iso(p.createdAt),
    updatedAt: iso(p.updatedAt),
    canManage: canManageProject(ctx, createdBy),
  };
}

/**
 * Client-safe view for /showcase. Never includes budget, internal notes, client email/phone,
 * createdBy/updatedBy, the share token, views, or non-public links/logins. Client, timeline and team
 * appear only when the matching share switch is on.
 */
export function toPublicProjectDTO(p: ProjectRecord): PublicProjectDTO {
  const share = toShare(p.share);
  const client = toClient(p.client);
  const hasClient = !!(client.name || client.company || client.country || client.website);
  return {
    ...baseFields(p),
    client:
      share.showClient && hasClient
        ? { name: client.name, company: client.company, country: client.country, website: client.website }
        : null,
    links: arr(p.links).map(toLink).filter((link) => link.isPublic && !!link.url),
    credentials: arr(p.credentials).map(toCredential).filter((cred) => cred.isPublic),
    milestones: share.showTimeline ? arr(p.milestones).map(toMilestone) : [],
    team: share.showTeam ? arr(p.team).map(toMember) : [],
    updatedAt: iso(p.updatedAt),
  };
}
