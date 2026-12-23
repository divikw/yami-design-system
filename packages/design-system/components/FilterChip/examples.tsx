"use client";

import { useState } from "react";
import { FilterChip, FilterChipGroup, FilterChipMenu } from "@yami/design-system/components/FilterChip";

const categories = [
  { label: "Tea", value: "tea" },
  { label: "Snacks", value: "snacks" },
];

export function FilterChipExample() {
  const [available, setAvailable] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const applied = categories.filter(option => selected.includes(option.value));
  return (
    <>
      <FilterChipGroup role="group" aria-label="Product filters">
        <FilterChip pressed={available} onPressedChange={setAvailable}>In stock</FilterChip>
        <FilterChipMenu label="Category" selectionMode="multiple" options={categories}
          value={selected} onValueChange={setSelected} clearLabel="Clear" applyLabel="Apply" />
      </FilterChipGroup>
      <output>{available ? "In stock" : "Any stock"} · {applied.map(option => option.label).join(", ") || "All categories"}</output>
    </>
  );
}
