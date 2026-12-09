"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, Layers, Plus, Trash2, X } from "lucide-react";
import { TECH_GROUPS, TECH_GROUP_LABEL, type ProjectTech, type TechGroup } from "@/lib/projects/types";
import { Dropdown, Input, Menu, SPRING, cn, type MenuItem } from "@/components/crm/ui";
import { TECH_ICON } from "@/components/projects/utils";
import { mobileText, uid } from "@/components/projects/editor/controls";

const SUGGESTIONS: Record<TechGroup, string[]> = {
  frontend: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Vue", "Angular"],
  backend: ["Node.js", "Express", "NestJS", "Django", "Laravel", ".NET"],
  database: ["MongoDB", "PostgreSQL", "MySQL", "Redis", "Firebase", "Supabase"],
  mobile: ["React Native", "Flutter", "Swift", "Kotlin", "Expo"],
  cloud: ["AWS", "Vercel", "Docker", "Google Cloud", "Azure", "Cloudinary"],
  integrations: ["Stripe", "Google Maps", "Twilio", "OpenAI", "SendGrid", "Pusher"],
  tools: ["Figma", "GitHub", "Jira", "Postman", "Sentry"],
};

/**
 * Grouped chip editor for the tech stack. Each chip has a menu to reorder it within its group,
 * move it to another group, or remove it.
 */
export function TechEditor({ tech, onChange }: { tech: ProjectTech[]; onChange: (tech: ProjectTech[]) => void }) {
  const [draft, setDraft] = React.useState("");
  const [group, setGroup] = React.useState<TechGroup>("frontend");

  const has = (name: string, g: TechGroup) => tech.some((t) => t.group === g && t.name.toLowerCase() === name.toLowerCase());

  const addNames = (raw: string, g: TechGroup) => {
    const names = raw
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);
    const next = [...tech];
    for (const name of names) {
      if (!next.some((t) => t.group === g && t.name.toLowerCase() === name.toLowerCase())) next.push({ id: uid(), name: name.slice(0, 40), group: g });
    }
    onChange(next);
  };

  // Swap with the neighbouring item of the same group.
  const shift = (id: string, dir: -1 | 1) => {
    const index = tech.findIndex((t) => t.id === id);
    if (index < 0) return;
    const g = tech[index].group;
    let j = index + dir;
    while (j >= 0 && j < tech.length && tech[j].group !== g) j += dir;
    if (j < 0 || j >= tech.length) return;
    const next = tech.slice();
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next);
  };

  const groups = TECH_GROUPS.map((g) => ({ group: g, items: tech.filter((t) => t.group === g) }));
  const suggestions = SUGGESTIONS[group].filter((s) => !has(s, group));

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl p-3 sm:p-4 bg-slate-50 dark:bg-white/[0.03] ring-1 ring-inset ring-slate-200/70 dark:ring-white/[0.07] flex flex-col gap-3">
        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            addNames(draft, group);
            setDraft("");
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Next.js, MongoDB (comma-separate several)"
            aria-label="Technology name"
            className={cn("flex-1", mobileText)}
          />
          <div className="flex gap-2">
            <Dropdown
              value={group}
              onChange={setGroup}
              label="Group"
              className="flex-1 sm:w-44"
              options={TECH_GROUPS.map((g) => ({ value: g, label: TECH_GROUP_LABEL[g], icon: TECH_ICON[g] }))}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" /> Add
            </button>
          </div>
        </form>
        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Popular</span>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addNames(s, group)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold bg-white dark:bg-white/[0.05] ring-1 ring-slate-200 dark:ring-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-700 hover:ring-blue-300 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" /> {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {tech.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 px-5 py-8 flex flex-col items-center text-center">
          <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-400 flex items-center justify-center mb-2.5">
            <Layers className="w-5 h-5" />
          </span>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs">Add the frameworks, databases and services this project runs on — they show as grouped chips.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {groups
            .filter((g) => g.items.length > 0)
            .map(({ group: g, items }) => {
              const Icon = TECH_ICON[g];
              return (
                <motion.div layout key={g} className="rounded-2xl p-3.5 bg-white dark:bg-white/[0.03] ring-1 ring-slate-200/80 dark:ring-white/[0.08]">
                  <div className="flex items-center gap-2 mb-2.5">
                    <Icon className="w-4 h-4 text-slate-400" />
                    <span className="text-[13px] font-extrabold text-slate-800 dark:text-white">{TECH_GROUP_LABEL[g]}</span>
                    <span className="ml-auto text-[11px] font-bold text-slate-400 tabular-nums">{items.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <AnimatePresence initial={false}>
                      {items.map((t, i) => {
                        const menu: (MenuItem | "divider")[] = [
                          { label: "Move earlier", icon: ArrowLeft, onClick: () => shift(t.id, -1), disabled: i === 0 },
                          { label: "Move later", icon: ArrowRight, onClick: () => shift(t.id, 1), disabled: i === items.length - 1 },
                          "divider",
                          ...TECH_GROUPS.filter((other) => other !== g).map((other) => ({
                            label: `Move to ${TECH_GROUP_LABEL[other]}`,
                            icon: TECH_ICON[other],
                            onClick: () => onChange(tech.map((x) => (x.id === t.id ? { ...x, group: other } : x))),
                          })),
                          "divider",
                          { label: "Remove", icon: Trash2, danger: true, onClick: () => onChange(tech.filter((x) => x.id !== t.id)) },
                        ];
                        return (
                          <motion.span
                            key={t.id}
                            layout
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.7, opacity: 0 }}
                            transition={SPRING}
                            className="inline-flex items-center h-10 sm:h-9 rounded-xl bg-slate-50 dark:bg-white/[0.05] ring-1 ring-inset ring-slate-200/80 dark:ring-white/[0.08] overflow-hidden"
                          >
                            <Menu
                              width={220}
                              header={t.name}
                              items={menu}
                              trigger={(props) => (
                                <button
                                  {...props}
                                  type="button"
                                  aria-label={`Options for ${t.name}`}
                                  className="h-full pl-3 pr-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-white/[0.08]"
                                >
                                  {t.name}
                                  <ChevronDown className="w-3 h-3 text-slate-400" />
                                </button>
                              )}
                            />
                            <button
                              type="button"
                              onClick={() => onChange(tech.filter((x) => x.id !== t.id))}
                              aria-label={`Remove ${t.name}`}
                              className="h-full w-9 sm:w-8 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer focus-visible:outline-none focus-visible:bg-rose-50"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.span>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
        </div>
      )}
    </div>
  );
}
