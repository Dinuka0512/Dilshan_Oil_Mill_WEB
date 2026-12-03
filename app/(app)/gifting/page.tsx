"use client";

import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate, sum } from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

export default function GiftingPage() {
  const { data, derived } = useAppData();
  const gifts = data.gifts;
  const giftedUnits = sum(gifts, (gift) =>
    sum(gift.items, (item) => item.qty),
  );
  const productCount = new Set(
    gifts.flatMap((gift) => gift.items.map((item) => item.name)),
  ).size;

  return (
    <>
      <PageHeader
        title="Gifting"
        description="Gifted records with their products"
      />

      <StatGrid>
        <StatCard label="Giftings" value={gifts.length} />
        <StatCard label="Units gifted" value={giftedUnits} tone="brand" />
        <StatCard label="Products gifted" value={productCount} />
        <StatCard
          label="Estimated value"
          value={formatCurrency(sum(gifts, derived.giftValue))}
        />
      </StatGrid>

      <div className="space-y-3">
        {gifts.length > 0 ? gifts.map((gift) => (
          <Card key={gift.docId} className="gap-0 [--card-spacing:0rem]">
            <CardContent className="px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <div className="truncate font-semibold">
                    {gift.id}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {gift.customer}
                    </span>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {gift.reason} · {formatDate(gift.date)}
                  </div>
                </div>
                <div className="shrink-0 text-sm font-semibold sm:text-base">
                  {formatCurrency(derived.giftValue(gift))}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {gift.items.map((item) => (
                  <Badge
                    key={`${item.productId}-${item.name}`}
                    variant="secondary"
                    className="rounded-lg bg-brand-soft px-2.5 py-1 font-semibold text-brand-dark"
                  >
                    {item.name} × {item.qty}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )) : (
          <p className="py-2 text-muted-foreground">No gifts yet</p>
        )}
      </div>
    </>
  );
}
