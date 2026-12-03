"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { DataTable } from "@/components/common/data-table";
import { SearchFilter } from "@/components/common/search-filter";
import { StatusBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  customerOrders,
  formatCurrency,
  formatDate,
  isDuePaid,
  orderDue,
  orderPaid,
  orderTotal,
  sum,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

type CustomerFilter =
  | "All"
  | "With due"
  | "Paid"
  | "Has orders"
  | "No orders";

const CUSTOMER_FILTERS: CustomerFilter[] = [
  "All",
  "With due",
  "Paid",
  "Has orders",
  "No orders",
];

export function CustomerList() {
  const { data, derived } = useAppData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CustomerFilter>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = data.customers.filter((customer) => {
    const matchesQuery = `${customer.name} ${customer.phone} ${customer.id}`
      .toLowerCase()
      .includes(query.toLowerCase());

    if (!matchesQuery) return false;

    const due = derived.customerOutstanding(customer);
    const orders = customerOrders(data.orders, customer);

    if (filter === "With due") return due > 0;
    if (filter === "Paid") return due <= 0;
    if (filter === "Has orders") return orders.length > 0;
    if (filter === "No orders") return orders.length === 0;

    return true;
  });

  return (
    <>
      <SearchFilter onSearch={setQuery} placeholder="Search customers…" />

      <div className="mb-3 flex flex-wrap gap-1.5 sm:gap-2">
        {CUSTOMER_FILTERS.map((option) => {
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
        {visible.length > 0 ? visible.map((customer) => {
          const customerOrderList = customerOrders(data.orders, customer);
          const due = derived.customerOutstanding(customer);
          const ledger = derived.dueLedgerFor(customer);
          const open = openId === customer.docId;

          return (
            <Card
              key={customer.docId}
              className={cn(
                "gap-0 overflow-hidden [--card-spacing:0rem]",
                open && "ring-2 ring-brand/25",
              )}
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : customer.docId)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-3 text-left sm:gap-3 sm:px-4 sm:py-4",
                  open && "bg-brand-soft",
                )}
                aria-expanded={open}
              >
                <Avatar size="lg">
                  <AvatarFallback className="bg-brand-soft font-semibold text-brand-dark">
                    {initials(customer.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{customer.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {customer.id || "Customer"} · {customer.phone || "No contact"}
                  </div>
                </div>
                <div className="hidden text-right sm:block">
                  <div className="font-semibold">
                    {formatCurrency(sum(customerOrderList, orderTotal))}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {customerOrderList.length} orders
                  </div>
                </div>
                <StatusBadge
                  tone={due > 0 ? "danger" : "success"}
                  className="px-2 text-[11px] sm:px-2.5 sm:text-xs"
                >
                  {due > 0 ? (
                    <>
                      <span className="sm:hidden">Due</span>
                      <span className="hidden sm:inline">
                        {formatCurrency(due)} due
                      </span>
                    </>
                  ) : (
                    "Paid"
                  )}
                </StatusBadge>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    open && "rotate-180",
                  )}
                />
              </button>

              {open ? (
                <CardContent className="border-t px-3 py-3 sm:px-4 sm:py-4">
                  <div className="mb-3 grid gap-x-6 gap-y-2 sm:mb-4 sm:grid-cols-2">
                    <div>
                      <div className="font-semibold">
                        {formatCurrency(sum(customerOrderList, orderTotal))}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Total purchases
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold text-danger">
                        {formatCurrency(due)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Outstanding due
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-5">
                    <div>
                      <div className="mb-2 font-semibold">Invoices</div>
                      {customerOrderList.length ? (
                        <DataTable
                          headers={["Invoice", "Date", "Total", "Paid", "Due"]}
                          rows={customerOrderList.map((order) => [
                            order.id,
                            formatDate(order.date),
                            formatCurrency(orderTotal(order)),
                            formatCurrency(orderPaid(order)),
                            <span
                              key={order.docId}
                              className={
                                orderDue(order) > 0
                                  ? "font-semibold text-danger"
                                  : "text-muted-foreground"
                              }
                            >
                              {formatCurrency(orderDue(order))}
                            </span>,
                          ])}
                        />
                      ) : (
                        <p className="py-3 text-muted-foreground">No orders yet</p>
                      )}
                    </div>

                    <div>
                      <div className="mb-2 font-semibold">Due ledger</div>
                      {ledger.length ? (
                        <DataTable
                          headers={["Date", "Type", "Invoice", "Amount"]}
                          rows={ledger.map((payment) => {
                            const paid = isDuePaid(payment);

                            return [
                              formatDate(payment.date),
                              paid ? "Paid" : "Due added",
                              payment.invoice || "Account",
                              <span
                                key={payment.docId}
                                className={
                                  paid
                                    ? "font-semibold text-brand-dark"
                                    : "font-semibold text-danger"
                                }
                                title={payment.note}
                              >
                                {paid ? "+" : "-"}
                                {formatCurrency(payment.amount)}
                              </span>,
                            ];
                          })}
                        />
                      ) : (
                        <p className="py-3 text-muted-foreground">
                          No due-ledger entries for this customer.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              ) : null}
            </Card>
          );
        }) : (
          <p className="py-2 text-muted-foreground">No customers found</p>
        )}
      </div>
    </>
  );
}
