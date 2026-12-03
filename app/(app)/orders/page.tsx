"use client";

import { useState } from "react";

import { DatePicker } from "@/components/common/date-picker";
import { DetailRow } from "@/components/common/detail-row";
import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { OrderList } from "@/components/orders/order-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  asDateKey,
  formatCurrency,
  formatDate,
  orderDue,
  orderTotal,
  sum,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

export default function OrdersPage() {
  const { data, derived } = useAppData();
  const [date, setDate] = useState("");

  const orders = data.orders;
  const dayOrders = date
    ? orders.filter((order) => asDateKey(order.date) === date)
    : null;
  const totals = date ? derived.paymentTotals(date) : derived.paymentTotals();
  const netCash = date ? derived.netCashFor(date) : derived.netCashToday();
  const periodLabel = date ? formatDate(date) : "today";

  return (
    <>
      <PageHeader
        title="Orders"
        description={
          date
            ? `Showing ${formatDate(date)} — ${dayOrders?.length ?? 0} order${
                dayOrders?.length === 1 ? "" : "s"
              }`
            : "Every POS invoice with its items, split payments and balance"
        }
        action={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <DatePicker
              value={date}
              onChange={setDate}
              placeholder="Filter by date"
              ariaLabel="Filter orders by date"
              className="min-w-0 flex-1 sm:w-auto sm:flex-none"
            />
            {date ? (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setDate("")}
              >
                Clear
              </Button>
            ) : null}
          </div>
        }
      />

      <StatGrid>
        {date ? (
          <>
            <StatCard
              label="Sales"
              value={formatCurrency(sum(dayOrders ?? [], orderTotal))}
              tone="brand"
            />
            <StatCard label="Orders" value={dayOrders?.length ?? 0} />
            <StatCard
              label="New dues"
              value={formatCurrency(sum(dayOrders ?? [], orderDue))}
              tone="gold"
            />
            <StatCard label="Net cash" value={formatCurrency(netCash)} />
          </>
        ) : (
          <>
            <StatCard
              label="Total sales"
              value={formatCurrency(sum(orders, orderTotal))}
              tone="brand"
            />
            <StatCard
              label="Sales today"
              value={formatCurrency(sum(derived.todaysOrders(), orderTotal))}
            />
            <StatCard
              label="Outstanding due"
              value={formatCurrency(derived.outstandingTotal())}
              tone="gold"
            />
            <StatCard label="Orders" value={orders.length} />
          </>
        )}
      </StatGrid>

      <Card className="mb-5 gap-0">
        <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <CardTitle>
            {date
              ? `Payment summary · ${formatDate(date)}`
              : "Today's payment summary"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-x-6 px-4 pb-4 sm:px-5 sm:pb-5 md:grid-cols-2 md:gap-x-8">
          <DetailRow label="Cash received" value={formatCurrency(totals.cash)} />
          <DetailRow label="Card received" value={formatCurrency(totals.card)} />
          <DetailRow label="Cheque received" value={formatCurrency(totals.cheque)} />
          <DetailRow
            label="Change paid back"
            value={formatCurrency(totals.change)}
          />
          <DetailRow
            label={`New dues from ${periodLabel}`}
            value={formatCurrency(totals.due)}
            valueClassName={totals.due > 0 ? "text-danger" : undefined}
          />
          <DetailRow
            label={`Dues collected ${date ? "on this day" : "today"}`}
            value={formatCurrency(totals.duePaymentsReceived)}
            valueClassName="text-brand-dark"
          />
          <DetailRow
            label="Net cash in drawer"
            value={formatCurrency(netCash)}
            valueClassName="text-brand-dark"
          />
        </CardContent>
      </Card>

      <OrderList date={date} />
    </>
  );
}
