"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

export function SearchFilter({
  onSearch,
  placeholder = "Search…",
  showDate = false,
  onDate,
  date = "",
}: {
  onSearch: (value: string) => void;
  placeholder?: string;
  showDate?: boolean;
  onDate?: (value: string) => void;
  date?: string;
}) {
  const [query, setQuery] = useState("");

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <div className="relative min-w-40 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-9 pl-8"
          onChange={(event) => {
            setQuery(event.target.value);
            onSearch(event.target.value);
          }}
        />
      </div>
      {showDate ? (
        <Input
          type="date"
          aria-label="Filter by date"
          className="h-9 w-auto"
          value={date}
          onChange={(event) => onDate?.(event.target.value)}
        />
      ) : null}
    </div>
  );
}
