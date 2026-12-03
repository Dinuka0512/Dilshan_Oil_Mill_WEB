"use client";

import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAppData } from "@/lib/firebase/data-provider";

function updatedLabel(value: string | null) {
  if (!value) return "POS data";

  const time = new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `POS data · updated ${time}`;
}

export function DataStatus() {
  const { source, error, lastUpdated, refresh } = useAppData();

  if (source !== "firestore" || error) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/30 bg-gold-soft px-4 py-2.5 text-sm text-foreground">
        <span>
          {error ??
            "Firestore is not connected yet. No data is shown until it is available."}
        </span>
        <Button type="button" variant="outline" size="xs" onClick={refresh}>
          <RefreshCw />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="mb-3 flex items-center justify-end gap-2 text-xs text-muted-foreground">
      <span>{updatedLabel(lastUpdated)}</span>
      <Button type="button" variant="ghost" size="xs" onClick={refresh}>
        <RefreshCw />
        Refresh
      </Button>
    </div>
  );
}
