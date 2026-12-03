"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

export function MonthlySalesChart() {
  const { data } = useAppData();
  const months = data.monthlySales;
  const max = Math.max(1, ...months.map((entry) => entry.value));

  return (
    <Card className="gap-0">
      <CardHeader className="px-5 pt-5 pb-2">
        <CardTitle>
          Sales, last 6 months{" "}
          <span className="font-normal text-muted-foreground">
            ({formatCurrency(months.reduce((total, entry) => total + entry.value, 0))})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        {months.length > 0 ? (
          <div className="flex items-end gap-2">
            {months.map((entry, index) => (
              <div
                key={`${entry.month}-${index}`}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="text-[11px] text-muted-foreground">
                  {Math.round(entry.value / 1000)}
                </span>
                <div className="flex h-24 w-full items-end">
                  <div
                    className={cn(
                      "w-full rounded-t-md bg-gold",
                      index === months.length - 1 && "bg-brand",
                    )}
                    style={{ height: `${(entry.value / max) * 100}%` }}
                    title={formatCurrency(entry.value)}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {entry.month}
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
