"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  CalendarDays,
  Check,
  Eye,
  ImageIcon,
  KeyRound,
  Layers,
  Lightbulb,
  Link2,
  ListChecks,
  Lock,
  Milestone as MilestoneIcon,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Type,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  FEATURE_STATUSES,
  LINK_KINDS,
  LINK_KIND_LABEL,
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABEL,
  PROJECT_TYPES,
  PROJECT_TYPE_LABEL,
  type LinkKind,
  type ProjectCredential,
  type ProjectDTO,
  type ProjectFeature,
  type ProjectInput,
  type ProjectLink,
  type ProjectMember,
  type ProjectMetric,
  type ProjectMilestone,
} from "@/lib/projects/types";
import { projectsApi } from "@/lib/projects/client";
import { ChipTabs, useShell } from "@/components/shell";
import { Button, Dropdown, EASE_OUT, Input, Modal, SPRING, Textarea, Toggle, cn, useFeedback } from "@/components/crm/ui";
import { DatePicker } from "@/components/crm/pickers";
import { useProjects } from "@/components/projects/ProjectsProvider";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { LogoMark } from "@/components/projects/visuals";
import { FEATURE_STATUS_META, LINK_ICON, MILESTONE_STATUS_META, STATUS_TONE, TYPE_ICON, isValidUrl, normalizeUrl } from "@/components/projects/utils";
import {
  AccentPicker,
  FormField,
  GalleryEditor,
  ImageField,
  ListEditor,
  PasswordInput,
  StatusChips,
  TagInput,
  UrlInput,
  VisibilitySwitch,
  errorRing,
  mobileText,
  uid,
} from "@/components/projects/editor/controls";
import { TechEditor } from "@/components/projects/editor/TechEditor";

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

const SECTIONS = [
  { key: "basics", label: "Basics", icon: Type, description: "Name, status, type, dates and the look of the project." },
  { key: "client", label: "Client", icon: Building2, description: "Who it was built for. Contact details always stay internal." },
  { key: "story", label: "Story", icon: Lightbulb, description: "The case study: challenge, solution and results." },
  { key: "features", label: "Features", icon: ListChecks, description: "What the product does — clients scan this first." },
  { key: "tech", label: "Tech stack", icon: Layers, description: "Frameworks, databases and services, grouped." },
  { key: "metrics", label: "Metrics", icon: BarChart3, description: "Big numbers that prove impact, e.g. “1,200+ vehicles tracked”." },
  { key: "links", label: "Links", icon: Link2, description: "Everything that opens the project. Choose what clients may see." },
  { key: "access", label: "Access", icon: KeyRound, description: "Logins for demos and admin panels. Share demo logins only." },
  { key: "timeline", label: "Timeline", icon: MilestoneIcon, description: "Milestones from kickoff to launch and beyond." },
  { key: "team", label: "Team", icon: Users, description: "The people who built it." },
  { key: "media", label: "Media & gallery", icon: ImageIcon, description: "Logo, cover and screenshots." },
  { key: "internal", label: "Internal", icon: Lock, description: "Budget and private notes — never shown to clients." },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];
const SECTION_KEYS = SECTIONS.map((s) => s.key) as readonly string[];

type Errors = Record<string, string>;

interface SectionProps {
  form: ProjectInput;
  set: <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => void;
  update: (fn: (prev: ProjectInput) => ProjectInput) => void;
  errors: Errors;
  isNew: boolean;
}

function sectionOfError(key: string): SectionKey {
  if (key === "name" || key === "launchDate") return "basics";
  if (key.startsWith("client.")) return "client";
  if (key.startsWith("links.")) return "links";
  if (key.startsWith("credentials.")) return "access";
  if (key.startsWith("features.")) return "features";
  if (key.startsWith("metrics.")) return "metrics";
  if (key.startsWith("milestones.")) return "timeline";
  if (key.startsWith("team.")) return "team";
  if (key === "budget") return "internal";
  return "basics";
}

function sectionFilled(key: SectionKey, f: ProjectInput) {
  switch (key) {
    case "basics":
      return !!f.name.trim();
    case "client":
      return Object.values(f.client).some((v) => v.trim());
    case "story":
      return Object.values(f.overview).some((v) => v.trim());
    case "features":
      return f.features.length > 0;
    case "tech":
      return f.tech.length > 0;
    case "metrics":
      return f.metrics.length > 0;
    case "links":
      return f.links.length > 0;
    case "access":
      return f.credentials.length > 0;
    case "timeline":
      return f.milestones.length > 0;
    case "team":
      return f.team.length > 0;
    case "media":
      return !!(f.logoUrl || f.coverUrl || f.gallery.length);
    case "internal":
      return !!(f.budget || f.internalNotes.trim());
  }
}

/* ------------------------------------------------------------------ */
/* Cleaning & validation                                               */
/* ------------------------------------------------------------------ */

const t = (s: string) => (s || "").trim();

function cleanForm(f: ProjectInput): ProjectInput {
  return {
    ...f,
    name: t(f.name),
    tagline: t(f.tagline),
    summary: t(f.summary),
    industry: t(f.industry),
    tags: f.tags.map(t).filter(Boolean),
    client: {
      name: t(f.client.name),
      company: t(f.client.company),
      country: t(f.client.country),
      email: t(f.client.email),
      phone: t(f.client.phone),
      website: normalizeUrl(f.client.website),
    },
    overview: { problem: t(f.overview.problem), solution: t(f.overview.solution), results: t(f.overview.results) },
    features: f.features.filter((x) => t(x.title) || t(x.description)).map((x) => ({ ...x, title: t(x.title), description: t(x.description) })),
    tech: f.tech.filter((x) => t(x.name)).map((x) => ({ ...x, name: t(x.name) })),
    metrics: f.metrics.filter((x) => t(x.label) || t(x.value)).map((x) => ({ ...x, label: t(x.label), value: t(x.value) })),
    links: f.links.filter((x) => t(x.url) || t(x.label)).map((x) => ({ ...x, label: t(x.label), url: normalizeUrl(x.url) })),
    credentials: f.credentials
      .filter((x) => t(x.label) || t(x.username) || x.password || t(x.url) || t(x.notes))
      .map((x) => ({ ...x, label: t(x.label), url: normalizeUrl(x.url), username: t(x.username), notes: t(x.notes) })),
    milestones: f.milestones.filter((x) => t(x.title) || t(x.description) || x.date).map((x) => ({ ...x, title: t(x.title), description: t(x.description) })),
    team: f.team.filter((x) => t(x.name) || t(x.role)).map((x) => ({ ...x, name: t(x.name), role: t(x.role) })),
    gallery: f.gallery.filter((x) => x.url).map((x) => ({ ...x, caption: t(x.caption) })),
    budget: f.budget && Number.isFinite(f.budget.amount) ? f.budget : null,
    internalNotes: f.internalNotes.replace(/\s+$/, ""),
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f: ProjectInput): Errors {
  const e: Errors = {};
  if (!f.name) e.name = "Give your project a name";
  if (f.startDate && f.launchDate && f.launchDate < f.startDate) e.launchDate = "Launch can't be before the start date";
  if (f.client.email && !EMAIL_RE.test(f.client.email)) e["client.email"] = "Enter a valid email address";
  if (f.client.website && !isValidUrl(f.client.website)) e["client.website"] = "Enter a valid URL";
  for (const l of f.links) {
    if (!l.url) e[`links.${l.id}.url`] = "Add the URL";
    else if (!isValidUrl(l.url)) e[`links.${l.id}.url`] = "Enter a valid URL (https://…)";
  }
  for (const c of f.credentials) {
    if (!c.username && !c.password) e[`credentials.${c.id}.login`] = "Add a username or a password";
    if (c.url && !isValidUrl(c.url)) e[`credentials.${c.id}.url`] = "Enter a valid URL";
  }
  for (const x of f.features) if (!x.title) e[`features.${x.id}.title`] = "Give the feature a title";
  for (const m of f.metrics) {
    if (!m.value) e[`metrics.${m.id}.value`] = "Add a value";
    if (!m.label) e[`metrics.${m.id}.label`] = "Add a label";
  }
  for (const m of f.milestones) if (!m.title) e[`milestones.${m.id}.title`] = "Add a title";
  for (const m of f.team) if (!m.name) e[`team.${m.id}.name`] = "Add a name";
  if (f.budget && f.budget.amount < 0) e.budget = "Budget can't be negative";
  return e;
}

const itemHasError = (errors: Errors, prefix: string, id: string) => Object.keys(errors).some((k) => k.startsWith(`${prefix}.${id}.`));

export function toProjectInput(p: ProjectDTO): ProjectInput {
  return {
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    status: p.status,
    type: p.type,
    industry: p.industry,
    accent: p.accent,
    logoUrl: p.logoUrl,
    coverUrl: p.coverUrl,
    featured: p.featured,
    tags: [...p.tags],
    client: { ...p.client },
    overview: { ...p.overview },
    features: p.features.map((x) => ({ ...x })),
    tech: p.tech.map((x) => ({ ...x })),
    metrics: p.metrics.map((x) => ({ ...x })),
    links: p.links.map((x) => ({ ...x })),
    credentials: p.credentials.map((x) => ({ ...x })),
    milestones: p.milestones.map((x) => ({ ...x })),
    team: p.team.map((x) => ({ ...x })),
    gallery: p.gallery.map((x) => ({ ...x })),
    startDate: p.startDate,
    launchDate: p.launchDate,
    budget: p.budget ? { ...p.budget } : null,
    internalNotes: p.internalNotes,
  };
}

/* ------------------------------------------------------------------ */
/* Section bodies                                                      */
/* ------------------------------------------------------------------ */

const INDUSTRIES = ["Logistics", "Healthcare", "Fintech", "E-commerce", "Education", "Real estate", "Hospitality", "Manufacturing", "Retail", "Media", "Government", "Non-profit"];
const ROLES = ["Project manager", "Tech lead", "Full-stack developer", "Frontend developer", "Backend developer", "Mobile developer", "UI/UX designer", "QA engineer", "DevOps engineer"];
const CURRENCIES = ["USD", "EUR", "GBP", "PKR", "INR", "AED", "SAR", "CAD", "AUD"];
const PUBLIC_BY_DEFAULT: LinkKind[] = ["live", "demo", "ios", "android", "video", "docs"];

function BasicsSection({ form, set, errors, isNew }: SectionProps) {
  return (
    <div className="flex flex-col gap-5">
      <FormField label="Project name" required error={errors.name} htmlFor="pj-name" counter={{ value: form.name.length, max: 120 }}>
        <Input
          id="pj-name"
          autoFocus={isNew}
          value={form.name}
          maxLength={120}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Transport Management System"
          aria-invalid={!!errors.name}
          className={cn("h-11 font-semibold", mobileText, errorRing(errors.name))}
        />
      </FormField>
      <FormField label="Tagline" htmlFor="pj-tagline" counter={{ value: form.tagline.length, max: 140 }} hint="One line under the name — what it is and who it's for.">
        <Input id="pj-tagline" value={form.tagline} maxLength={140} onChange={(e) => set("tagline", e.target.value)} placeholder="Fleet & dispatch platform for 3PL companies" className={mobileText} />
      </FormField>
      <FormField label="Summary" htmlFor="pj-summary" counter={{ value: form.summary.length, max: 400 }} hint="1–3 sentences, used on cards and at the top of the showcase.">
        <Textarea id="pj-summary" rows={3} value={form.summary} maxLength={400} onChange={(e) => set("summary", e.target.value)} placeholder="What the product does and the value it delivers." className={mobileText} />
      </FormField>
      <div className="grid sm:grid-cols-2 gap-4">
        <FormField label="Status">
          <Dropdown
            value={form.status}
            onChange={(v) => set("status", v)}
            label="Status"
            options={PROJECT_STATUSES.map((s) => ({ value: s, label: PROJECT_STATUS_LABEL[s], dot: STATUS_TONE[s].dot }))}
          />
        </FormField>
        <FormField label="Type">
          <Dropdown value={form.type} onChange={(v) => set("type", v)} label="Type" options={PROJECT_TYPES.map((x) => ({ value: x, label: PROJECT_TYPE_LABEL[x], icon: TYPE_ICON[x] }))} />
        </FormField>
        <FormField label="Industry" htmlFor="pj-industry">
          <Input id="pj-industry" list="pj-industries" value={form.industry} onChange={(e) => set("industry", e.target.value)} placeholder="e.g. Logistics" className={mobileText} />
          <datalist id="pj-industries">
            {INDUSTRIES.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </FormField>
        <FormField label="Featured">
          <div className="h-10 flex items-center gap-3 rounded-xl px-3 ring-1 ring-inset ring-slate-200 dark:ring-white/10 bg-white dark:bg-[#0B1120]/60">
            <Star className={cn("w-4 h-4", form.featured ? "text-amber-500 fill-amber-400" : "text-slate-400")} />
            <span className="flex-1 text-[13px] font-semibold text-slate-700 dark:text-slate-200">Pin to “Featured”</span>
            <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Featured project" />
          </div>
        </FormField>
        <FormField label="Start date">
          <DatePicker value={form.startDate} onChange={(v) => set("startDate", v)} placeholder="When work started" />
        </FormField>
        <FormField label="Launch date" error={errors.launchDate}>
          <DatePicker value={form.launchDate} onChange={(v) => set("launchDate", v)} placeholder="Go-live date" min={form.startDate || undefined} />
        </FormField>
      </div>
      <FormField label="Tags" hint="Press Enter or a comma to add. Used for search." htmlFor="pj-tags">
        <TagInput id="pj-tags" value={form.tags} onChange={(v) => set("tags", v)} placeholder="e.g. logistics, gps, dashboard" />
      </FormField>
      <FormField label="Accent colour" hint="Used for the cover, buttons and the client showcase.">
        <AccentPicker value={form.accent} onChange={(v) => set("accent", v)} />
      </FormField>
    </div>
  );
}

function ClientSection({ form, set, errors }: SectionProps) {
  const c = form.client;
  const setClient = (patch: Partial<ProjectInput["client"]>) => set("client", { ...c, ...patch });
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-2xl px-4 py-3 bg-blue-50/70 ring-1 ring-blue-200/70 text-blue-900 dark:bg-blue-500/10 dark:ring-blue-400/20 dark:text-blue-100 text-[13px]">
        <Eye className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          Name, company, country and website appear on the showcase only when you allow it in <b>Share settings</b>. Email and phone are always internal.
        </span>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <FormField label="Contact name" htmlFor="pj-c-name">
          <Input id="pj-c-name" value={c.name} onChange={(e) => setClient({ name: e.target.value })} placeholder="Jane Smith" autoComplete="off" className={mobileText} />
        </FormField>
        <FormField label="Company" htmlFor="pj-c-company">
          <Input id="pj-c-company" value={c.company} onChange={(e) => setClient({ company: e.target.value })} placeholder="Acme Logistics" autoComplete="off" className={mobileText} />
        </FormField>
        <FormField label="Country" htmlFor="pj-c-country">
          <Input id="pj-c-country" value={c.country} onChange={(e) => setClient({ country: e.target.value })} placeholder="United Arab Emirates" autoComplete="off" className={mobileText} />
        </FormField>
        <FormField label="Website" error={errors["client.website"]}>
          <UrlInput value={c.website} onChange={(v) => setClient({ website: v })} error={errors["client.website"]} placeholder="acme.com" ariaLabel="Client website" />
        </FormField>
        <FormField label="Email" htmlFor="pj-c-email" error={errors["client.email"]} hint="Internal only">
          <Input
            id="pj-c-email"
            type="email"
            inputMode="email"
            value={c.email}
            onChange={(e) => setClient({ email: e.target.value })}
            placeholder="jane@acme.com"
            autoComplete="off"
            aria-invalid={!!errors["client.email"]}
            className={cn(mobileText, errorRing(errors["client.email"]))}
          />
        </FormField>
        <FormField label="Phone" htmlFor="pj-c-phone" hint="Internal only">
          <Input id="pj-c-phone" type="tel" inputMode="tel" value={c.phone} onChange={(e) => setClient({ phone: e.target.value })} placeholder="+971 50 000 0000" autoComplete="off" className={mobileText} />
        </FormField>
      </div>
    </div>
  );
}

const STORY_FIELDS: { key: keyof ProjectInput["overview"]; label: string; icon: LucideIcon; tone: string; placeholder: string }[] = [
  { key: "problem", label: "The challenge", icon: Target, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300", placeholder: "What problem did the client have? What was slow, costly or broken?" },
  { key: "solution", label: "What we built", icon: Lightbulb, tone: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300", placeholder: "How does the product solve it? Key modules, workflows and integrations." },
  { key: "results", label: "The results", icon: TrendingUp, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300", placeholder: "What changed after launch? Time saved, revenue, adoption, feedback." },
];

function StorySection({ form, set }: SectionProps) {
  return (
    <div className="flex flex-col gap-4">
      {STORY_FIELDS.map((s, i) => (
        <div key={s.key} className="rounded-2xl p-4 bg-white dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.08] flex flex-col gap-3">
          <label htmlFor={`pj-story-${s.key}`} className="flex items-center gap-3">
            <span className={cn("w-9 h-9 rounded-xl flex items-center justify-center", s.tone)}>
              <s.icon className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-bold tabular-nums text-slate-400">0{i + 1}</span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">{s.label}</span>
          </label>
          <Textarea
            id={`pj-story-${s.key}`}
            rows={4}
            value={form.overview[s.key]}
            onChange={(e) => set("overview", { ...form.overview, [s.key]: e.target.value })}
            placeholder={s.placeholder}
            className={mobileText}
          />
        </div>
      ))}
    </div>
  );
}

function FeaturesSection({ form, set, errors }: SectionProps) {
  return (
    <ListEditor<ProjectFeature>
      items={form.features}
      onChange={(v) => set("features", v)}
      create={() => ({ id: uid(), title: "", description: "", status: "done" })}
      itemTitle={(x) => x.title || "New feature"}
      addLabel="Add feature"
      emptyIcon={ListChecks}
      emptyText="List the key capabilities — e.g. “Live GPS tracking”, “Driver mobile app”, “Automated invoicing”."
      hasError={(x) => itemHasError(errors, "features", x.id)}
      renderItem={(x, update, { isNew }) => (
        <div className="flex flex-col gap-3">
          <FormField label="Title" required error={errors[`features.${x.id}.title`]}>
            <Input autoFocus={isNew} value={x.title} onChange={(e) => update({ title: e.target.value })} placeholder="Live GPS tracking" aria-label="Feature title" className={cn(mobileText, errorRing(errors[`features.${x.id}.title`]))} />
          </FormField>
          <FormField label="Description">
            <Textarea rows={2} value={x.description} onChange={(e) => update({ description: e.target.value })} placeholder="One or two lines on what it does." aria-label="Feature description" className={cn("min-h-[64px]", mobileText)} />
          </FormField>
          <StatusChips
            value={x.status}
            onChange={(v) => update({ status: v })}
            options={FEATURE_STATUSES.map((s) => ({ value: s, label: FEATURE_STATUS_META[s].label, dot: FEATURE_STATUS_META[s].dot }))}
          />
        </div>
      )}
    />
  );
}

function MetricsSection({ form, set, errors }: SectionProps) {
  return (
    <ListEditor<ProjectMetric>
      compact
      items={form.metrics}
      onChange={(v) => set("metrics", v)}
      create={() => ({ id: uid(), label: "", value: "" })}
      itemTitle={(m) => (m.value || m.label ? `${m.value} ${m.label}`.trim() : "New metric")}
      addLabel="Add metric"
      emptyIcon={BarChart3}
      emptyText="Add 2–4 headline numbers, e.g. “1,200+ vehicles tracked”, “40% faster dispatch”, “99.9% uptime”."
      hasError={(m) => itemHasError(errors, "metrics", m.id)}
      renderItem={(m, update, { isNew }) => (
        <div className="grid grid-cols-1 min-[420px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2.5">
          <FormField label="Value" required error={errors[`metrics.${m.id}.value`]}>
            <Input autoFocus={isNew} value={m.value} onChange={(e) => update({ value: e.target.value })} placeholder="1,200+" aria-label="Metric value" className={cn("font-bold", mobileText, errorRing(errors[`metrics.${m.id}.value`]))} />
          </FormField>
          <FormField label="Label" required error={errors[`metrics.${m.id}.label`]}>
            <Input value={m.label} onChange={(e) => update({ label: e.target.value })} placeholder="Vehicles tracked" aria-label="Metric label" className={cn(mobileText, errorRing(errors[`metrics.${m.id}.label`]))} />
          </FormField>
        </div>
      )}
    />
  );
}

function LinksSection({ form, set, update, errors }: SectionProps) {
  const quick: LinkKind[] = ["live", "demo", "admin", "repository", "design", "ios", "android"];
  const add = (kind: LinkKind) =>
    update((f) => ({ ...f, links: [...f.links, { id: uid(), kind, label: "", url: "", isPublic: PUBLIC_BY_DEFAULT.includes(kind) }] }));
  return (
    <ListEditor<ProjectLink>
      items={form.links}
      onChange={(v) => set("links", v)}
      create={() => ({ id: uid(), kind: form.links.some((l) => l.kind === "live") ? "other" : "live", label: "", url: "", isPublic: true })}
      itemTitle={(l) => l.label || LINK_KIND_LABEL[l.kind]}
      addLabel="Add link"
      emptyIcon={Link2}
      emptyText="Add the live site, demo, admin panel, source code, design file or store pages."
      hasError={(l) => itemHasError(errors, "links", l.id)}
      extraActions={
        <div className="flex flex-wrap gap-1.5">
          {quick
            .filter((k) => !form.links.some((l) => l.kind === k))
            .slice(0, 4)
            .map((k) => {
              const Icon = LINK_ICON[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => add(k)}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold ring-1 ring-inset ring-slate-200 dark:ring-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" /> {LINK_KIND_LABEL[k]}
                </button>
              );
            })}
        </div>
      }
      renderItem={(l, upd, { isNew }) => (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] gap-2.5">
            <FormField label="Kind">
              <Dropdown
                value={l.kind}
                onChange={(kind) => upd({ kind })}
                label="Link kind"
                options={LINK_KINDS.map((k) => ({ value: k, label: LINK_KIND_LABEL[k], icon: LINK_ICON[k] }))}
              />
            </FormField>
            <FormField label="Label">
              <Input value={l.label} onChange={(e) => upd({ label: e.target.value })} placeholder={LINK_KIND_LABEL[l.kind]} aria-label="Link label" className={mobileText} />
            </FormField>
          </div>
          <FormField label="URL" required error={errors[`links.${l.id}.url`]}>
            <UrlInput autoFocus={isNew} value={l.url} onChange={(url) => upd({ url })} error={errors[`links.${l.id}.url`]} placeholder="https://app.example.com" ariaLabel="Link URL" />
          </FormField>
          <div className="flex items-center gap-3 flex-wrap">
            <VisibilitySwitch isPublic={l.isPublic} onChange={(isPublic) => upd({ isPublic })} publicLabel="Show to clients" internalLabel="Internal" />
            <span className="text-[11.5px] text-slate-400">{l.isPublic ? "Visible on the client showcase." : "Only your team sees this link."}</span>
          </div>
        </div>
      )}
    />
  );
}

function AccessSection({ form, set, errors }: SectionProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-2xl px-4 py-3 bg-amber-50 ring-1 ring-amber-200/80 text-amber-900 dark:bg-amber-500/10 dark:ring-amber-400/20 dark:text-amber-200 text-[13px]">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          Only mark <b>demo</b> logins as public. Real admin or production credentials should stay internal.
        </span>
      </div>
      <ListEditor<ProjectCredential>
        items={form.credentials}
        onChange={(v) => set("credentials", v)}
        create={() => ({ id: uid(), label: "", url: "", username: "", password: "", notes: "", isPublic: false })}
        itemTitle={(c) => c.label || c.username || "New login"}
        addLabel="Add login"
        emptyIcon={KeyRound}
        emptyText="Add demo or admin logins — e.g. “Admin panel”, “Driver app”, “Customer demo”."
        hasError={(c) => itemHasError(errors, "credentials", c.id)}
        renderItem={(c, upd, { isNew }) => (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <FormField label="Label">
                <Input autoFocus={isNew} value={c.label} onChange={(e) => upd({ label: e.target.value })} placeholder="Admin panel" aria-label="Login label" className={mobileText} />
              </FormField>
              <FormField label="Login URL" error={errors[`credentials.${c.id}.url`]}>
                <UrlInput value={c.url} onChange={(url) => upd({ url })} error={errors[`credentials.${c.id}.url`]} placeholder="https://admin.example.com" ariaLabel="Login URL" />
              </FormField>
              <FormField label="Username / email" error={errors[`credentials.${c.id}.login`]}>
                <Input
                  value={c.username}
                  onChange={(e) => upd({ username: e.target.value })}
                  placeholder="demo@example.com"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-label="Username"
                  className={cn("font-mono", mobileText, errorRing(errors[`credentials.${c.id}.login`]))}
                />
              </FormField>
              <FormField label="Password">
                <PasswordInput value={c.password} onChange={(password) => upd({ password })} placeholder="••••••••" />
              </FormField>
            </div>
            <FormField label="Notes">
              <Input value={c.notes} onChange={(e) => upd({ notes: e.target.value })} placeholder="e.g. Resets nightly · read-only role" aria-label="Login notes" className={mobileText} />
            </FormField>
            <div className="flex items-center gap-3 flex-wrap">
              <VisibilitySwitch isPublic={c.isPublic} onChange={(isPublic) => upd({ isPublic })} publicLabel="Demo · share" internalLabel="Internal" />
              <span className="text-[11.5px] text-slate-400">{c.isPublic ? "Shown on the showcase with copy buttons." : "Never shown to clients."}</span>
            </div>
          </div>
        )}
      />
    </div>
  );
}

function TimelineSection({ form, set, errors }: SectionProps) {
  const sortByDate = () =>
    set(
      "milestones",
      form.milestones.slice().sort((a, b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
      })
    );
  return (
    <ListEditor<ProjectMilestone>
      items={form.milestones}
      onChange={(v) => set("milestones", v)}
      create={() => ({ id: uid(), title: "", date: "", status: "upcoming", description: "" })}
      itemTitle={(m) => m.title || "New milestone"}
      addLabel="Add milestone"
      emptyIcon={MilestoneIcon}
      emptyText="Kickoff, design sign-off, MVP, launch, v2… a timeline shows clients how you deliver."
      hasError={(m) => itemHasError(errors, "milestones", m.id)}
      extraActions={
        form.milestones.length > 1 ? (
          <button
            type="button"
            onClick={sortByDate}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold ring-1 ring-inset ring-slate-200 dark:ring-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5" /> Sort by date
          </button>
        ) : null
      }
      renderItem={(m, upd, { isNew }) => (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_200px] gap-2.5">
            <FormField label="Title" required error={errors[`milestones.${m.id}.title`]}>
              <Input autoFocus={isNew} value={m.title} onChange={(e) => upd({ title: e.target.value })} placeholder="MVP launch" aria-label="Milestone title" className={cn(mobileText, errorRing(errors[`milestones.${m.id}.title`]))} />
            </FormField>
            <FormField label="Date">
              <DatePicker value={m.date} onChange={(date) => upd({ date })} placeholder="Pick a date" />
            </FormField>
          </div>
          <StatusChips value={m.status} onChange={(status) => upd({ status })} options={MILESTONE_STATUSES.map((s) => ({ value: s, label: MILESTONE_STATUS_META[s].label, dot: MILESTONE_STATUS_META[s].dot }))} />
          <FormField label="Description">
            <Textarea rows={2} value={m.description} onChange={(e) => upd({ description: e.target.value })} placeholder="What was delivered?" aria-label="Milestone description" className={cn("min-h-[64px]", mobileText)} />
          </FormField>
        </div>
      )}
    />
  );
}

function TeamSection({ form, set, errors }: SectionProps) {
  return (
    <>
      <ListEditor<ProjectMember>
        compact
        items={form.team}
        onChange={(v) => set("team", v)}
        create={() => ({ id: uid(), name: "", role: "" })}
        itemTitle={(m) => m.name || "New member"}
        addLabel="Add member"
        emptyIcon={Users}
        emptyText="Credit the people who built it — names and roles."
        hasError={(m) => itemHasError(errors, "team", m.id)}
        renderItem={(m, upd, { isNew }) => (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5">
            <FormField label="Name" required error={errors[`team.${m.id}.name`]}>
              <Input autoFocus={isNew} value={m.name} onChange={(e) => upd({ name: e.target.value })} placeholder="Ali Khan" aria-label="Member name" className={cn(mobileText, errorRing(errors[`team.${m.id}.name`]))} />
            </FormField>
            <FormField label="Role">
              <Input list="pj-roles" value={m.role} onChange={(e) => upd({ role: e.target.value })} placeholder="Tech lead" aria-label="Member role" className={mobileText} />
            </FormField>
          </div>
        )}
      />
      <datalist id="pj-roles">
        {ROLES.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
    </>
  );
}

function MediaSection({ form, set, update }: SectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid sm:grid-cols-[auto_minmax(0,1fr)] gap-5 sm:gap-6">
        <FormField label="Logo">
          <ImageField value={form.logoUrl} onChange={(v) => set("logoUrl", v)} shape="square" label="Logo" hint="Square PNG/SVG works best." />
        </FormField>
        <FormField label="Cover image">
          <ImageField value={form.coverUrl} onChange={(v) => set("coverUrl", v)} shape="wide" label="Cover" hint="16:9 hero image. Without one, a soft tint of your accent colour is used." />
        </FormField>
      </div>
      <FormField label={`Screenshots${form.gallery.length ? ` · ${form.gallery.length}` : ""}`} hint="The first screenshot is used as the hero shot on the showcase.">
        <GalleryEditor images={form.gallery} onChange={(v) => set("gallery", v)} onAdd={(img) => update((f) => ({ ...f, gallery: [...f.gallery, img] }))} />
      </FormField>
    </div>
  );
}

function InternalSection({ form, set, errors }: SectionProps) {
  const [amount, setAmount] = React.useState(() => (form.budget ? String(form.budget.amount) : ""));
  const [currency, setCurrency] = React.useState(() => form.budget?.currency || "USD");
  const commit = (text: string, cur: string) => {
    const clean = text.replace(/[^\d.]/g, "");
    if (!clean) set("budget", null);
    else {
      const n = Number(clean);
      if (Number.isFinite(n)) set("budget", { amount: n, currency: cur });
    }
  };
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-2xl px-4 py-3 bg-amber-50 ring-1 ring-amber-200/80 text-amber-900 dark:bg-amber-500/10 dark:ring-amber-400/20 dark:text-amber-200 text-[13px]">
        <Lock className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          <b>Internal only.</b> Nothing in this section is ever shown on the client showcase.
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_120px] sm:grid-cols-[minmax(0,1fr)_160px] gap-2.5 max-w-md">
        <FormField label="Budget" htmlFor="pj-budget" error={errors.budget}>
          <Input
            id="pj-budget"
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.,]/g, "");
              setAmount(v);
              commit(v.replace(/,/g, ""), currency);
            }}
            placeholder="25000"
            className={cn("font-semibold tabular-nums", mobileText)}
          />
        </FormField>
        <FormField label="Currency">
          <Dropdown
            value={currency}
            onChange={(cur) => {
              setCurrency(cur);
              commit(amount.replace(/,/g, ""), cur);
            }}
            label="Currency"
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
        </FormField>
      </div>
      <FormField label="Internal notes" htmlFor="pj-notes" hint="Hosting, renewals, handover details, gotchas…">
        <Textarea id="pj-notes" rows={7} value={form.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} placeholder="Hosted on AWS (me-central-1). Domain renews every March…" className={mobileText} />
      </FormField>
    </div>
  );
}

function SectionBody({ section, ...props }: SectionProps & { section: SectionKey }) {
  switch (section) {
    case "basics":
      return <BasicsSection {...props} />;
    case "client":
      return <ClientSection {...props} />;
    case "story":
      return <StorySection {...props} />;
    case "features":
      return <FeaturesSection {...props} />;
    case "tech":
      return <TechEditor tech={props.form.tech} onChange={(v) => props.set("tech", v)} />;
    case "metrics":
      return <MetricsSection {...props} />;
    case "links":
      return <LinksSection {...props} />;
    case "access":
      return <AccessSection {...props} />;
    case "timeline":
      return <TimelineSection {...props} />;
    case "team":
      return <TeamSection {...props} />;
    case "media":
      return <MediaSection {...props} />;
    case "internal":
      return <InternalSection {...props} />;
  }
}

/* ------------------------------------------------------------------ */
/* Unsaved-changes guard                                               */
/* ------------------------------------------------------------------ */

function useUnsavedGuard(dirty: boolean, skip: React.RefObject<boolean>) {
  const router = useRouter();
  const { confirm } = useFeedback();
  React.useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (skip.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    // In-app links (sidebar, tab bar, breadcrumbs): ask before leaving.
    const onClick = (e: MouseEvent) => {
      if (skip.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      void confirm({
        title: "Discard unsaved changes?",
        message: "You have changes that haven't been saved. Leave this page and lose them?",
        confirmLabel: "Discard changes",
        danger: true,
      }).then((ok) => {
        if (!ok) return;
        skip.current = true;
        router.push(`${url.pathname}${url.search}${url.hash}`);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, skip, confirm, router]);
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function initialSection(): SectionKey {
  if (typeof window === "undefined") return "basics";
  const hash = window.location.hash.slice(1);
  return (SECTION_KEYS.includes(hash) ? hash : "basics") as SectionKey;
}

export function ProjectEditor({ initial, projectId }: { initial: ProjectInput; projectId?: string }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { scrollRef } = useShell();
  const { toast, confirm } = useFeedback();
  const { upsert } = useProjects();
  const isNew = !projectId;

  const [baseline] = React.useState(() => JSON.stringify(initial));
  const [form, setForm] = React.useState<ProjectInput>(initial);
  const [section, setSection] = React.useState<SectionKey>(initialSection);
  const [showErrors, setShowErrors] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const skipGuard = React.useRef(false);

  const dirty = React.useMemo(() => JSON.stringify(form) !== baseline, [form, baseline]);
  const errors = React.useMemo(() => (showErrors ? validate(cleanForm(form)) : {}), [form, showErrors]);
  const errorSections = React.useMemo(() => new Set(Object.keys(errors).map(sectionOfError)), [errors]);
  useUnsavedGuard(dirty && !saving, skipGuard);

  const set = React.useCallback(<K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => setForm((f) => ({ ...f, [key]: value })), []);
  const update = React.useCallback((fn: (prev: ProjectInput) => ProjectInput) => setForm(fn), []);

  const backHref = isNew ? "/projects" : `/projects/${projectId}`;
  const index = SECTIONS.findIndex((s) => s.key === section);
  const current = SECTIONS[index];
  const prev = SECTIONS[index - 1];
  const next = SECTIONS[index + 1];

  const goTo = (key: SectionKey) => {
    setSection(key);
    window.history.replaceState(window.history.state, "", `#${key}`);
    scrollRef.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const save = async () => {
    if (saving) return;
    const cleaned = cleanForm(form);
    const errs = validate(cleaned);
    const keys = Object.keys(errs);
    if (keys.length) {
      setShowErrors(true);
      goTo(sectionOfError(keys[0]));
      toast(keys.length === 1 ? errs[keys[0]] : `Please fix ${keys.length} highlighted fields`, "error");
      return;
    }
    setSaving(true);
    try {
      const { project } = projectId ? await projectsApi.update(projectId, cleaned) : await projectsApi.create(cleaned);
      upsert(project);
      skipGuard.current = true;
      toast(isNew ? "Project created" : "Changes saved");
      router.push(`/projects/${project.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't save the project", "error");
      setSaving(false);
    }
  };

  const cancel = async () => {
    if (dirty) {
      const ok = await confirm({ title: "Discard unsaved changes?", message: "Your edits to this project will be lost.", confirmLabel: "Discard changes", danger: true });
      if (!ok) return;
    }
    skipGuard.current = true;
    router.push(backHref);
  };

  // ⌘S / Ctrl+S saves.
  const onSaveShortcut = React.useEffectEvent((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void save();
    }
  });
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => onSaveShortcut(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const previewProject = { ...form, name: form.name || "Untitled project" };

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6 lg:pt-8">
      {/* Header */}
      <header className="flex flex-col gap-3 mb-4 sm:mb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-[13px] font-semibold">
          <Link href="/projects" className="inline-flex items-center gap-1.5 h-8 pr-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Projects
          </Link>
          {!isNew && (
            <>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <Link href={backHref} className="truncate text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                {initial.name || "Project"}
              </Link>
            </>
          )}
        </nav>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE_OUT }} className="flex items-center gap-3.5">
          <LogoMark name={form.name || (isNew ? "New project" : "Project")} logoUrl={form.logoUrl} accent={form.accent} size={52} />
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white truncate">
              {isNew ? "New project" : form.name || "Untitled project"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">{isNew ? "Document what you built — the more you add, the better the showcase." : "Edit details, links and media."}</p>
          </div>
          <Button icon={Eye} onClick={() => setPreviewOpen(true)} className="2xl:hidden shrink-0" aria-label="Preview card">
            <span className="hidden sm:inline">Preview</span>
          </Button>
        </motion.div>
      </header>

      {/* Mobile section tabs */}
      <div className="lg:hidden sticky top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 py-2.5 mb-4 glass border-b border-slate-200/70 dark:border-white/[0.07]">
        <ChipTabs
          items={SECTIONS.map((s) => (errorSections.has(s.key) ? { value: s.key, label: s.label, dotClassName: "bg-rose-500" } : { value: s.key, label: s.label, icon: s.icon }))}
          value={section}
          onChange={goTo}
          className="-mx-4 px-4 sm:-mx-6 sm:px-6"
        />
      </div>

      <div className="flex gap-6 xl:gap-8 items-start">
        {/* Desktop rail */}
        <nav aria-label="Editor sections" className="hidden lg:flex w-52 xl:w-56 shrink-0 sticky top-4 flex-col gap-0.5">
          {SECTIONS.map((s) => {
            const active = s.key === section;
            const hasErr = errorSections.has(s.key);
            const filled = sectionFilled(s.key, form);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => goTo(s.key)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group relative w-full flex items-center gap-2.5 h-10 px-3 rounded-xl text-[13px] font-semibold text-left cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
                  active ? "text-blue-700 dark:text-blue-200" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05]"
                )}
              >
                {active && <motion.span layoutId="pj-editor-rail" transition={SPRING} className="absolute inset-0 rounded-xl bg-blue-50 dark:bg-blue-500/[0.14] ring-1 ring-inset ring-blue-200/70 dark:ring-blue-400/20" />}
                <s.icon className={cn("relative w-4 h-4 shrink-0", active ? "text-blue-600 dark:text-blue-400" : "text-slate-400")} />
                <span className="relative flex-1 truncate">{s.label}</span>
                {hasErr ? (
                  <span className="relative w-2 h-2 rounded-full bg-rose-500" aria-label="Has errors" />
                ) : filled ? (
                  <Check className="relative w-3.5 h-3.5 text-emerald-500" aria-label="Has content" />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Section */}
        <div className="flex-1 min-w-0 max-w-3xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={section}
              id={section}
              initial={reduce ? false : { opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -14, transition: { duration: 0.12 } }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="surface-card p-4 sm:p-6"
              aria-labelledby={`pj-sec-${section}`}
            >
              <div className="flex items-start gap-3.5 mb-5 sm:mb-6">
                <span className="w-11 h-11 shrink-0 rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center">
                  <current.icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Step {index + 1} of {SECTIONS.length}
                  </div>
                  <h2 id={`pj-sec-${section}`} className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {current.label}
                  </h2>
                  <p className="text-[13px] text-slate-500 dark:text-slate-400">{current.description}</p>
                </div>
              </div>

              <SectionBody section={section} form={form} set={set} update={update} errors={errors} isNew={isNew} />

              <div className="mt-7 pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center gap-2">
                {prev ? (
                  <button
                    type="button"
                    onClick={() => goTo(prev.key)}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-[13px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer min-w-0"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" /> <span className="truncate">{prev.label}</span>
                  </button>
                ) : (
                  <span />
                )}
                {next && (
                  <button
                    type="button"
                    onClick={() => goTo(next.key)}
                    className="ml-auto inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-[13px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 cursor-pointer min-w-0"
                  >
                    <span className="truncate">Next: {next.label}</span> <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        {/* Live preview (very wide screens) */}
        <aside className="hidden 2xl:flex w-[320px] shrink-0 sticky top-4 flex-col gap-3">
          <div className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
            <Sparkles className="w-3.5 h-3.5" /> Live preview
          </div>
          <ProjectCard project={previewProject} preview />
          <p className="px-1 text-[11.5px] text-slate-400">This is how the project appears in your portfolio.</p>
        </aside>
      </div>

      {/* Sticky save bar (the mobile tab bar is hidden while editing) */}
      <div className="sticky z-30 bottom-[calc(12px+var(--safe-bottom))] lg:bottom-5 mt-5 pointer-events-none">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ ...SPRING, delay: 0.1 }}
          className="pointer-events-auto max-w-3xl lg:ml-[calc(13rem+1.5rem)] xl:ml-[calc(14rem+2rem)] bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl rounded-2xl ring-1 ring-slate-200/80 dark:ring-white/10 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)] flex items-center gap-2 p-2 pl-3.5"
        >
          <span className="flex items-center gap-2 min-w-0 flex-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className={cn("w-2 h-2 rounded-full shrink-0", dirty ? "bg-amber-500" : "bg-emerald-500")} />
            <span className="truncate">{dirty ? (isNew ? "Not saved yet" : "Unsaved changes") : isNew ? "Start with a name" : "No changes"}</span>
            <kbd className="hidden lg:inline-flex h-5 px-1.5 items-center rounded-md bg-slate-100 dark:bg-white/[0.06] text-[10px] font-bold text-slate-400">Ctrl S</kbd>
          </span>
          <Button variant="ghost" onClick={() => void cancel()} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" icon={isNew ? Plus : Save} loading={saving} onClick={() => void save()}>
            {isNew ? "Create project" : "Save"}
          </Button>
        </motion.div>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Card preview" description="How this project appears in your portfolio." icon={Eye} size="sm">
        <ProjectCard project={previewProject} preview />
      </Modal>
    </div>
  );
}
