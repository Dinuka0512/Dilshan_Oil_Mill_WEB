"use client";

import { DetailRow } from "@/components/common/detail-row";
import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatGrid } from "@/components/common/stat-card";
import { DataTable } from "@/components/common/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, sum } from "@/lib/data";
import { useAppData } from "@/lib/firebase/data-provider";

export default function AccountsPage() {
  const { data } = useAppData();
  const taxRate = data.taxRates[0]?.rate ?? 0;
  const payments = data.orders.flatMap((order) => order.payments);
  const cardTotal = sum(
    payments.filter((payment) => payment.method === "Card"),
    (payment) => payment.amount,
  );
  const chequeTotal = sum(
    payments.filter((payment) => payment.method === "Cheque"),
    (payment) => payment.amount,
  );

  const byBank = new Map<string, number>();
  for (const payment of payments) {
    if (payment.method === "Cash") continue;

    const key = payment.bankName || "Unassigned bank";
    byBank.set(key, (byBank.get(key) ?? 0) + payment.amount);
  }

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Bank accounts, tax rate and non-cash receipts from the POS"
      />

      <StatGrid>
        <StatCard label="Bank accounts" value={data.bankAccounts.length} tone="brand" />
        <StatCard label="Card receipts" value={formatCurrency(cardTotal)} />
        <StatCard label="Cheque receipts" value={formatCurrency(chequeTotal)} />
        <StatCard label="Tax rate" value={`${taxRate}%`} />
      </StatGrid>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Bank accounts</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {data.bankAccounts.length > 0 ? (
              <DataTable
                headers={["Bank", "Account number", "Holder", "Branch"]}
                rows={data.bankAccounts.map((account) => [
                  account.bankName || "Bank",
                  account.accountNumber || "—",
                  account.holderName || "—",
                  account.branch || "—",
                ])}
              />
            ) : (
              <p className="py-2 text-muted-foreground">
                No bank accounts have been added in the desktop POS yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Tax settings</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {data.taxRates.length > 0 ? (
              data.taxRates.map((rate) => (
                <DetailRow
                  key={rate.id}
                  label={`Tax record ${rate.id}`}
                  value={`${rate.rate}%`}
                />
              ))
            ) : (
              <p className="py-2 text-muted-foreground">
                No tax rate has been saved in the POS.
              </p>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              The POS applies this percentage to the invoice net total at the
              payment screen. Old invoices keep the tax rate they were saved
              with.
            </p>
          </CardContent>
        </Card>

        <Card className="gap-0 lg:col-span-2">
          <CardHeader className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
            <CardTitle>Card and cheque receipts by bank</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {byBank.size > 0 ? (
              [...byBank.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([bank, amount]) => (
                  <DetailRow
                    key={bank}
                    label={bank}
                    value={formatCurrency(amount)}
                  />
                ))
            ) : (
              <p className="py-2 text-muted-foreground">
                No card or cheque payments recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mt-5 text-xs text-muted-foreground">
        This screen is read-only. Bank accounts, tax settings and receipt
        methods are maintained in the desktop POS and mirrored here through
        Firestore.
      </p>
    </>
  );
}
