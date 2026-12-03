"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";
import { SearchFilter } from "@/components/common/search-filter";
import { StatusBadge, statusTone } from "@/components/common/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  formatCurrency,
  formatDateTime,
  orderChange,
  orderDue,
  orderStatus,
  orderTotal,
  paymentSplit,
  type OrderStatus,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

const ORDER_FILTERS: { value: OrderStatus | "All"; label: string }[] = [
  { value: "All", label: "All" },
  { value: "Paid", label: "Paid" },
  { value: "Partial", label: "Partial" },
  { value: "Due", label: "Due" },
];

const ORDERS_PER_PAGE = 100;

export function OrderList({ date }: { date: string }) {
  const { data } = useAppData();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "All">("All");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = data.orders
    .filter((order) => {
      const matchesQuery = `${order.id} ${order.customer} ${order.contact} ${order.date}`
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesDate = !date || order.date.slice(0, 10) === date;
      const matchesStatus =
        status === "All" || orderStatus(order) === status;

      return matchesQuery && matchesDate && matchesStatus;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalPages = Math.max(1, Math.ceil(visible.length / ORDERS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageOrders = visible.slice(
    (currentPage - 1) * ORDERS_PER_PAGE,
    currentPage * ORDERS_PER_PAGE,
  );

  return (
    <>
      <SearchFilter
        onSearch={setQuery}
        placeholder="Search invoices or customers…"
      />

      <div className="mb-3 flex flex-wrap gap-1.5 sm:gap-2">
        {ORDER_FILTERS.map((filter) => {
          const active = status === filter.value;

          return (
            <Button
              key={filter.value}
              type="button"
              size="xs"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
            </Button>
          );
        })}
      </div>

      {visible.length > 0 ? (
        <>
          <div className="space-y-2.5">
            {pageOrders.map((order) => {
          const open = openId === order.docId;
          const status = orderStatus(order);
          const split = paymentSplit(order.payments);

          return (
            <Card
              key={order.docId}
              className={cn(
                "gap-0 overflow-hidden [--card-spacing:0rem]",
                open && "ring-2 ring-brand/25",
              )}
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : order.docId)}
                className={cn(
                  "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 text-left sm:px-4 sm:py-4 md:grid-cols-[1fr_1.3fr_1fr_auto]",
                  open && "bg-brand-soft",
                )}
                aria-expanded={open}
              >
                <div>
                  <div className="font-semibold">{order.id}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDateTime(order.date)}
                  </div>
                </div>
                <div className="hidden text-sm md:block">
                  {order.customer}
                  {order.contact ? (
                    <span className="block text-xs text-muted-foreground">
                      {order.contact}
                    </span>
                  ) : null}
                </div>
                <div className="hidden font-semibold md:block">
                  {formatCurrency(orderTotal(order))}
                </div>
                <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                  <span className="text-sm font-semibold md:hidden">
                    {formatCurrency(orderTotal(order))}
                  </span>
                  <StatusBadge tone={statusTone(status)}>{status}</StatusBadge>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </div>
              </button>

              {open ? (
                <CardContent className="border-t px-3 py-3 sm:px-4 sm:py-4">
                  <p className="mb-3 text-sm text-muted-foreground">
                    {order.customer}
                    {order.contact ? ` · ${order.contact}` : ""}
                    {order.paymentMethod ? ` · ${order.paymentMethod}` : ""}
                  </p>
                  <DataTable
                    headers={["Product", "Qty", "Unit", "Amount"]}
                    rows={order.items.map((item) => [
                      item.name,
                      item.qty,
                      formatCurrency(item.price),
                      formatCurrency(item.qty * item.price),
                    ])}
                  />

                  <div className="mt-4 grid gap-5 md:grid-cols-2">
                    <div>
                      <div className="mb-1 font-semibold">Payment split</div>
                      {order.payments.length ? (
                        <>
                          {(["Cash", "Card", "Cheque"] as const).map((method) =>
                            split[method] > 0 ? (
                              <DetailRow
                                key={method}
                                label={method}
                                value={formatCurrency(split[method])}
                              />
                            ) : null,
                          )}
                          {order.payments.some(
                            (payment) => payment.bankName || payment.checkNo,
                          ) ? (
                            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                              {order.payments.map((payment, index) =>
                                payment.bankName || payment.checkNo ? (
                                  <p key={index}>
                                    {payment.method}
                                    {payment.bankName
                                      ? ` · ${payment.bankName}`
                                      : ""}
                                    {payment.checkNo
                                      ? ` · cheque ${payment.checkNo}`
                                      : ""}
                                  </p>
                                ) : null,
                              )}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <p className="py-2 text-muted-foreground">
                          No payment yet
                        </p>
                      )}
                    </div>
                    <div>
                      <DetailRow
                        label="Bill total"
                        value={formatCurrency(orderTotal(order))}
                      />
                      <DetailRow
                        label="Tendered"
                        value={formatCurrency(order.amountPaid)}
                      />
                      <DetailRow
                        label="Discount"
                        value={`- ${formatCurrency(order.discount)}`}
                      />
                      <DetailRow
                        label={order.taxRate > 0 ? `Tax (${order.taxRate}%)` : "Tax"}
                        value={formatCurrency(order.tax)}
                      />
                      <DetailRow
                        label="Due"
                        value={formatCurrency(orderDue(order))}
                        valueClassName={
                          orderDue(order) > 0 ? "text-danger" : "text-brand-dark"
                        }
                      />
                      {orderChange(order) > 0 ? (
                        <DetailRow
                          label="Change given"
                          value={formatCurrency(orderChange(order))}
                        />
                      ) : null}
                      <DetailRow
                        label="Balance (POS)"
                        value={`${order.balance < 0 ? "-" : ""}${formatCurrency(
                          Math.abs(order.balance),
                        )}`}
                        valueClassName={
                          order.balance < 0 ? "text-danger" : "text-brand-dark"
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              ) : null}
            </Card>
          );
            })}
      </div>

      {visible.length > ORDERS_PER_PAGE ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            {(currentPage - 1) * ORDERS_PER_PAGE + 1}–
            {Math.min(currentPage * ORDERS_PER_PAGE, visible.length)} of{" "}
            {visible.length} orders
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
        </>
      ) : (
        <p className="py-2 text-muted-foreground">No orders found</p>
      )}
    </>
  );
}
