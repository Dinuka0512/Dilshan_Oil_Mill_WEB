"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAppData } from "@/lib/firebase/data-provider";

export function TopProducts() {
  const { derived } = useAppData();
  const items = derived.topProducts();
  const max = items[0]?.qty ?? 1;

  return (
    <Card className="gap-0">
      <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
        <CardTitle>Top selling products</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="space-y-3">
          {items.length > 0 ? (
            items.map((item) => (
              <div key={item.name}>
                <div className="flex items-center justify-between gap-3 pb-1">
                  <span className="text-sm">{item.name}</span>
                  <span className="font-semibold">{item.qty}</span>
                </div>
                <Progress
                  value={(item.qty / max) * 100}
                  className="h-2 bg-muted [&>[data-slot=progress-indicator]]:bg-brand"
                />
              </div>
            ))
          ) : (
            <p className="py-2 text-muted-foreground">No products found</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
