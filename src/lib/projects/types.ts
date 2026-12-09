/**
 * Projects (portfolio) module — shared contract between the API and the UI.
 * Business workspace only. A project is a rich, client-presentable record of something
 * the team built: links to open it, demo logins, features, tech, timeline, screenshots.
 *
 * API (all JSON, all business-portal only unless marked public):
 *   GET    /api/projects                     → { success, projects: ProjectDTO[], stats: ProjectStats }
 *          query: q (search name/tagline/client/tags/tech), status, type
 *   POST   /api/projects        ProjectInput → { success, project: ProjectDTO }
 *   GET    /api/projects/:id                 → { success, project: ProjectDTO }
 *   PUT    /api/projects/:id    Partial<ProjectInput> → { success, project: ProjectDTO }
 *   DELETE /api/projects/:id                 → { success }            (admin or creator)
 *   POST   /api/projects/:id/duplicate       → { success, project: ProjectDTO }
 *   PUT    /api/projects/:id/share  ShareInput → { success, share: ProjectShare }   (admin or creator)
 *   POST   /api/projects/sample              → { success, project: ProjectDTO }  (creates a fully filled
 *          example — "Transport Management System" — so a new workspace can see what a great entry looks like)
 *   GET    /api/showcase/:token   (PUBLIC)   → { success, project: PublicProjectDTO }
 * Public page (no login): /showcase/:token — a server component that calls
 *   `getPublicProjectByToken(token: string): Promise<PublicProjectDTO | null>` from "@/lib/projects/service"
 *   (returns null when sharing is off / token unknown; increments `views`).
 * Errors: { success: false, error: string } with 400/403/404/500.
 * Images: upload with POST /api/upload (FormData "file") → { url }, then store the URL.
 */

export const PROJECT_STATUSES = ["planning", "in_progress", "testing", "live", "maintenance", "on_hold", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In development",
  testing: "Testing / QA",
  live: "Live",
  maintenance: "Maintenance",
  on_hold: "On hold",
  archived: "Archived",
};

export const PROJECT_TYPES = ["web_app", "mobile_app", "saas", "website", "ecommerce", "desktop", "api", "ai", "other"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];
export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  web_app: "Web application",
  mobile_app: "Mobile app",
  saas: "SaaS platform",
  website: "Website",
  ecommerce: "E-commerce",
  desktop: "Desktop app",
  api: "API / Backend",
  ai: "AI / Automation",
  other: "Other",
};

export const LINK_KINDS = ["live", "staging", "demo", "admin", "repository", "design", "docs", "api", "android", "ios", "video", "other"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];
export const LINK_KIND_LABEL: Record<LinkKind, string> = {
  live: "Live site",
  staging: "Staging",
  demo: "Demo",
  admin: "Admin panel",
  repository: "Source code",
  design: "Design file",
  docs: "Documentation",
  api: "API docs",
  android: "Google Play",
  ios: "App Store",
  video: "Video walkthrough",
  other: "Link",
};

export const TECH_GROUPS = ["frontend", "backend", "database", "mobile", "cloud", "integrations", "tools"] as const;
export type TechGroup = (typeof TECH_GROUPS)[number];
export const TECH_GROUP_LABEL: Record<TechGroup, string> = {
  frontend: "Frontend",
  backend: "Backend",
  database: "Database",
  mobile: "Mobile",
  cloud: "Cloud & DevOps",
  integrations: "Integrations",
  tools: "Tools",
};

export const FEATURE_STATUSES = ["done", "in_progress", "planned"] as const;
export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export const MILESTONE_STATUSES = ["done", "in_progress", "upcoming"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

/** Cover/accent palette — matches the colour names in components/crm/theme.ts. */
export const PROJECT_ACCENTS = ["blue", "indigo", "violet", "fuchsia", "rose", "orange", "amber", "emerald", "teal", "cyan", "slate"] as const;
export type ProjectAccent = (typeof PROJECT_ACCENTS)[number];

/* Sub-records: every item has a client-generated `id` (crypto.randomUUID) so lists can be reordered/edited. */

export interface ProjectLink {
  id: string;
  kind: LinkKind;
  label: string;
  url: string;
  /** Shown on the public client showcase. */
  isPublic: boolean;
}

export interface ProjectCredential {
  id: string;
  /** e.g. "Admin", "Driver app", "Customer demo". */
  label: string;
  url: string;
  username: string;
  password: string;
  notes: string;
  /** Demo logins can be shared with the client; real ones stay internal. */
  isPublic: boolean;
}

export interface ProjectFeature {
  id: string;
  title: string;
  description: string;
  status: FeatureStatus;
}

export interface ProjectTech {
  id: string;
  name: string;
  group: TechGroup;
}

export interface ProjectMetric {
  id: string;
  /** e.g. "Vehicles tracked" */
  label: string;
  /** e.g. "1,200+" */
  value: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  /** YYYY-MM-DD or "" */
  date: string;
  status: MilestoneStatus;
  description: string;
}

export interface ProjectMember {
  id: string;
  name: string;
  role: string;
}

export interface ProjectImage {
  id: string;
  url: string;
  caption: string;
}

export interface ProjectClient {
  name: string;
  company: string;
  country: string;
  /** Internal contact details — never exposed publicly. */
  email: string;
  phone: string;
  website: string;
}

export interface ProjectOverview {
  /** Case-study style write-up: the client's problem … */
  problem: string;
  /** … what we built … */
  solution: string;
  /** … and the outcome. */
  results: string;
}

export interface ProjectShare {
  enabled: boolean;
  /** Unguessable token for /showcase/:token (null until first enabled). */
  token: string | null;
  /** Show client name/company on the public page. */
  showClient: boolean;
  /** Show team members on the public page. */
  showTeam: boolean;
  /** Show the timeline/milestones on the public page. */
  showTimeline: boolean;
}

export interface ProjectDTO {
  id: string;
  name: string;
  /** One-liner under the name, e.g. "Fleet & dispatch platform for 3PL companies". */
  tagline: string;
  /** 1–3 sentence description used on cards. */
  summary: string;
  status: ProjectStatus;
  type: ProjectType;
  /** Free text, e.g. "Logistics", "Healthcare". */
  industry: string;
  accent: ProjectAccent;
  logoUrl: string;
  coverUrl: string;
  featured: boolean;
  tags: string[];
  client: ProjectClient;
  overview: ProjectOverview;
  features: ProjectFeature[];
  tech: ProjectTech[];
  metrics: ProjectMetric[];
  links: ProjectLink[];
  credentials: ProjectCredential[];
  milestones: ProjectMilestone[];
  team: ProjectMember[];
  gallery: ProjectImage[];
  /** YYYY-MM-DD or "" */
  startDate: string;
  /** YYYY-MM-DD or "" */
  launchDate: string;
  /** Internal only. */
  budget: { amount: number; currency: string } | null;
  /** Internal only. */
  internalNotes: string;
  share: ProjectShare;
  /** Public showcase page views. */
  views: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  /** Computed per request: the current user may delete / change sharing. */
  canManage: boolean;
}

/** What the API accepts on create/update (server fills ids for sub-items that lack one). */
export type ProjectInput = Omit<ProjectDTO, "id" | "share" | "views" | "createdBy" | "updatedBy" | "createdAt" | "updatedAt" | "canManage">;

export interface ShareInput {
  enabled?: boolean;
  /** Issue a new token (old links stop working). */
  regenerate?: boolean;
  showClient?: boolean;
  showTeam?: boolean;
  showTimeline?: boolean;
}

/** Client-safe view for /showcase: no budget, notes, client contact details, or non-public links/credentials. */
export interface PublicProjectDTO {
  name: string;
  tagline: string;
  summary: string;
  status: ProjectStatus;
  type: ProjectType;
  industry: string;
  accent: ProjectAccent;
  logoUrl: string;
  coverUrl: string;
  tags: string[];
  /** Present only when share.showClient. */
  client: { name: string; company: string; country: string; website: string } | null;
  overview: ProjectOverview;
  features: ProjectFeature[];
  tech: ProjectTech[];
  metrics: ProjectMetric[];
  links: ProjectLink[];
  credentials: ProjectCredential[];
  /** Empty unless share.showTimeline. */
  milestones: ProjectMilestone[];
  /** Empty unless share.showTeam. */
  team: ProjectMember[];
  gallery: ProjectImage[];
  startDate: string;
  launchDate: string;
  updatedAt: string;
}

export interface ProjectStats {
  total: number;
  byStatus: Record<ProjectStatus, number>;
  featured: number;
  shared: number;
}

export function emptyProjectInput(): ProjectInput {
  return {
    name: "",
    tagline: "",
    summary: "",
    status: "planning",
    type: "web_app",
    industry: "",
    accent: "blue",
    logoUrl: "",
    coverUrl: "",
    featured: false,
    tags: [],
    client: { name: "", company: "", country: "", email: "", phone: "", website: "" },
    overview: { problem: "", solution: "", results: "" },
    features: [],
    tech: [],
    metrics: [],
    links: [],
    credentials: [],
    milestones: [],
    team: [],
    gallery: [],
    startDate: "",
    launchDate: "",
    budget: null,
    internalNotes: "",
  };
}
