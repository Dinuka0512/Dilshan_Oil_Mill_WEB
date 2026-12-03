import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger";

export function statusTone(status: string): StatusTone {
  if (status === "Paid" || status === "In stock") return "success";
  if (status === "Partial" || status === "Low") return "warning";
  return "danger";
}

export function StatusBadge({
  children,
  tone,
  className,
}: {
  children: ReactNode;
  tone: StatusTone;
  className?: string;
}) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "rounded-full px-2.5 py-0.5 font-semibold",
        tone === "success" && "bg-brand-soft text-brand-dark",
        tone === "warning" && "bg-gold-soft text-gold",
        tone === "danger" && "bg-danger-soft text-danger",
        className,
      )}
    >
      {children}
    </Badge>
  );
}
