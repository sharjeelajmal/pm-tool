"use client";

import * as React from "react";
import { Folder } from "lucide-react";
import { Dropdown, cn } from "@/components/crm/ui";
import { color } from "@/components/crm/theme";
import { PropertyPill } from "@/components/notes/PropertyPill";
import { categoryColor, useMediaQuery } from "@/components/notes/utils";

interface Category {
  id: string;
  name: string;
}

interface CategorySelectProps {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  className?: string;
}

export function CategorySelect({ categories, value, onChange, className }: CategorySelectProps) {
  const finePointer = useMediaQuery("(pointer: fine)");
  const options = React.useMemo(
    () => [
      { value: "general", label: "General", dot: color("slate").dot },
      ...categories.map((c) => ({ value: c.id, label: c.name, dot: color(categoryColor(c.id)).dot })),
    ],
    [categories]
  );
  const current = options.some((o) => o.value === value) ? value : "general";

  return (
    <Dropdown
      value={current}
      onChange={onChange}
      options={options}
      // Typing in a search box opens the phone keyboard, which resizes the viewport and closes the list.
      searchable={finePointer && options.length > 6}
      width={232}
      label="Category"
      className={cn("rounded-xl max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40", className)}
      renderTrigger={(selected, open) => (
        <PropertyPill
          icon={Folder}
          label="Category"
          open={open}
          leading={<span className={cn("w-2 h-2 rounded-full shrink-0", selected?.dot || color("slate").dot)} />}
          value={selected?.label || "General"}
        />
      )}
    />
  );
}
