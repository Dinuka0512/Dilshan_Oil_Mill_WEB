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
        "min-w-0 flex-auto gap-0 rounded-lg border shadow-none sm:min-w-[8rem]",
        "[--card-spacing:0rem]",
        tone === "brand" && "border-brand/20 bg-brand-soft",
        tone === "gold" && "border-gold/20 bg-gold-soft",
      )}
    >
      <CardContent className="p-3 sm:p-4">
        <div
          className={cn(
            "text-xs font-medium text-muted-foreground sm:text-[13px]",
            tone === "brand" && "text-brand-dark/80",
          )}
        >
          {label}
        </div>
        <div
          className={cn(
            "mt-0.5 text-[clamp(1rem,4.8vw,1.5rem)] leading-tight font-bold tracking-tight whitespace-nowrap tabular-nums sm:mt-1",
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
    <div className="mb-5 grid grid-cols-2 items-stretch gap-2.5 sm:flex sm:flex-wrap sm:gap-3.5">
      {children}
    </div>
  );
}
