"use client";

import * as React from "react";
import { Dropdown, cn } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import { PropertyPill } from "@/components/notes/PropertyPill";
import { NOTE_STATUSES } from "@/components/notes/types";
import { statusMeta } from "@/components/notes/utils";

interface StatusSelectProps {
  value: string;
  onChange: (status: string) => void;
  className?: string;
}

export function StatusSelect({ value, onChange, className }: StatusSelectProps) {
  const options = React.useMemo(
    () =>
      NOTE_STATUSES.map((s) => ({
        value: s as string,
        label: s,
        description: statusMeta(s).hint,
        dot: color(statusMeta(s).color).dot,
      })),
    []
  );
  const current = value || "Pending";
  const meta = statusMeta(current);

  return (
    <Dropdown
      value={current}
      onChange={onChange}
      options={options}
      searchable={false}
      width={210}
      label="Status"
      className={cn("rounded-xl max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40", className)}
      renderTrigger={(_, open) => (
        <PropertyPill
          icon={meta.icon}
          open={open}
          value={current}
          tone={cn("ring-1 ring-inset", color(meta.color).soft)}
        />
      )}
    />
  );
}
