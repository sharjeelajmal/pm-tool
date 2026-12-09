// Public, client-facing project showcase. Server component: interactive bits are small
// client islands (nav, reveal-on-scroll, gallery lightbox, copy buttons).
import * as React from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CircleCheck,
  Globe,
  KeyRound,
  Lightbulb,
  MapPin,
  Milestone as MilestoneIcon,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { LINK_KIND_LABEL, PROJECT_TYPE_LABEL, TECH_GROUPS, TECH_GROUP_LABEL, type PublicProjectDTO } from "@/lib/projects/types";
import { FloatingShapes, Img, LogoMark, StatusPill } from "@/components/projects/visuals";
import {
  FEATURE_STATUS_META,
  LINK_ICON,
  MILESTONE_STATUS_META,
  TECH_ICON,
  TYPE_ICON,
  accentOf,
  ctaLabel,
  ctaLinks,
  cx,
  fmtDate,
  fmtMonth,
  fmtTimestamp,
  hostOf,
  initialsOf,
  liveLinkOf,
  meshStyle,
} from "@/components/projects/utils";
import { CredentialCard, GalleryGrid, LinkCard } from "@/components/projects/widgets";
import { Reveal, ShowcaseNav } from "@/components/projects/showcase/ShowcaseClient";

function SectionHeading({ eyebrow, title, lede, accentText }: { eyebrow: string; title: string; lede?: string; accentText: string }) {
  return (
    <div className="max-w-2xl mb-8 sm:mb-12">
      <div className={cx("text-xs font-bold uppercase tracking-[0.18em]", accentText)}>{eyebrow}</div>
      <h2 className="mt-2.5 text-[28px] sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white">{title}</h2>
      {lede && <p className="mt-3 text-[15px] sm:text-base text-slate-500 dark:text-slate-400">{lede}</p>}
    </div>
  );
}

const STORY: { key: "problem" | "solution" | "results"; label: string; icon: LucideIcon; tone: string }[] = [
  { key: "problem", label: "The challenge", icon: Target, tone: "from-rose-500 to-orange-500" },
  { key: "solution", label: "What we built", icon: Lightbulb, tone: "from-blue-500 to-indigo-600" },
  { key: "results", label: "The results", icon: TrendingUp, tone: "from-emerald-500 to-teal-600" },
];

const AVATAR_TONES = ["from-blue-500 to-indigo-500", "from-violet-500 to-fuchsia-500", "from-emerald-400 to-teal-500", "from-amber-400 to-orange-500", "from-rose-500 to-pink-500", "from-cyan-400 to-blue-500"];

export function ShowcaseView({ project: p }: { project: PublicProjectDTO }) {
  const a = accentOf(p.accent);
  const ctas = ctaLinks(p.links, 2);
  const live = liveLinkOf(p.links);
  const heroImage = p.coverUrl || p.gallery[0]?.url || "";
  const story = STORY.filter((s) => p.overview[s.key]?.trim());
  const techGroups = TECH_GROUPS.map((g) => ({ group: g, items: p.tech.filter((t) => t.group === g) })).filter((g) => g.items.length > 0);
  const TypeIcon = TYPE_ICON[p.type] || TYPE_ICON.other;
  const firstMetric = p.metrics[0];
  const hasAccess = p.links.length > 0 || p.credentials.length > 0;

  const sections = [
    story.length > 0 && { id: "story", label: "Story" },
    p.features.length > 0 && { id: "features", label: "Features" },
    p.tech.length > 0 && { id: "tech", label: "Tech" },
    p.gallery.length > 0 && { id: "screens", label: "Screens" },
    hasAccess && { id: "try", label: "Try it" },
    p.milestones.length > 0 && { id: "timeline", label: "Timeline" },
    p.team.length > 0 && { id: "team", label: "Team" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip bg-[var(--app-bg)] text-slate-900 dark:text-slate-100 font-sans">
      <ShowcaseNav name={p.name} logoUrl={p.logoUrl} accent={p.accent} sections={sections} cta={live ? { href: live.url, label: live.kind === "live" ? "Open live" : "Try the demo" } : null} />

      {/* ------------------------------------------------------------ Hero */}
      <header id="top" className="relative isolate overflow-hidden text-white">
        <div aria-hidden className="absolute inset-0 -z-10" style={meshStyle(p.accent)}>
          <FloatingShapes dense />
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-32 -z-10 bg-gradient-to-b from-transparent to-[var(--app-bg)]" />

        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-[calc(6.5rem+var(--safe-top))] sm:pt-[calc(8rem+var(--safe-top))] pb-24 sm:pb-32 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-14 items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 animate-fade-up">
              <StatusPill status={p.status} onMedia />
              <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11.5px] font-bold bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md">
                <TypeIcon className="w-3.5 h-3.5" /> {PROJECT_TYPE_LABEL[p.type]}
              </span>
              {p.industry && <span className="inline-flex items-center h-7 px-2.5 rounded-full text-[11.5px] font-bold bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md">{p.industry}</span>}
            </div>
            <div className="mt-6 flex items-center gap-4 animate-fade-up [animation-delay:80ms]">
              <LogoMark name={p.name} logoUrl={p.logoUrl} accent={p.accent} size={64} glass={!p.logoUrl} />
              {p.client?.company && (
                <span className="text-sm font-semibold text-white/80">
                  Built for <span className="text-white">{p.client.company}</span>
                </span>
              )}
            </div>
            <h1 className="mt-5 text-[40px] leading-[1.02] sm:text-6xl lg:text-[64px] font-extrabold tracking-tight break-words [text-shadow:0_2px_30px_rgba(0,0,0,0.25)] animate-fade-up [animation-delay:140ms]">
              {p.name}
            </h1>
            {p.tagline && <p className="mt-4 text-lg sm:text-xl text-white/90 max-w-xl animate-fade-up [animation-delay:200ms]">{p.tagline}</p>}
            {p.summary && <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-white/75 max-w-xl animate-fade-up [animation-delay:240ms]">{p.summary}</p>}

            <div className="mt-8 flex flex-col min-[420px]:flex-row flex-wrap gap-3 animate-fade-up [animation-delay:300ms]">
              {ctas.map((link, i) => {
                const Icon = LINK_ICON[link.kind];
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cx(
                      "group inline-flex items-center justify-center gap-2 h-13 px-6 rounded-2xl text-[15px] font-bold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
                      i === 0
                        ? "bg-white text-slate-900 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.7)] hover:-translate-y-0.5"
                        : "bg-white/15 text-white ring-1 ring-inset ring-white/35 backdrop-blur-md hover:bg-white/25"
                    )}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    {ctaLabel(link)}
                    <ArrowUpRight className="w-[18px] h-[18px] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                );
              })}
              {ctas.length === 0 && sections[0] && (
                <a
                  href={`#${sections[0].id}`}
                  className="inline-flex items-center justify-center gap-2 h-13 px-6 rounded-2xl text-[15px] font-bold bg-white text-slate-900 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.7)] hover:-translate-y-0.5 transition-all"
                >
                  Explore the project <ArrowDown className="w-[18px] h-[18px]" />
                </a>
              )}
            </div>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-white/75 animate-fade-up [animation-delay:360ms]">
              {p.launchDate && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4" /> Launched {fmtMonth(p.launchDate)}
                </span>
              )}
              {p.client?.country && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> {p.client.country}
                </span>
              )}
              {p.tech.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> {p.tech.slice(0, 3).map((t) => t.name).join(" · ")}
                </span>
              )}
            </div>
          </div>

          {/* Product mockup */}
          <div className="relative animate-fade-up [animation-delay:220ms]">
            <div className="relative lg:[transform:perspective(1800px)_rotateY(-9deg)_rotateX(3deg)]">
              <div className="relative rounded-[22px] p-2 bg-white/15 ring-1 ring-white/30 backdrop-blur-xl shadow-[0_50px_100px_-40px_rgba(15,23,42,0.9)]">
                <div className="flex items-center gap-2 px-2.5 pt-1 pb-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-300/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                  <span className="ml-2 flex-1 min-w-0 h-6 rounded-lg bg-white/15 px-2.5 text-[11px] font-semibold text-white/80 flex items-center gap-1.5">
                    <Globe className="w-3 h-3 shrink-0" />
                    <span className="truncate">{live ? hostOf(live.url) : p.name.toLowerCase().replace(/\s+/g, "") + ".app"}</span>
                  </span>
                </div>
                <div className="relative aspect-[16/10] rounded-[14px] overflow-hidden bg-slate-900/40">
                  {heroImage ? (
                    <Img src={heroImage} alt={`${p.name} screenshot`} loading="eager" className="absolute inset-0 w-full h-full object-cover object-top" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center" style={meshStyle(p.accent)}>
                      <FloatingShapes />
                      <LogoMark name={p.name} logoUrl={p.logoUrl} accent={p.accent} size={96} glass={!p.logoUrl} />
                    </div>
                  )}
                </div>
              </div>
              {firstMetric && (
                <div className="absolute -left-3 sm:-left-8 -bottom-6 sm:bottom-10 max-w-[70%] rounded-2xl px-4 py-3 bg-white text-slate-900 dark:bg-[#0F172A] dark:text-white shadow-[0_24px_50px_-20px_rgba(15,23,42,0.6)] ring-1 ring-black/5 dark:ring-white/10 animate-float-slow [animation-duration:10s]">
                  <div className={cx("text-2xl font-extrabold tracking-tight leading-none bg-gradient-to-br bg-clip-text text-transparent", a.gradient)}>{firstMetric.value}</div>
                  <div className="mt-1 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 truncate">{firstMetric.label}</div>
                </div>
              )}
              {p.status === "live" && (
                <div className="absolute -right-2 sm:-right-5 -top-4 sm:top-8 rounded-2xl px-3.5 py-2.5 bg-white text-slate-900 dark:bg-[#0F172A] dark:text-white shadow-[0_24px_50px_-20px_rgba(15,23,42,0.6)] ring-1 ring-black/5 dark:ring-white/10 flex items-center gap-2 animate-float-slow [animation-duration:12s] [animation-delay:-4s]">
                  <span className="relative flex w-2.5 h-2.5">
                    <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-70 motion-reduce:animate-none" />
                    <span className="relative w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </span>
                  <span className="text-xs font-bold">Live in production</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* ------------------------------------------------------- Metrics */}
        {p.metrics.length > 0 && (
          <section aria-label="Key numbers" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 -mt-10 sm:-mt-14">
            <div className={cx("grid gap-3 sm:gap-4", p.metrics.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : p.metrics.length === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2")}>
              {p.metrics.map((m, i) => (
                <Reveal key={m.id} delay={i * 70} y={16}>
                  <div className="h-full rounded-3xl px-5 py-5 sm:px-6 sm:py-6 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08] shadow-[0_24px_50px_-30px_rgba(15,23,42,0.45)]">
                    <div className={cx("text-[30px] sm:text-[40px] font-extrabold tracking-tight leading-none bg-gradient-to-br bg-clip-text text-transparent", a.gradient)}>{m.value}</div>
                    <div className="mt-2 text-[13px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">{m.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* --------------------------------------------------------- Story */}
        {story.length > 0 && (
          <section id="story" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="Case study" title="From challenge to results" accentText={a.text} />
            </Reveal>
            <div className={cx("grid gap-4 sm:gap-5", story.length === 3 ? "lg:grid-cols-3" : story.length === 2 ? "lg:grid-cols-2" : "")}>
              {story.map((s, i) => (
                <Reveal key={s.key} delay={i * 90}>
                  <article className="relative h-full rounded-3xl p-6 sm:p-7 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08] shadow-[0_20px_50px_-34px_rgba(15,23,42,0.4)] overflow-hidden">
                    <span aria-hidden className="absolute -right-4 -top-6 text-[110px] font-extrabold leading-none text-slate-100 dark:text-white/[0.04] select-none">
                      0{i + 1}
                    </span>
                    <span className={cx("relative w-12 h-12 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shadow-lg", s.tone)}>
                      <s.icon className="w-6 h-6" />
                    </span>
                    <h3 className="relative mt-5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{s.label}</h3>
                    <p className="relative mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">{p.overview[s.key]}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ------------------------------------------------------ Features */}
        {p.features.length > 0 && (
          <section id="features" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="Features" title="What it does" lede={`${p.features.filter((f) => f.status === "done").length} capabilities shipped and counting.`} accentText={a.text} />
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {p.features.map((f, i) => (
                <Reveal key={f.id} delay={(i % 6) * 60} y={16}>
                  <div className="group h-full rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(15,23,42,0.45)]">
                    <div className="flex items-start justify-between gap-3">
                      <span className={cx("w-10 h-10 rounded-xl flex items-center justify-center ring-1 ring-inset transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", a.soft)}>
                        <CircleCheck className="w-5 h-5" />
                      </span>
                      {f.status !== "done" && (
                        <span className={cx("h-6 px-2 rounded-lg text-[10.5px] font-bold ring-1 ring-inset inline-flex items-center", FEATURE_STATUS_META[f.status].soft)}>
                          {f.status === "planned" ? "Coming soon" : "In progress"}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 text-[15.5px] font-extrabold tracking-tight text-slate-900 dark:text-white">{f.title}</h3>
                    {f.description && <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">{f.description}</p>}
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ---------------------------------------------------------- Tech */}
        {techGroups.length > 0 && (
          <section id="tech" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="Under the hood" title="Built with a modern stack" accentText={a.text} />
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {techGroups.map(({ group, items }, i) => {
                const Icon = TECH_ICON[group];
                return (
                  <Reveal key={group} delay={i * 70} y={16}>
                    <div className="h-full rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08]">
                      <div className="flex items-center gap-3 mb-4">
                        <span className={cx("w-10 h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-md", a.gradient)}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-white">{TECH_GROUP_LABEL[group]}</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {items.map((t) => (
                          <span key={t.id} className="h-9 px-3.5 rounded-xl inline-flex items-center text-[13px] font-semibold bg-slate-50 dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/[0.07] text-slate-700 dark:text-slate-200">
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}

        {/* ------------------------------------------------------- Gallery */}
        {p.gallery.length > 0 && (
          <section id="screens" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="Screens" title="A closer look" lede="Tap any screenshot to view it full screen." accentText={a.text} />
            </Reveal>
            <Reveal>
              <GalleryGrid images={p.gallery} title={p.name} />
            </Reveal>
          </section>
        )}

        {/* -------------------------------------------------------- Try it */}
        {hasAccess && (
          <section id="try" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading
                eyebrow="Try it yourself"
                title={p.credentials.length ? "Take it for a spin" : "Open the project"}
                lede={p.credentials.length ? "Use these demo logins — tap to copy." : undefined}
                accentText={a.text}
              />
            </Reveal>
            <div className={cx("grid gap-4", p.credentials.length && p.links.length ? "lg:grid-cols-[1fr_1.1fr]" : "")}>
              {p.links.length > 0 && (
                <Reveal>
                  <div className="flex flex-col gap-2.5">
                    {p.links.map((l) => (
                      <LinkCard key={l.id} link={l} className="p-3.5" />
                    ))}
                  </div>
                </Reveal>
              )}
              {p.credentials.length > 0 && (
                <Reveal delay={80}>
                  <div className={cx("grid gap-3", p.links.length === 0 && "md:grid-cols-2")}>
                    {p.credentials.map((c) => (
                      <CredentialCard key={c.id} credential={c} />
                    ))}
                  </div>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* ------------------------------------------------------ Timeline */}
        {p.milestones.length > 0 && (
          <section id="timeline" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="Timeline" title="How it came together" accentText={a.text} />
            </Reveal>
            <ol className="relative max-w-3xl">
              {p.milestones.map((m, i) => {
                const meta = MILESTONE_STATUS_META[m.status] || MILESTONE_STATUS_META.upcoming;
                const last = i === p.milestones.length - 1;
                return (
                  <li key={m.id} className="relative flex gap-4 sm:gap-5 pb-7 last:pb-0">
                    {!last && <span aria-hidden className={cx("absolute left-[17px] top-10 bottom-0 w-0.5 rounded-full", m.status === "done" ? "bg-gradient-to-b from-emerald-400 to-emerald-300/30" : "bg-slate-200 dark:bg-white/10")} />}
                    <span
                      className={cx(
                        "relative w-9 h-9 shrink-0 rounded-full flex items-center justify-center ring-4 ring-[var(--app-bg)]",
                        m.status === "done"
                          ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white"
                          : m.status === "in_progress"
                            ? cx("bg-gradient-to-br text-white", a.gradient)
                            : "bg-white dark:bg-[#0F172A] border-2 border-dashed border-slate-300 dark:border-white/20 text-slate-400"
                      )}
                    >
                      {m.status === "done" ? <CircleCheck className="w-[18px] h-[18px]" /> : <MilestoneIcon className="w-[18px] h-[18px]" />}
                    </span>
                    <Reveal className="flex-1 min-w-0" delay={60} y={12}>
                      <div className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08]">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-white">{m.title}</h3>
                          <span className={cx("h-6 px-2 rounded-lg text-[10.5px] font-bold ring-1 ring-inset inline-flex items-center", meta.soft)}>{meta.label}</span>
                        </div>
                        {m.date && <div className="mt-1 text-xs font-semibold text-slate-400">{fmtDate(m.date)}</div>}
                        {m.description && <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">{m.description}</p>}
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* ---------------------------------------------------------- Team */}
        {p.team.length > 0 && (
          <section id="team" className="scroll-mt-28 max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28">
            <Reveal>
              <SectionHeading eyebrow="The team" title="The people behind it" accentText={a.text} />
            </Reveal>
            <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-3">
              {p.team.map((m, i) => (
                <Reveal key={m.id} delay={i * 60} y={14}>
                  <div className="h-full rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#0F172A] ring-1 ring-slate-200/70 dark:ring-white/[0.08] flex items-center gap-3.5">
                    <span className={cx("w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br text-white font-extrabold flex items-center justify-center shadow-md", AVATAR_TONES[i % AVATAR_TONES.length])}>{initialsOf(m.name)}</span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-slate-900 dark:text-white truncate">{m.name}</div>
                      <div className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{m.role}</div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* -------------------------------------------------- Client + CTA */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28 pb-16 sm:pb-24">
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[32px] text-white px-6 py-10 sm:px-12 sm:py-14" style={meshStyle(p.accent)}>
              <FloatingShapes dense />
              <div className="relative grid lg:grid-cols-[1.3fr_1fr] gap-8 items-center">
                <div>
                  <h2 className="text-[28px] sm:text-4xl font-extrabold tracking-tight leading-tight">{live ? `See ${p.name} in action` : p.name}</h2>
                  <p className="mt-3 text-[15px] sm:text-base text-white/85 max-w-lg">{p.tagline || p.summary || "Thanks for taking a look."}</p>
                  {ctas.length > 0 && (
                    <div className="mt-7 flex flex-col min-[420px]:flex-row flex-wrap gap-3">
                      {ctas.map((link, i) => (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cx(
                            "inline-flex items-center justify-center gap-2 h-12 px-6 rounded-2xl text-[15px] font-bold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                            i === 0 ? "bg-white text-slate-900 shadow-xl hover:-translate-y-0.5" : "bg-white/15 ring-1 ring-inset ring-white/35 backdrop-blur-md hover:bg-white/25"
                          )}
                        >
                          {ctaLabel(link)} <ArrowUpRight className="w-[18px] h-[18px]" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                {p.client && (p.client.company || p.client.name) && (
                  <div className="rounded-3xl p-5 sm:p-6 bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md">
                    <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">Built for</div>
                    <div className="mt-3 flex items-center gap-3.5">
                      <span className="w-12 h-12 shrink-0 rounded-2xl bg-white text-slate-900 font-extrabold flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-lg font-extrabold truncate">{p.client.company || p.client.name}</div>
                        {p.client.company && p.client.name && <div className="text-sm text-white/75 truncate">{p.client.name}</div>}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] font-semibold text-white/80">
                      {p.client.country && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" /> {p.client.country}
                        </span>
                      )}
                      {p.client.website && (
                        <a href={p.client.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white underline-offset-4 hover:underline">
                          <Globe className="w-4 h-4" /> {hostOf(p.client.website)}
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {!p.client && p.credentials.length > 0 && (
                  <a href="#try" className="rounded-3xl p-5 sm:p-6 bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md flex items-center gap-3.5 hover:bg-white/20 transition-colors">
                    <span className="w-12 h-12 shrink-0 rounded-2xl bg-white text-slate-900 flex items-center justify-center">
                      <KeyRound className="w-5 h-5" />
                    </span>
                    <span>
                      <span className="block text-lg font-extrabold">Demo logins inside</span>
                      <span className="block text-sm text-white/75">{p.credentials.length === 1 ? "1 account ready to try" : `${p.credentials.length} accounts ready to try`}</span>
                    </span>
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* -------------------------------------------------------- Footer */}
      <footer className="border-t border-slate-200/70 dark:border-white/[0.07] pb-safe">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <Img src="/icons/logo-96.png" alt="PM Tool" width={28} height={28} className="w-7 h-7 rounded-[28%]" />
            <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
              Shared via <span className="font-extrabold text-slate-800 dark:text-slate-200">PM Tool</span>
            </span>
          </div>
          <div className="sm:ml-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
            {p.links.length > 0 && <span>{p.links.map((l) => LINK_KIND_LABEL[l.kind]).slice(0, 3).join(" · ")}</span>}
            {p.updatedAt && <span>Updated {fmtTimestamp(p.updatedAt)}</span>}
            <a href="#top" className="font-semibold hover:text-slate-700 dark:hover:text-slate-200">
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
