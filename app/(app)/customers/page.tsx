"use client";

import { CustomerList } from "@/components/customers/customer-list";
import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import {
  formatCurrency,
  orderPaid,
  orderTotal,
  sum,
} from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

export default function CustomersPage() {
  const { data, derived } = useAppData();
  const orders = data.orders;

  return (
    <>
      <PageHeader
        title="Customers"
        description="Contacts, purchases and POS account balances"
      />

      <StatGrid>
        <StatCard label="Customers" value={data.customers.length} />
        <StatCard
          label="Total purchases"
          value={formatCurrency(sum(orders, orderTotal))}
          tone="brand"
        />
        <StatCard label="Total paid" value={formatCurrency(sum(orders, orderPaid))} />      
        <StatCard
          label="Average order"
          value={formatCurrency(
            orders.length ? sum(orders, orderTotal) / orders.length : 0,
          )}
        />
      </StatGrid>

      <CustomerList />
    </>
  );
}
