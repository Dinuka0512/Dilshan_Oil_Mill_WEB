import { BrandLogo } from "@/components/brand-logo";
import { DataTable } from "@/components/common/data-table";
import { DetailRow } from "@/components/common/detail-row";

export type QuotationRow = {
  name: string;
  qty: number;
  price: number;
  amount: number;
};

export function QuotationPreview({
  number,
  date,
  customer,
  rows,
  discount,
  total,
  format,
}: {
  number: string;
  date: string;
  customer: string;
  rows: QuotationRow[];
  discount: number;
  total: number;
  format: (value: number) => string;
}) {
  return (
    <div className="paper rounded-lg border border-border p-5 shadow-none">
      <BrandLogo className="h-11 w-auto" />
      <h3 className="mt-3 mb-0.5 text-[15px] font-semibold">
        Quotation {number}
      </h3>
      <div className="mb-2.5 text-muted-foreground">
        {date} · {customer || "Customer"}
      </div>

      {rows.length > 0 ? (
        <DataTable
          headers={["Item", "Qty", "Unit", "Amount"]}
          rows={rows.map((row) => [
            row.name,
            row.qty,
            format(row.price),
            format(row.amount),
          ])}
        />
      ) : (
        <p className="py-2 text-muted-foreground">No items yet</p>
      )}

      <div className="mt-3">
        <DetailRow label="Discount" value={`- ${format(discount)}`} />
        <DetailRow
          label="Total"
          value={
            <span className="text-lg font-bold text-[#2C6E2A]">
              {format(total)}
            </span>
          }
        />
      </div>
    </div>
  );
}
