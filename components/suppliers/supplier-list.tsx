"use client";

import { useState } from "react";
import { ChevronDown, Phone, Trophy } from "lucide-react";

import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";
import { SearchFilter } from "@/components/common/search-filter";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { StatusBadge, statusTone } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatCurrency,
  formatQuantity,
  productStockValue,
  stockStatus,
  sum,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

type SupplierFilter =
  | "All"
  | "With contact"
  | "No contact"
  | "Low stock"
  | "Out of stock";

const SUPPLIER_FILTERS: SupplierFilter[] = [
  "All",
  "With contact",
  "No contact",
  "Low stock",
  "Out of stock",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** The POS stores "-" as an empty contact, so don't render it as a number. */
function cleanContact(value: string) {
  const contact = value.trim();

  return !contact ||
    contact === "-" ||
    contact === "—" ||
    contact.toLowerCase() === "n/a"
    ? ""
    : contact;
}

function contactHref(contact: string) {
  if (!contact) return "";

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return `mailto:${contact}`;
  }

  const phone = contact.replace(/[^\d+]/g, "");
  return phone.length >= 3 ? `tel:${phone}` : "";
}

/** Supplier figures used by both the analytics panel and the list. */
function useSupplierRows() {
  const { data, derived } = useAppData();

  const rows = data.suppliers.map((supplier) => {
    const supplied = derived.supplierProducts(supplier.id);

    return {
      supplier,
      supplied,
      contact: cleanContact(supplier.phone),
      stockValue: sum(supplied, productStockValue),
      lowStock: supplied.filter((product) => stockStatus(product) !== "In stock")
        .length,
    };
  });

  return { rows, data, derived };
}

export function SupplierAnalytics() {
  const { rows } = useSupplierRows();

  const totalProducts = sum(rows, (row) => row.supplied.length);
  const totalStockValue = sum(rows, (row) => row.stockValue);
  const withContact = rows.filter((row) => row.contact).length;

  const ranked = [...rows].sort(
    (a, b) =>
      b.stockValue - a.stockValue ||
      b.supplied.length - a.supplied.length ||
      a.supplier.name.localeCompare(b.supplier.name),
  );
  const best = ranked[0];
  const bestValue = best?.stockValue ?? 0;

  return (
    <>
      <StatGrid>
        <StatCard label="Suppliers" value={rows.length} tone="brand" />
        <StatCard label="Products supplied" value={totalProducts} />
        <StatCard label="Stock value" value={formatCurrency(totalStockValue)} />
        <StatCard
          label="With contact"
          value={`${withContact}/${rows.length}`}
        />
      </StatGrid>

      {best ? (
        <div className="mb-5 grid gap-5 lg:grid-cols-2">
          <Card className="gap-0 border-brand/20 bg-brand-soft [--card-spacing:0rem]">
            <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="size-4 text-gold" />
                Best supplier
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-brand font-semibold text-primary-foreground">
                    {initials(best.supplier.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="truncate text-lg font-bold tracking-tight">
                    {best.supplier.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Ranked by stock value
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <DetailRow
                  label="Stock value"
                  value={formatCurrency(best.stockValue)}
                />
                <DetailRow
                  label="Products supplied"
                  value={best.supplied.length}
                />
                <DetailRow
                  label="Contact"
                  value={best.contact || "Not provided"}
                />
                <DetailRow
                  label="Needs restock"
                  value={
                    best.lowStock > 0 ? (
                      <StatusBadge tone="warning">{best.lowStock}</StatusBadge>
                    ) : (
                      <StatusBadge tone="success">All good</StatusBadge>
                    )
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0">
            <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
              <CardTitle>Supplier ranking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
              {ranked.slice(0, 5).map((row, index) => (
                <div key={row.supplier.docId} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="w-4 shrink-0 text-xs font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="truncate font-medium">
                        {row.supplier.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground sm:text-xs">
                      {formatCurrency(row.stockValue)} · {row.supplied.length}{" "}
                      products
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{
                        width: `${
                          bestValue > 0
                            ? Math.max(
                                4,
                                Math.round((row.stockValue / bestValue) * 100),
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {ranked.length === 0 ? (
                <p className="py-2 text-muted-foreground">
                  No suppliers to rank yet.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </>
  );
}

export function SupplierList() {
  const { rows } = useSupplierRows();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SupplierFilter>("All");
  const [openId, setOpenId] = useState<string | null>(
    rows[0]?.supplier.docId ?? null,
  );

  const visible = rows.filter((row) => {
    const matchesQuery = `${row.supplier.name} ${row.contact}`
      .toLowerCase()
      .includes(query.toLowerCase());

    if (!matchesQuery) return false;

    if (filter === "With contact") return Boolean(row.contact);
    if (filter === "No contact") return !row.contact;
    if (filter === "Low stock") {
      return row.supplied.some(
        (product) => stockStatus(product) === "Low",
      );
    }
    if (filter === "Out of stock") {
      return row.supplied.some(
        (product) => stockStatus(product) === "Out of stock",
      );
    }

    return true;
  });

  return (
    <>
      <SearchFilter
        onSearch={setQuery}
        placeholder="Search by supplier name or contact…"
      />

      <div className="mb-3 flex flex-wrap gap-1.5 sm:gap-2">
        {SUPPLIER_FILTERS.map((option) => {
          const active = filter === option;

          return (
            <Button
              key={option}
              type="button"
              size="xs"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => setFilter(option)}
            >
              {option}
            </Button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {visible.length > 0 ? (
          visible.map(({ supplier, supplied, contact, stockValue, lowStock }) => {
            const open = openId === supplier.docId;
            const contactLink = contactHref(contact);

            return (
              <Card
                key={supplier.docId}
                className={cn(
                  "gap-0 overflow-hidden [--card-spacing:0rem]",
                  open && "ring-2 ring-brand/25",
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : supplier.docId)}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-3 text-left sm:gap-3 sm:px-4 sm:py-4",
                    open && "bg-brand-soft",
                  )}
                  aria-expanded={open}
                >
                  <Avatar>
                    <AvatarFallback className="bg-brand-soft font-semibold text-brand-dark">
                      {initials(supplier.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{supplier.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {supplied.length} products · {formatCurrency(stockValue)}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Phone className="size-3 shrink-0" />
                      <span className="truncate">
                        {contact || "No contact"}
                      </span>
                    </div>
                  </div>
                  {lowStock > 0 ? (
                    <StatusBadge tone="warning" className="shrink-0">
                      {lowStock} low
                    </StatusBadge>
                  ) : null}
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </button>

                {open ? (
                  <CardContent className="border-t px-3 py-3 sm:px-4 sm:py-4">
                    <div className="mb-4">
                      <DetailRow
                        label="Contact"
                        value={
                          contact ? (
                            contactLink ? (
                              <a
                                href={contactLink}
                                className="text-brand-dark hover:underline"
                              >
                                {contact}
                              </a>
                            ) : (
                              contact
                            )
                          ) : (
                            "Not provided"
                          )
                        }
                      />
                      <DetailRow
                        label="Products supplied"
                        value={supplied.length}
                      />
                      <DetailRow
                        label="Stock value"
                        value={formatCurrency(stockValue)}
                      />
                    </div>
                    {supplied.length ? (
                      <DataTable
                        headers={["Product", "SKU", "Stock", "Status", "Price"]}
                        rows={supplied.map((product) => {
                          const status = stockStatus(product);

                          return [
                            product.name,
                            product.sku,
                            formatQuantity(product.stock),
                            <StatusBadge
                              key={product.docId}
                              tone={statusTone(status)}
                            >
                              {status}
                            </StatusBadge>,
                            formatCurrency(product.price),
                          ];
                        })}
                      />
                    ) : (
                      <p className="py-2 text-muted-foreground">
                        No products linked to this supplier yet.
                      </p>
                    )}
                  </CardContent>
                ) : null}
              </Card>
            );
          })
        ) : (
          <p className="py-2 text-muted-foreground">No suppliers found</p>
        )}
      </div>
    </>
  );
}
