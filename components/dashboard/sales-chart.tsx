"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

export function SalesChart() {
  const { data } = useAppData();
  const weeklySales = data.weeklySales;
  const max = Math.max(1, ...weeklySales.map((entry) => entry.value));

  return (
    <Card className="gap-0">
      <CardHeader className="px-5 pt-5 pb-2">
        <CardTitle>
          Sales, last 7 days{" "}
          <span className="font-normal text-muted-foreground">
            (Rs. thousands)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        {weeklySales.length > 0 ? (
          <div className="flex items-end gap-2">
            {weeklySales.map((entry, index) => (
              <div
                key={entry.day}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="text-[11px] text-muted-foreground">
                  {Math.round(entry.value / 1000)}
                </span>
                <div className="flex h-24 w-full items-end">
                  <div
                    className={cn(
                      "w-full rounded-t-md bg-brand",
                      index === weeklySales.length - 1 && "bg-gold",
                    )}
                    style={{ height: `${(entry.value / max) * 100}%` }}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {entry.day}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-2 text-muted-foreground">No sales recorded yet</p>
        )}
      </CardContent>
    </Card>
  );
}
