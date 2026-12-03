"use client";

import { StatCard, StatGrid } from "@/components/common/stat-card";
import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge, statusTone } from "@/components/common/status-badge";
import { MonthlySalesChart } from "@/components/dashboard/monthly-sales-chart";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { TopProducts } from "@/components/dashboard/top-products";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  formatCurrency,
  formatDate,
  formatQuantity,
  orderTotal,
  stockStatus,
  sum,
  type PaymentMethod,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

const methodColors: Record<PaymentMethod, string> = {
  Cash: "[&>[data-slot=progress-indicator]]:bg-brand",
  Card: "[&>[data-slot=progress-indicator]]:bg-gold",
  Cheque: "[&>[data-slot=progress-indicator]]:bg-[#2C6E2A]",
};

export default function DashboardPage() {
  const { data, derived } = useAppData();
  const today = derived.todaysOrders();
  const salesToday = sum(today, orderTotal);
  const breakdown = derived.paymentBreakdown();
  const totals = derived.paymentTotals();
  const receivedToday = sum(Object.values(breakdown), (value) => value);
  const outstanding = derived.outstandingTotal();
  const lowStock = data.products.filter(
    (product) => stockStatus(product) !== "In stock",
  );
  const collectedToday = derived.duePaymentsReceivedToday();
  const giftedUnits = sum(data.gifts, (gift) =>
    sum(gift.items, (item) => item.qty),
  );
  const averageOrder = data.orders.length
    ? derived.totalSales() / data.orders.length
    : 0;
  const recentSales = derived.recentOrders(5);
  const todaysProducts = derived.todaysProductSales();

  return (
    <>
      <PageHeader title="Today" description="Your business at a glance, live from the POS" />

      <StatGrid>
        <StatCard label="This week" value={formatCurrency(data.weekSales)} />
        <StatCard label="Sales today" value={formatCurrency(salesToday)} tone="brand" />
        <StatCard label="Total customers" value={data.customers.length} />
        <StatCard label="Total products" value={data.products.length} />
      </StatGrid>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <SalesChart />
        <MonthlySalesChart />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Received today by method</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {(Object.keys(breakdown) as PaymentMethod[]).map((method) => (
              <div key={method} className="pt-1">
                <DetailRow label={method} value={formatCurrency(breakdown[method])} />
                <Progress
                  value={receivedToday ? (breakdown[method] / receivedToday) * 100 : 0}
                  className={`h-2 ${methodColors[method]}`}
                />
              </div>
            ))}
            <div className="mt-3 border-t pt-1">
              <DetailRow label="Cash received" value={formatCurrency(totals.cash)} />
              <DetailRow label="Change paid back" value={formatCurrency(totals.change)} />
              <DetailRow
                label="New dues from today"
                value={formatCurrency(totals.due)}
                valueClassName={totals.due > 0 ? "text-danger" : undefined}
              />
              <DetailRow
                label="Dues collected today"
                value={formatCurrency(totals.duePaymentsReceived)}
                valueClassName="text-brand-dark"
              />
              <DetailRow
                label="Net cash in drawer"
                value={formatCurrency(derived.netCashToday())}
                valueClassName="font-bold text-brand-dark"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Dues</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <DetailRow label="Total outstanding" value={formatCurrency(outstanding)} />
            <DetailRow
              label="Customers owing"
              value={data.dues.length}
            />
            <DetailRow
              label="Due payments received"
              value={formatCurrency(derived.duePaymentsReceivedTotal())}
              valueClassName="text-brand-dark"
            />
            <DetailRow label="Gifted units" value={giftedUnits} />
            <div className="mt-2 space-y-1">
              {data.dues.slice(0, 3).length > 0 ? (
                data.dues.slice(0, 3).map((due) => (
                  <DetailRow
                    key={due.docId}
                    label={
                      <span className="text-sm">
                        {due.customer}
                        <span className="block text-xs text-muted-foreground">
                          {due.customerId || "Customer"}
                        </span>
                      </span>
                    }
                    value={formatCurrency(due.amount - due.paid)}
                    valueClassName="font-medium text-danger"
                  />
                ))
              ) : (
                <p className="py-2 text-muted-foreground">
                  No outstanding dues
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Recent sales</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {recentSales.length > 0 ? (
              <DataTable
                headers={["Invoice", "Date", "Customer", "Qty", "Total"]}
                rows={recentSales.map((order) => [
                  order.id,
                  formatDate(order.date),
                  order.customer,
                  order.items.reduce((total, item) => total + item.qty, 0),
                  formatCurrency(orderTotal(order)),
                ])}
              />
            ) : (
              <p className="py-2 text-muted-foreground">No sales yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Today&apos;s product sales</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {todaysProducts.length > 0 ? (
              <DataTable
                headers={["Product", "Qty", "Amount"]}
                rows={todaysProducts.map((product) => [
                  product.name,
                  product.qty,
                  formatCurrency(product.amount),
                ])}
              />
            ) : (
              <p className="py-2 text-muted-foreground">No sales today</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <TopProducts />
        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Stock</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <DetailRow label="Products" value={data.products.length} />
            <DetailRow
              label="Low stock"
              value={lowStock.length}
              valueClassName="text-danger"
            />
            <div className="mt-2 space-y-1">
              {lowStock.length > 0 ? (
                lowStock.map((product) => {
                  const status = stockStatus(product);

                  return (
                    <DetailRow
                      key={product.docId}
                      label={
                        <span className="text-sm">
                          {product.name}
                          <span className="block text-xs text-muted-foreground">
                            {product.sku}
                          </span>
                        </span>
                      }
                      value={
                        <StatusBadge tone={statusTone(status)}>
                          {product.stock <= 0
                            ? "Out of stock"
                            : `${formatQuantity(product.stock)} left`}
                        </StatusBadge>
                      }
                    />
                  );
                })
              ) : (
                <p className="py-2 text-muted-foreground">
                  No low stock products
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0">
        <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <CardTitle>Customers</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="space-y-1">
            {data.customers.slice(0, 6).length > 0 ? (
              data.customers.slice(0, 6).map((customer) => {
                const due = derived.customerOutstanding(customer);

                return (
                  <DetailRow
                    key={customer.docId}
                    label={
                      <span>
                        {customer.name}
                        <span className="block text-xs text-muted-foreground">
                          {customer.id || "Customer"} ·{" "}
                          {customer.phone || "No contact"}
                        </span>
                      </span>
                    }
                    value={
                      due > 0 ? (
                        <StatusBadge tone="danger">
                          {formatCurrency(due)} due
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="success">Paid</StatusBadge>
                      )
                    }
                  />
                );
              })
            ) : (
              <p className="py-2 text-muted-foreground">No customers found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
