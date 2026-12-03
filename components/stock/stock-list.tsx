"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";
import { SearchFilter } from "@/components/common/search-filter";
import { StatusBadge, statusTone } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  LOW_STOCK_THRESHOLD,
  formatCurrency,
  formatQuantity,
  productStockValue,
  stockStatus,
  type StockStatus,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

const STOCK_FILTERS: { value: StockStatus | "All"; label: string }[] = [
  { value: "All", label: "All" },
  { value: "In stock", label: "In stock" },
  { value: "Low", label: "Low stock" },
  { value: "Out of stock", label: "Out of stock" },
];

export function StockList() {
  const { data } = useAppData();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "All">("All");
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = data.products.filter((product) => {
    const matchesQuery = `${product.name} ${product.sku} ${product.supplier}`
      .toLowerCase()
      .includes(query.toLowerCase());

    return (
      matchesQuery &&
      (statusFilter === "All" || stockStatus(product) === statusFilter)
    );
  });

  return (
    <>
      <SearchFilter onSearch={setQuery} placeholder="Search products…" />
      <div className="mb-3 flex flex-wrap gap-1.5 sm:gap-2">
        {STOCK_FILTERS.map((filter) => {
          const active = statusFilter === filter.value;

          return (
            <Button
              key={filter.value}
              type="button"
              size="xs"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => setStatusFilter(filter.value)}
            >
              {filter.label}
            </Button>
          );
        })}
      </div>
      <div className="space-y-2.5">
        {visible.length > 0 ? visible.map((product) => {
          const status = stockStatus(product);
          const open = openId === product.docId;

          return (
            <Card
              key={product.docId}
              className={cn(
                "gap-0 overflow-hidden [--card-spacing:0rem]",
                open && "ring-2 ring-brand/25",
              )}
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : product.docId)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-3 text-left sm:gap-3 sm:px-4 sm:py-4",
                  open && "bg-brand-soft",
                )}
                aria-expanded={open}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{product.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {[product.sku, product.supplier].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <div className="text-sm font-semibold">
                    {formatCurrency(product.price)}
                  </div>
                  <div className="text-xs text-muted-foreground">Retail</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold">
                    {formatQuantity(product.stock)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {product.stock <= 0 ? "out of stock" : "in stock"}
                  </div>
                </div>
                <StatusBadge tone={statusTone(status)}>{status}</StatusBadge>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    open && "rotate-180",
                  )}
                />
              </button>

              {open ? (
                <CardContent className="border-t px-3 py-3 sm:px-4 sm:py-4">
                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <div className="mb-2 font-semibold">Prices</div>
                      <DataTable
                        headers={["Price type", "Unit price", "Stock at price"]}
                        rows={product.prices.map((price) => [
                          price.label,
                          formatCurrency(price.amount),
                          formatQuantity(price.qty),
                        ])}
                      />
                    </div>
                    <div>
                      <div className="mb-2 font-semibold">Stock details</div>
                      <DetailRow label="Item code" value={product.sku} />
                      <DetailRow
                        label="On hand"
                        value={`${formatQuantity(product.stock)} units`}
                      />
                      <DetailRow
                        label="Low stock at"
                        value={`Under ${LOW_STOCK_THRESHOLD} units`}
                      />
                      {product.reorderLevel > 0 ? (
                        <DetailRow
                          label="Reorder level"
                          value={`${formatQuantity(product.reorderLevel)} units`}
                        />
                      ) : null}
                      <DetailRow
                        label="Stock value"
                        value={formatCurrency(productStockValue(product))}
                      />
                      <DetailRow
                        label="Supplier"
                        value={product.supplier || "Not linked"}
                      />
                    </div>
                  </div>
                </CardContent>
              ) : null}
            </Card>
          );
        }) : (
          <p className="py-2 text-muted-foreground">No products found</p>
        )}
      </div>
    </>
  );
}
