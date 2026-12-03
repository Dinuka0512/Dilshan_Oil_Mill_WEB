"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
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
      <Alert className="mb-5 border-gold/30 bg-gold-soft text-foreground">
        <TriangleAlert className="text-gold" />
        <AlertTitle>Firestore connection</AlertTitle>
        <AlertDescription>
          {error ??
            "Firestore is not connected yet. No data is shown until it is available."}
        </AlertDescription>
        <AlertAction>
          <Button type="button" variant="outline" size="xs" onClick={refresh}>
            <RefreshCw />
            Retry
          </Button>
        </AlertAction>
      </Alert>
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
