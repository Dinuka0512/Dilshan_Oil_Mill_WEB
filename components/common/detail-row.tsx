import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function DetailRow({
  label,
  value,
  valueClassName,
}: {
  label: ReactNode;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-0 sm:py-2.5">
      <span className="min-w-0 text-muted-foreground">{label}</span>
      <span
        className={cn("shrink-0 text-right font-semibold", valueClassName)}
      >
        {value}
      </span>
    </div>
  );
}
