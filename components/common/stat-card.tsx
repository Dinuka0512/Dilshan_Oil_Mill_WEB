import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatTone = "default" | "brand" | "gold" | "danger";

type StatCardProps = {
  label: string;
  value: ReactNode;
  tone?: StatTone;
};

export function StatCard({ label, value, tone = "default" }: StatCardProps) {
  return (
    <Card
      className={cn(
        "min-w-[8rem] flex-auto gap-0 rounded-lg border shadow-none",
        "[--card-spacing:0rem]",
        tone === "brand" && "border-brand/20 bg-brand-soft",
        tone === "gold" && "border-gold/20 bg-gold-soft",
      )}
    >
      <CardContent className="p-4">
        <div
          className={cn(
            "text-[13px] font-medium text-muted-foreground",
            tone === "brand" && "text-brand-dark/80",
          )}
        >
          {label}
        </div>
        <div
          className={cn(
            "mt-1 text-2xl font-bold tracking-tight whitespace-nowrap tabular-nums",
            tone === "brand" && "text-brand-dark",
            tone === "danger" && "text-danger",
          )}
        >
          {value}
        </div>
      </CardContent>
    </Card>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-stretch gap-3.5">{children}</div>
  );
}
