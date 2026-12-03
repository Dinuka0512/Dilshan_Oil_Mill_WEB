"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";
import { PageHeader } from "@/components/common/page-header";
import { SearchFilter } from "@/components/common/search-filter";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  customerOrders,
  formatCurrency,
  formatDate,
  isDuePaid,
  orderDue,
  orderTotal,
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

export default function DuesPage() {
  const { data, derived } = useAppData();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const collectedToday = derived.duePaymentsReceivedToday();
  const collectedTotal = derived.duePaymentsReceivedTotal();
  const receivedPayments = data.duePayments.filter(isDuePaid);

  const visible = data.dues
    .filter((due) =>
      `${due.customer} ${due.customerId}`.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => b.balance - a.balance);

  function customerFor(customerId: string, machineId: string, name: string) {
    return data.customers.find(
      (customer) =>
        customer.id === customerId &&
        (!machineId || !customer.machineId || customer.machineId === machineId),
    ) ?? data.customers.find((customer) => customer.name === name);
  }

  return (
    <>
      <PageHeader
        title="Dues"
        description="Customer balances and the DUE_ADDED / DUE_PAID ledger from the POS"
      />

      <StatGrid>
        <StatCard
          label="Outstanding"
          value={formatCurrency(derived.outstandingTotal())}
          tone="gold"
        />
        <StatCard
          label="Collected today"
          value={formatCurrency(collectedToday)}
          tone="brand"
        />
        <StatCard label="Customers owing" value={data.dues.length} />
        <StatCard label="Total customers" value={data.customers.length} />
      </StatGrid>

      <Card className="mb-5 gap-0">
        <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <CardTitle>How the POS tracks dues</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-x-6 px-4 pb-4 sm:px-5 sm:pb-5 md:grid-cols-2 md:gap-x-8">
          <DetailRow
            label="Customer due amount"
            value={formatCurrency(derived.outstandingTotal())}
          />
          <DetailRow
            label="Due added entries"
            value={formatCurrency(derived.dueAddedTotal())}
          />
          <DetailRow
            label="Due payments received"
            value={formatCurrency(collectedTotal)}
            valueClassName="text-brand-dark"
          />
          <DetailRow
            label="Outstanding after payments"
            value={formatCurrency(derived.outstandingTotal())}
          />
        </CardContent>
      </Card>

      <div className="mb-5">
        <CardTitle className="mb-2 text-base">Customer balances</CardTitle>
        <p className="text-sm text-muted-foreground">
          Open a customer to see invoices and the due-payment ledger. The desktop
          POS is the only place where dues can be paid or reconciled.
        </p>
      </div>

      <SearchFilter
        onSearch={setQuery}
        placeholder="Search customer name or ID…"
      />

      <div className="space-y-2.5">
        {visible.length > 0 ? (
          visible.map((due) => {
            const customer = customerFor(
              due.customerId,
              due.machineId,
              due.customer,
            );
            const ledger = customer ? derived.dueLedgerFor(customer) : [];
            const customerOrderList = customer
              ? customerOrders(data.orders, customer)
              : [];
            const open = openId === due.docId;

            return (
              <Card
                key={due.docId}
                className={cn(
                  "gap-0 overflow-hidden [--card-spacing:0rem]",
                  open && "ring-2 ring-brand/25",
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : due.docId)}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-3 text-left sm:gap-3 sm:px-4 sm:py-4",
                    open && "bg-brand-soft",
                  )}
                  aria-expanded={open}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-dark sm:size-10 sm:text-sm">
                    {initials(due.customer)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{due.customer}</div>
                    <div className="text-xs text-muted-foreground">
                      {due.customerId || "Customer"} · {customer?.phone || "No contact"}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-danger sm:text-base">
                      {formatCurrency(due.amount - due.paid)}
                    </div>
                    <div className="text-[11px] text-muted-foreground sm:text-xs">
                      {customerOrderList.length} invoices
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </button>

                {open ? (
                  <CardContent className="border-t px-3 py-3 sm:px-4 sm:py-4">
                    <div className="grid gap-4 md:grid-cols-2 md:gap-5">
                      <div>
                        <div className="mb-2 font-semibold">Invoices</div>
                        {customerOrderList.length ? (
                          <DataTable
                            headers={["Invoice", "Date", "Total", "Due"]}
                            rows={customerOrderList.map((order) => [
                              order.id,
                              formatDate(order.date),
                              formatCurrency(orderTotal(order)),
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
                          <p className="py-2 text-muted-foreground">
                            No invoices linked to this customer.
                          </p>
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
                          <p className="py-2 text-muted-foreground">
                            No due-ledger entries. The balance comes from the
                            customer record.
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                ) : null}
              </Card>
            );
          })
        ) : (
          <p className="py-2 text-muted-foreground">
            No outstanding customer balances.
          </p>
        )}
      </div>

      <Card className="mt-5 gap-0">
        <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <CardTitle>Due payments received</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          {receivedPayments.length > 0 ? (
            receivedPayments.map((payment) => (
              <DetailRow
                key={payment.docId}
                label={
                  <span>
                    {payment.customer}
                    <span className="block text-xs text-muted-foreground">
                      {payment.invoice} · {formatDate(payment.date)}
                      {payment.note ? ` · ${payment.note}` : ""}
                    </span>
                  </span>
                }
                value={
                  <span className="text-brand-dark">
                    +{formatCurrency(payment.amount)}
                  </span>
                }
              />
            ))
          ) : (
            <p className="py-2 text-muted-foreground">No due payments yet</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
