import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  FEATURE_STATUSES,
  LINK_KINDS,
  MILESTONE_STATUSES,
  PROJECT_ACCENTS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  TECH_GROUPS,
  type ProjectInput,
} from "@/lib/projects/types";

/**
 * Projects (portfolio) — business workspace only. See src/lib/projects/types.ts for the API contract.
 * Sub-records keep their own string `id` (no Mongo _id) so the UI can reorder/edit them.
 */

export interface IProjectShare {
  enabled: boolean;
  /** Absent/null until sharing is first enabled. */
  token?: string | null;
  showClient: boolean;
  showTeam: boolean;
  showTimeline: boolean;
}

export interface IProject extends ProjectInput {
  portal: "business";
  share: IProjectShare;
  views: number;
  createdBy: string;
  updatedBy: string;
}

/** Shape returned by `.lean()` / `.toObject()`. Older or partial documents may miss fields, so treat as loose. */
export type ProjectRecord = Partial<IProject> & {
  _id: Types.ObjectId | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export const DEFAULT_PROJECT_SHARE: IProjectShare = {
  enabled: false,
  showClient: true,
  showTeam: false,
  showTimeline: true,
};

const str = (extra: Record<string, unknown> = {}) => ({ type: String, default: "", ...extra });

const LinkSchema = new Schema(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: LINK_KINDS, default: "other" },
    label: str(),
    url: str(),
    isPublic: { type: Boolean, default: false },
  },
  { _id: false }
);

const CredentialSchema = new Schema(
  {
    id: { type: String, required: true },
    label: str(),
    url: str(),
    username: str(),
    password: str(),
    notes: str(),
    isPublic: { type: Boolean, default: false },
  },
  { _id: false }
);

const FeatureSchema = new Schema(
  {
    id: { type: String, required: true },
    title: str(),
    description: str(),
    status: { type: String, enum: FEATURE_STATUSES, default: "done" },
  },
  { _id: false }
);

const TechSchema = new Schema(
  {
    id: { type: String, required: true },
    name: str(),
    group: { type: String, enum: TECH_GROUPS, default: "tools" },
  },
  { _id: false }
);

const MetricSchema = new Schema(
  {
    id: { type: String, required: true },
    label: str(),
    value: str(),
  },
  { _id: false }
);

const MilestoneSchema = new Schema(
  {
    id: { type: String, required: true },
    title: str(),
    date: str(),
    status: { type: String, enum: MILESTONE_STATUSES, default: "upcoming" },
    description: str(),
  },
  { _id: false }
);

const MemberSchema = new Schema(
  {
    id: { type: String, required: true },
    name: str(),
    role: str(),
  },
  { _id: false }
);

const ImageSchema = new Schema(
  {
    id: { type: String, required: true },
    url: str(),
    caption: str(),
  },
  { _id: false }
);

const ClientSchema = new Schema(
  {
    name: str(),
    company: str(),
    country: str(),
    email: str(),
    phone: str(),
    website: str(),
  },
  { _id: false }
);

const OverviewSchema = new Schema(
  {
    problem: str(),
    solution: str(),
    results: str(),
  },
  { _id: false }
);

const BudgetSchema = new Schema(
  {
    amount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "USD" },
  },
  { _id: false }
);

const ShareSchema = new Schema(
  {
    enabled: { type: Boolean, default: DEFAULT_PROJECT_SHARE.enabled },
    // No default: the field stays absent until a token is issued (see the partial unique index below).
    token: { type: String },
    showClient: { type: Boolean, default: DEFAULT_PROJECT_SHARE.showClient },
    showTeam: { type: Boolean, default: DEFAULT_PROJECT_SHARE.showTeam },
    showTimeline: { type: Boolean, default: DEFAULT_PROJECT_SHARE.showTimeline },
  },
  { _id: false }
);

const ProjectSchema = new Schema(
  {
    portal: { type: String, enum: ["business"], default: "business", required: true },
    name: { type: String, required: true, trim: true },
    tagline: str(),
    summary: str(),
    status: { type: String, enum: PROJECT_STATUSES, default: "planning" },
    // A field literally called "type" must be declared as { type: { type: String } }.
    type: { type: String, enum: PROJECT_TYPES, default: "web_app" },
    industry: str(),
    accent: { type: String, enum: PROJECT_ACCENTS, default: "blue" },
    logoUrl: str(),
    coverUrl: str(),
    featured: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    client: { type: ClientSchema, default: () => ({}) },
    overview: { type: OverviewSchema, default: () => ({}) },
    features: { type: [FeatureSchema], default: [] },
    tech: { type: [TechSchema], default: [] },
    metrics: { type: [MetricSchema], default: [] },
    links: { type: [LinkSchema], default: [] },
    credentials: { type: [CredentialSchema], default: [] },
    milestones: { type: [MilestoneSchema], default: [] },
    team: { type: [MemberSchema], default: [] },
    gallery: { type: [ImageSchema], default: [] },
    startDate: str(),
    launchDate: str(),
    budget: { type: BudgetSchema, default: null },
    internalNotes: str(),
    share: { type: ShareSchema, default: () => ({}) },
    views: { type: Number, default: 0, min: 0 },
    createdBy: str(),
    updatedBy: str(),
  },
  { timestamps: true, minimize: false }
);

// Portfolio listing: featured first, then most recently updated.
ProjectSchema.index({ portal: 1, featured: -1, updatedAt: -1 });
ProjectSchema.index({ portal: 1, status: 1 });
// Public showcase lookups. Unique only where a token exists (a partial index also ignores explicit nulls,
// which a plain sparse index would not).
ProjectSchema.index(
  { "share.token": 1 },
  { unique: true, partialFilterExpression: { "share.token": { $type: "string" } } }
);

export const Project: Model<IProject> =
  (models.Project as Model<IProject> | undefined) || model<IProject>("Project", ProjectSchema, "projects");
