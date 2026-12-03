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
    <div className="flex items-center justify-between gap-3 border-b py-2.5 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("text-right font-semibold", valueClassName)}>
        {value}
      </span>
    </div>
  );
}
