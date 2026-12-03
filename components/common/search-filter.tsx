"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { DatePicker } from "@/components/common/date-picker";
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
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <div className="relative min-w-0 flex-1">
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
        <DatePicker
          value={date}
          onChange={(value) => onDate?.(value)}
          placeholder="Filter by date"
          ariaLabel="Filter by date"
          className="w-full sm:w-auto"
        />
      ) : null}
    </div>
  );
}
