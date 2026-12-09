import { randomUUID } from "crypto";
import { z } from "zod";
import {
  FEATURE_STATUSES,
  LINK_KINDS,
  MILESTONE_STATUSES,
  PROJECT_ACCENTS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  TECH_GROUPS,
  emptyProjectInput,
  type ProjectClient,
  type ProjectInput,
  type ProjectOverview,
  type ShareInput,
} from "@/lib/projects/types";

/* ------------------------------------------------------------------ */
/* Limits                                                              */
/* ------------------------------------------------------------------ */

export const PROJECT_LIMITS = {
  items: 100,
  tags: 50,
  tag: 40,
  name: 120,
  tagline: 200,
  summary: 1000,
  short: 120,
  title: 160,
  description: 2000,
  longText: 10000,
  notes: 20000,
  url: 2048,
} as const;

/* ------------------------------------------------------------------ */
/* Normalisers                                                         */
/* ------------------------------------------------------------------ */

/**
 * "" stays "". http(s) URLs are kept; a bare host ("example.com", "localhost:3000/x") gets "https://".
 * Any other scheme (javascript:, data:, mailto:, ftp: …) is refused → null.
 * `allowRelative` also accepts site paths such as "/icons/logo.png" (used for images).
 */
export function normalizeUrl(raw: string, opts: { allowRelative?: boolean } = {}): string | null {
  const value = raw.trim();
  if (!value) return "";
  if (/\s/.test(value)) return null;
  if (opts.allowRelative && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) return value;

  let candidate = value;
  if (candidate.startsWith("//")) {
    candidate = `https:${candidate}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(candidate);
    const isHostPort = /^[^/?#:@]+:\d+(?:[/?#]|$)/.test(candidate);
    if (hasScheme && !isHostPort) return null;
    candidate = `https://${candidate}`;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname;
    if (!host || !(host.includes(".") || host.includes(":") || host === "localhost")) return null;
  } catch {
    return null;
  }
  return candidate;
}

/** "" or a real calendar date as YYYY-MM-DD (a full ISO timestamp is cut to its date). Invalid → null. */
export function normalizeYmd(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(value);
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (
    date.getUTCFullYear() !== Number(y) ||
    date.getUTCMonth() !== Number(m) - 1 ||
    date.getUTCDate() !== Number(d)
  ) {
    return null;
  }
  return `${y}-${m}-${d}`;
}

/** Gives every sub-item a non-empty, unique `id` (keeps the client's ids when usable). */
export function ensureIds<T extends { id?: string }>(items: T[]): (Omit<T, "id"> & { id: string })[] {
  const seen = new Set<string>();
  return items.map((item) => {
    let id = typeof item.id === "string" ? item.id.trim() : "";
    if (!id || seen.has(id)) id = randomUUID();
    seen.add(id);
    return { ...item, id };
  });
}

function cleanTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of tags) {
    const value = tag.trim();
    const key = value.toLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Field schemas                                                       */
/* ------------------------------------------------------------------ */

const nullToEmpty = (value: unknown) => (value === null ? "" : value);

function text(max: number) {
  return z.preprocess(
    nullToEmpty,
    z.string({ error: "Must be text" }).trim().max(max, `Must be ${max} characters or fewer`)
  );
}

function url(opts: { allowRelative?: boolean } = {}) {
  return text(PROJECT_LIMITS.url).transform((value, ctx) => {
    const out = normalizeUrl(value, opts);
    if (out === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid web address (http or https)" });
      return z.NEVER;
    }
    return out;
  });
}

const ymd = z
  .preprocess(nullToEmpty, z.string({ error: "Must be a date" }))
  .transform((value, ctx) => {
    const out = normalizeYmd(value);
    if (out === null) {
      ctx.addIssue({ code: "custom", message: "Use a valid date (YYYY-MM-DD)" });
      return z.NEVER;
    }
    return out;
  });

const bool = z.preprocess((value) => (value === null ? false : value), z.boolean({ error: "Must be true or false" }));

const itemId = z.preprocess(
  (value) => (typeof value === "number" ? String(value) : value === null ? undefined : value),
  z.string().max(100).optional()
);

function list<T extends z.ZodType>(item: T, max: number = PROJECT_LIMITS.items) {
  return z.preprocess(
    (value) => (value === null ? [] : value),
    z.array(item, { error: "Must be a list" }).max(max, `You can add up to ${max} items`)
  );
}

const FeatureSchema = z.object({
  id: itemId,
  title: text(PROJECT_LIMITS.title).default(""),
  description: text(PROJECT_LIMITS.description).default(""),
  status: z.enum(FEATURE_STATUSES).default("done"),
});

const TechSchema = z.object({
  id: itemId,
  name: text(80).default(""),
  group: z.enum(TECH_GROUPS).default("tools"),
});

const MetricSchema = z.object({
  id: itemId,
  label: text(80).default(""),
  value: text(40).default(""),
});

const LinkSchema = z.object({
  id: itemId,
  kind: z.enum(LINK_KINDS).default("other"),
  label: text(PROJECT_LIMITS.short).default(""),
  url: url().default(""),
  isPublic: bool.default(false),
});

const CredentialSchema = z.object({
  id: itemId,
  label: text(PROJECT_LIMITS.short).default(""),
  url: url().default(""),
  username: text(200).default(""),
  password: text(500).default(""),
  notes: text(PROJECT_LIMITS.description).default(""),
  isPublic: bool.default(false),
});

const MilestoneSchema = z.object({
  id: itemId,
  title: text(PROJECT_LIMITS.title).default(""),
  date: ymd.default(""),
  status: z.enum(MILESTONE_STATUSES).default("upcoming"),
  description: text(PROJECT_LIMITS.description).default(""),
});

const MemberSchema = z.object({
  id: itemId,
  name: text(PROJECT_LIMITS.short).default(""),
  role: text(PROJECT_LIMITS.short).default(""),
});

const ImageSchema = z.object({
  id: itemId,
  url: url({ allowRelative: true }).default(""),
  caption: text(300).default(""),
});

// Nested objects: every key optional so a PUT can change a single field (merged server-side).
const ClientSchema = z.object({
  name: text(PROJECT_LIMITS.short).optional(),
  company: text(160).optional(),
  country: text(80).optional(),
  email: text(200).optional(),
  phone: text(50).optional(),
  website: url().optional(),
});

const OverviewSchema = z.object({
  problem: text(PROJECT_LIMITS.longText).optional(),
  solution: text(PROJECT_LIMITS.longText).optional(),
  results: text(PROJECT_LIMITS.longText).optional(),
});

const BudgetSchema = z.preprocess(
  (value) => {
    // A cleared amount means "no budget".
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const amount = (value as { amount?: unknown }).amount;
      if (amount === null || amount === undefined || (typeof amount === "string" && amount.trim() === "")) return null;
    }
    return value;
  },
  z
    .object({
      amount: z.preprocess(
        (value) => (typeof value === "string" ? Number(value.replace(/,/g, "").trim()) : value),
        z.number({ error: "Budget must be a number" }).min(0, "Budget can't be negative").max(1e13, "Budget is too large")
      ),
      currency: z
        .preprocess(
          (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
          z.string().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code (e.g. USD)")
        )
        .default("USD"),
    })
    .nullable()
);

/** Every ProjectInput key, all optional (unknown keys such as id/share/views/canManage are stripped). */
const ProjectFieldsSchema = z.object({
  name: text(PROJECT_LIMITS.name).optional(),
  tagline: text(PROJECT_LIMITS.tagline).optional(),
  summary: text(PROJECT_LIMITS.summary).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  type: z.enum(PROJECT_TYPES).optional(),
  industry: text(80).optional(),
  accent: z.enum(PROJECT_ACCENTS).optional(),
  logoUrl: url({ allowRelative: true }).optional(),
  coverUrl: url({ allowRelative: true }).optional(),
  featured: bool.optional(),
  tags: list(z.preprocess((value) => (typeof value === "number" ? String(value) : value), text(PROJECT_LIMITS.tag)), PROJECT_LIMITS.tags).optional(),
  client: ClientSchema.optional(),
  overview: OverviewSchema.optional(),
  features: list(FeatureSchema).optional(),
  tech: list(TechSchema).optional(),
  metrics: list(MetricSchema).optional(),
  links: list(LinkSchema).optional(),
  credentials: list(CredentialSchema).optional(),
  milestones: list(MilestoneSchema).optional(),
  team: list(MemberSchema).optional(),
  gallery: list(ImageSchema).optional(),
  startDate: ymd.optional(),
  launchDate: ymd.optional(),
  budget: BudgetSchema.optional(),
  internalNotes: text(PROJECT_LIMITS.notes).optional(),
});

const ShareInputSchema = z.object({
  enabled: bool.optional(),
  regenerate: bool.optional(),
  showClient: bool.optional(),
  showTeam: bool.optional(),
  showTimeline: bool.optional(),
});

/* ------------------------------------------------------------------ */
/* Error messages                                                      */
/* ------------------------------------------------------------------ */

const FIELD_LABEL: Record<string, string> = {
  name: "Name",
  tagline: "Tagline",
  summary: "Summary",
  status: "Status",
  type: "Type",
  industry: "Industry",
  accent: "Accent colour",
  logoUrl: "Logo",
  coverUrl: "Cover image",
  featured: "Featured",
  tags: "Tag",
  client: "Client",
  overview: "Overview",
  features: "Feature",
  tech: "Technology",
  metrics: "Metric",
  links: "Link",
  credentials: "Login",
  milestones: "Milestone",
  team: "Team member",
  gallery: "Image",
  startDate: "Start date",
  launchDate: "Launch date",
  budget: "Budget",
  internalNotes: "Internal notes",
  enabled: "Sharing",
  regenerate: "Regenerate",
  showClient: "Show client",
  showTeam: "Show team",
  showTimeline: "Show timeline",
  // sub-fields
  title: "title",
  description: "description",
  label: "label",
  url: "URL",
  username: "username",
  password: "password",
  notes: "notes",
  value: "value",
  date: "date",
  role: "role",
  caption: "caption",
  kind: "type",
  group: "group",
  isPublic: "visibility",
  company: "company",
  country: "country",
  email: "email",
  phone: "phone",
  website: "website",
  problem: "problem",
  solution: "solution",
  results: "results",
  amount: "amount",
  currency: "currency",
  id: "id",
};

function describeIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid project data";
  const parts: string[] = [];
  for (const segment of issue.path) {
    if (typeof segment === "number") {
      if (parts.length) parts[parts.length - 1] = `${parts[parts.length - 1]} ${segment + 1}`;
      continue;
    }
    const key = String(segment);
    parts.push(FIELD_LABEL[key] || key);
  }
  return parts.length ? `${parts.join(" – ")}: ${issue.message}` : issue.message;
}

/* ------------------------------------------------------------------ */
/* Public parsers                                                      */
/* ------------------------------------------------------------------ */

export type ParseResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** A validated partial update. Nested client/overview hold only the keys that were sent. */
export type ProjectPatch = Omit<Partial<ProjectInput>, "client" | "overview"> & {
  client?: Partial<ProjectClient>;
  overview?: Partial<ProjectOverview>;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function definedOnly<T extends Record<string, unknown>>(value: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (value[key] !== undefined) out[key] = value[key];
  }
  return out;
}

function parseFields(raw: unknown): ParseResult<ProjectPatch> {
  if (!isPlainObject(raw)) return { ok: false, error: "Invalid request body" };
  const parsed = ProjectFieldsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: describeIssue(parsed.error) };

  const data = parsed.data;
  const patch: ProjectPatch = {};
  if (data.name !== undefined) patch.name = data.name;
  if (data.tagline !== undefined) patch.tagline = data.tagline;
  if (data.summary !== undefined) patch.summary = data.summary;
  if (data.status !== undefined) patch.status = data.status;
  if (data.type !== undefined) patch.type = data.type;
  if (data.industry !== undefined) patch.industry = data.industry;
  if (data.accent !== undefined) patch.accent = data.accent;
  if (data.logoUrl !== undefined) patch.logoUrl = data.logoUrl;
  if (data.coverUrl !== undefined) patch.coverUrl = data.coverUrl;
  if (data.featured !== undefined) patch.featured = data.featured;
  if (data.tags !== undefined) patch.tags = cleanTags(data.tags);
  if (data.client !== undefined) patch.client = definedOnly(data.client);
  if (data.overview !== undefined) patch.overview = definedOnly(data.overview);
  if (data.features !== undefined) patch.features = ensureIds(data.features);
  if (data.tech !== undefined) patch.tech = ensureIds(data.tech);
  if (data.metrics !== undefined) patch.metrics = ensureIds(data.metrics);
  if (data.links !== undefined) patch.links = ensureIds(data.links);
  if (data.credentials !== undefined) patch.credentials = ensureIds(data.credentials);
  if (data.milestones !== undefined) patch.milestones = ensureIds(data.milestones);
  if (data.team !== undefined) patch.team = ensureIds(data.team);
  if (data.gallery !== undefined) patch.gallery = ensureIds(data.gallery);
  if (data.startDate !== undefined) patch.startDate = data.startDate;
  if (data.launchDate !== undefined) patch.launchDate = data.launchDate;
  if (data.budget !== undefined) patch.budget = data.budget;
  if (data.internalNotes !== undefined) patch.internalNotes = data.internalNotes;
  return { ok: true, data: patch };
}

export const UNTITLED_PROJECT = "Untitled project";

/** POST body → a complete ProjectInput (missing keys take the empty defaults; a blank name becomes "Untitled project"). */
export function parseProjectCreate(raw: unknown): ParseResult<ProjectInput> {
  const result = parseFields(raw);
  if (!result.ok) return result;
  const base = emptyProjectInput();
  const { client, overview, ...rest } = result.data;
  const input: ProjectInput = {
    ...base,
    ...rest,
    client: { ...base.client, ...client },
    overview: { ...base.overview, ...overview },
  };
  if (!input.name) input.name = UNTITLED_PROJECT;
  return { ok: true, data: input };
}

/** PUT body → only the provided keys. A provided name must not be blank. */
export function parseProjectUpdate(raw: unknown): ParseResult<ProjectPatch> {
  const result = parseFields(raw);
  if (!result.ok) return result;
  if (result.data.name !== undefined && !result.data.name) return { ok: false, error: "Project name is required" };
  return result;
}

export function parseShareInput(raw: unknown): ParseResult<ShareInput> {
  if (!isPlainObject(raw)) return { ok: false, error: "Invalid request body" };
  const parsed = ShareInputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: describeIssue(parsed.error) };
  return { ok: true, data: definedOnly(parsed.data) };
}

const OBJECT_ID = /^[a-f0-9]{24}$/i;

export function isProjectId(id: unknown): id is string {
  return typeof id === "string" && OBJECT_ID.test(id);
}

/** Public share tokens are base64url (32 chars today); anything else is rejected before touching the DB. */
export function isShareToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(token);
}
