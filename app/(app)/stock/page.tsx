"use client";

import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { StockList } from "@/components/stock/stock-list";
import {
  formatCurrency,
  productStockValue,
  stockStatus,
  sum,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

export default function StockPage() {
  const { data } = useAppData();
  const products = data.products;
  const inStock = products.filter(
    (product) => stockStatus(product) === "In stock",
  );
  const lowStock = products.filter((product) => stockStatus(product) === "Low");

  return (
    <>
      <PageHeader
        title="Stock"
        description="Tap a product to see prices and stock details"
      />

      <StatGrid>
        <StatCard
          label="Stock value"
          value={formatCurrency(sum(products, productStockValue))}
        />
        <StatCard label="Products" value={products.length} />
        <StatCard label="In stock" value={inStock.length} tone="brand" />
        <StatCard label="Low stock" value={lowStock.length} tone="gold" />
      </StatGrid>

      <StockList />
    </>
  );
}
