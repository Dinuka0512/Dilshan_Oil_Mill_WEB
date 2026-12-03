"use client";

import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
  MessageCircle,
  Minus,
  PackagePlus,
  Plus,
  ReceiptText,
  ShoppingBag,
  Trash2,
  UserRound,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatQuantity } from "@/lib/data";
import { generateQuotationPdf } from "@/lib/quotation-pdf";
import { useAppData } from "@/lib/firebase/data-provider";
import { cn } from "@/lib/utils";

type QuotationLine = { productIndex: number; priceIndex: number; qty: number; rate?: number };
type QuotationRow = {
  name: string;
  qty: number;
  price: number;
  amount: number;
  lineIndex: number;
};

type GeneratedQuotation = { name: string; size: number; pdf: ArrayBuffer };

function nextQuotationNumber(orders: { id: string }[]) {
  const year = new Date().getFullYear();
  const highest = orders.reduce((max, order) => {
    const match = order.id.match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  return `QT-${year}-${String(highest + 1).padStart(4, "0")}`;
}

function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  return digits.startsWith("0") ? `94${digits.slice(1)}` : digits;
}

function SectionHeader({
  icon,
  step,
  title,
  description,
}: {
  icon: ReactNode;
  step: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-2.5 border-b border-border/70 px-4 py-3.5 sm:gap-3 sm:px-5 sm:py-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark sm:size-9 [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-brand/80 uppercase">
          {step}
        </p>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function QuotationBuilder() {
  const { data } = useAppData();
  const products = data.products;
  const customers = data.customers;
  const taxRates = data.taxRates;

  const [customer, setCustomer] = useState(customers[0]?.name ?? "");
  const [phone, setPhone] = useState(customers[0]?.phone ?? "");
  const [selectedCustomer, setSelectedCustomer] = useState(
    customers.length ? "0" : "",
  );
  const [quotationNumber] = useState(() => nextQuotationNumber(data.orders));
  const [discount, setDiscount] = useState(0);
  const [lines, setLines] = useState<QuotationLine[]>([]);
  const [selectedProductIndex, setSelectedProductIndex] = useState("");
  const [selectedQty, setSelectedQty] = useState("1");
  const [selectedRate, setSelectedRate] = useState("");
  const [quotationDateTime] = useState(
    () =>
      new Date().toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
  );
  const [generated, setGenerated] = useState<GeneratedQuotation | null>(null);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showAlert = (message: string) => {
    setAlertMessage(message);
    setAlertOpen(true);
  };

  const selectedProduct =
    selectedProductIndex === ""
      ? undefined
      : products[Number(selectedProductIndex)];

  const rows: QuotationRow[] = lines.flatMap((line, lineIndex) => {
    const product = products[line.productIndex];

    if (!product) return [];

    const price = line.rate ?? product.prices[line.priceIndex]?.amount ?? product.price;

    return [
      {
        name: product.name,
        qty: line.qty,
        price,
        amount: price * line.qty,
        lineIndex,
      },
    ];
  });

  const subtotal = rows.reduce((total, row) => total + row.amount, 0);
  const totalUnits = rows.reduce((total, row) => total + row.qty, 0);
  const discountAmount = Number.isFinite(discount) ? Math.max(0, discount) : 0;
  const discountPercent = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
  const taxRate = taxRates[0]?.rate ?? 0;
  const tax = (subtotal * taxRate) / 100;
  const total = Math.max(0, subtotal - discountAmount + tax);

  const itemLabel = `${rows.length} item${rows.length === 1 ? "" : "s"}`;
  const unitLabel = `${totalUnits} unit${totalUnits === 1 ? "" : "s"}`;

  function addItem() {
    if (selectedProductIndex === "") {
      showAlert("Please select a product first.");
      return;
    }

    const product = products[Number(selectedProductIndex)];

    if (!product) return;

    if (!customer.trim() || !phone.trim()) {
      showAlert("Please add the customer name and contact first.");
      return;
    }

    const qty = Number(selectedQty);
    const rate = Number(selectedRate);

    if (!Number.isFinite(rate) || rate <= 0) {
      showAlert("Rate cannot be zero or lower than zero.");
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      showAlert("Quantity cannot be zero or less.");
      return;
    }

    if (qty > product.stock) {
      showAlert(
        `Quantity for ${product.name} cannot be more than the available stock (${formatQuantity(product.stock)}).`,
      );
      return;
    }

    setLines((current) => [
      ...current,
      { productIndex: Number(selectedProductIndex), priceIndex: 0, qty, rate },
    ]);
    setSelectedProductIndex("");
    setSelectedQty("1");
    setSelectedRate("");
  }

  function stepQty(delta: number) {
    const current = Number(selectedQty);
    const base = Number.isFinite(current) ? current : 1;

    setSelectedQty(
      String(Math.max(1, Math.round((base + delta) * 100) / 100)),
    );
  }

  function removeLine(lineIndex: number) {
    setLines((current) => current.filter((_, index) => index !== lineIndex));
  }

  async function generateQuotation() {
    try {
      const doc = await generateQuotationPdf({
        quotationId: quotationNumber,
        quotationDateTime,
        customerName: customer || "Customer",
        customerContact: phone || "-",
        hasContact: Boolean(customer.trim() && phone.trim()),
        rows,
        subTotal: subtotal,
        discountPercent,
        discount: discountAmount,
        taxRate,
        tax,
        total,
        footerCompany: "Dilshan Oil Mill",
      });

      const pdf = doc.output("arraybuffer") as ArrayBuffer;
      const blob = new Blob([pdf], { type: "application/pdf" });
      setGenerated({ name: `Quotation ${quotationNumber}`, size: blob.size, pdf });
    } catch (error) {
      console.error("Quotation PDF generation failed:", error);
      showAlert("Quotation PDF generation failed. Please try again.");
    }
  }

  function downloadQuotation() {
    if (!generated) return;

    const blob = new Blob([generated.pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quotationNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function sendOnWhatsApp() {
    const message =
      `*Dilshan Oil Mill – Quotation ${quotationNumber}*\n` +
      `Date: ${quotationDateTime}\n` +
      `Customer: ${customer}\n\n` +
      rows
        .map(
          (row) =>
            `• ${row.name} × ${row.qty} @ ${formatCurrency(row.price)} = ${formatCurrency(row.amount)}`,
        )
        .join("\n") +
      `\n\nDiscount: ${formatCurrency(discountAmount)}\n*Total: ${formatCurrency(total)}*`;

    window.open(
      `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  }

  return (
    <>
      <PageHeader
        title="Quotation"
        description="Build a polished quotation and share it with your customer in seconds."
        action={
          <div className="flex w-full min-w-0 items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 shadow-xs sm:w-auto">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-dark">
              <FileText className="size-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Quotation
              </p>
              <p className="truncate text-sm font-semibold text-brand-dark">
                {quotationNumber}
              </p>
            </div>
            <span className="mx-0.5 hidden h-7 w-px bg-border sm:block" />
            <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <CalendarDays className="size-3.5" />
              {quotationDateTime}
            </div>
          </div>
        }
      />

      <div className="grid items-start gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4 sm:space-y-5">
          <Card className="gap-0 border-border/80 shadow-sm [--card-spacing:0rem]">
            <SectionHeader
              icon={<UserRound />}
              step="Step 01"
              title="Customer details"
              description="Choose a saved customer or enter the details manually."
            />
            <div className="space-y-3.5 p-4 sm:space-y-4 sm:p-5">
              {customers.length ? (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="quotation-saved-customer"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Saved customer
                  </Label>
                  <Select
                    value={selectedCustomer}
                    onValueChange={(value) => {
                      const selected = customers[Number(value)];

                      setSelectedCustomer(value);
                      if (selected) {
                        setCustomer(selected.name);
                        setPhone(selected.phone);
                      }
                    }}
                  >
                    <SelectTrigger
                      id="quotation-saved-customer"
                      className="w-full bg-muted/30"
                    >
                      <SelectValue placeholder="Choose a customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((item, index) => (
                        <SelectItem key={item.docId} value={String(index)}>
                          {item.name} · {item.phone || "-"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  No saved customers yet. Enter the details below.
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="quotation-customer"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Customer name
                  </Label>
                  <Input
                    id="quotation-customer"
                    value={customer}
                    placeholder="Customer name"
                    className="bg-muted/30"
                    onChange={(event) => {
                      setCustomer(event.target.value);
                      setSelectedCustomer("");
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="quotation-phone"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Contact number
                  </Label>
                  <Input
                    id="quotation-phone"
                    value={phone}
                    placeholder="07X XXX XXXX"
                    className="bg-muted/30"
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setSelectedCustomer("");
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="gap-0 border-border/80 shadow-sm [--card-spacing:0rem]">
            <SectionHeader
              icon={<PackagePlus />}
              step="Step 02"
              title="Add products"
              description="Choose a product, set the quantity, then add it."
            />
            <div className="space-y-3 p-4 sm:p-5">
              <div className="space-y-1.5">
                <Label
                  htmlFor="quotation-product"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Product
                </Label>
                <Select
                  value={selectedProductIndex}
                  disabled={products.length === 0}
                  onValueChange={(value) => {
                    setSelectedProductIndex(value);

                    const product = products[Number(value)];
                    setSelectedQty("1");
                    setSelectedRate(
                      String(
                        product?.prices?.[0]?.amount ?? product?.price ?? "",
                      ),
                    );
                  }}
                >
                  <SelectTrigger
                    id="quotation-product"
                    className="h-11 w-full bg-muted/30"
                  >
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product, productIndex) => (
                      <SelectItem
                        key={product.docId}
                        value={String(productIndex)}
                      >
                        {product.name} – {formatCurrency(product.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedProduct ? (
                <div className="space-y-3 rounded-xl border border-brand/15 bg-brand-soft/50 p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-brand-dark">
                        {selectedProduct.name}
                      </p>
                      <p className="text-xs text-brand-dark/70">
                        Retail {formatCurrency(selectedProduct.price)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-6 shrink-0 border-brand/20 bg-background/70 text-[11px] font-medium text-brand-dark",
                        selectedProduct.stock <= 0 &&
                          "border-danger/20 bg-danger-soft text-danger",
                      )}
                    >
                      {selectedProduct.stock <= 0
                        ? "Out of stock"
                        : `${formatQuantity(selectedProduct.stock)} available`}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="quotation-qty"
                        className="text-xs font-medium text-brand-dark/70"
                      >
                        Quantity
                      </Label>
                      <div className="flex items-stretch overflow-hidden rounded-md border border-input bg-background shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0 rounded-none text-muted-foreground"
                          aria-label="Decrease quantity"
                          disabled={Number(selectedQty) <= 1}
                          onClick={() => stepQty(-1)}
                        >
                          <Minus />
                        </Button>
                        <Input
                          id="quotation-qty"
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min={1}
                          max={selectedProduct.stock}
                          className="h-9 min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-center shadow-none focus-visible:ring-0"
                          value={selectedQty}
                          onChange={(event) => setSelectedQty(event.target.value)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0 rounded-none text-muted-foreground"
                          aria-label="Increase quantity"
                          disabled={
                            Number(selectedQty) >= selectedProduct.stock
                          }
                          onClick={() => stepQty(1)}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="quotation-rate"
                        className="text-xs font-medium text-brand-dark/70"
                      >
                        Unit price (Rs.)
                      </Label>
                      <Input
                        id="quotation-rate"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        className="h-9 bg-background"
                        value={selectedRate}
                        onChange={(event) => setSelectedRate(event.target.value)}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-brand-dark/70">
                    Price is filled from the product. Change it if you need a
                    custom rate.
                  </p>

                  <Button
                    type="button"
                    className="h-10 w-full shadow-sm"
                    disabled={selectedProduct.stock <= 0}
                    onClick={addItem}
                  >
                    <Plus />
                    Add to quotation
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-5 text-center">
                  <p className="text-sm font-medium">
                    {products.length
                      ? "Select a product to continue"
                      : "No products available"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {products.length
                      ? "Quantity and price fields will appear here."
                      : "Add products in the Stock page first."}
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card className="gap-0 border-border/80 shadow-sm [--card-spacing:0rem]">
            <div className="flex items-start justify-between gap-2.5 border-b border-border/70 px-4 py-3.5 sm:gap-3 sm:px-5 sm:py-4">
              <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark sm:size-9 [&_svg]:size-4">
                  <ReceiptText />
                </span>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-brand/80 uppercase">
                    Step 03
                  </p>
                  <h2 className="text-sm font-semibold text-foreground">
                    Review items
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Check quantities and rates before generating the PDF.
                  </p>
                </div>
              </div>
              <Badge
                variant="secondary"
                className="mt-0.5 h-6 shrink-0 bg-muted text-[11px] font-medium text-muted-foreground"
              >
                {itemLabel}
              </Badge>
            </div>

            {rows.length ? (
              <>
                <div className="divide-y divide-border/60 sm:hidden">
                  {rows.map((row, index) => (
                    <div
                      key={`${row.lineIndex}-${index}`}
                      className="flex items-start gap-2.5 px-4 py-3"
                    >
                      <span className="mt-0.5 w-5 shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {row.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          {row.qty} × {formatCurrency(row.price)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatCurrency(row.amount)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="-mr-1.5 h-7 text-muted-foreground hover:bg-danger-soft hover:text-danger"
                          aria-label={`Remove ${row.name}`}
                          onClick={() => removeLine(row.lineIndex)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[540px] border-collapse">
                    <thead>
                      <tr className="bg-muted/50 text-left text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        <th className="px-5 py-3 font-semibold">#</th>
                        <th className="px-5 py-3 font-semibold">Description</th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Qty
                        </th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Rate
                        </th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Amount
                        </th>
                        <th className="w-12 px-3 py-3">
                          <span className="sr-only">Remove</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, index) => (
                        <tr
                          key={`${row.lineIndex}-${index}`}
                          className="group border-t border-border/60 transition-colors hover:bg-muted/30"
                        >
                          <td className="px-5 py-3.5 text-xs text-muted-foreground tabular-nums">
                            {String(index + 1).padStart(2, "0")}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="font-medium">{row.name}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right tabular-nums">
                            {row.qty}
                          </td>
                          <td className="px-5 py-3.5 text-right text-muted-foreground tabular-nums">
                            {formatCurrency(row.price)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                            {formatCurrency(row.amount)}
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="text-muted-foreground opacity-70 hover:bg-danger-soft hover:text-danger group-hover:opacity-100"
                              aria-label={`Remove ${row.name}`}
                              onClick={() => removeLine(row.lineIndex)}
                            >
                              <Trash2 />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center sm:px-5 sm:py-12">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <ShoppingBag className="size-5" />
                </span>
                <p className="font-medium">No items added yet</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Choose a product above to start building your quotation.
                </p>
              </div>
            )}

            {rows.length ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <span>
                  {itemLabel} · {unitLabel}
                </span>
                <button
                  type="button"
                  className="font-medium text-danger/80 transition-colors hover:text-danger"
                  onClick={() => setLines([])}
                >
                  Clear all
                </button>
              </div>
            ) : null}
          </Card>
        </div>

        <aside className="space-y-4 sm:space-y-5 xl:sticky xl:top-6">
          <Card className="gap-0 border-border/80 shadow-sm [--card-spacing:0rem]">
            <div className="flex items-center gap-2.5 border-b border-border/70 px-4 py-3.5 sm:gap-3 sm:px-5 sm:py-4">
              <span className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-brand-dark sm:size-9 [&_svg]:size-4">
                <ReceiptText />
              </span>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-brand/80 uppercase">
                  Overview
                </p>
                <h2 className="text-sm font-semibold text-foreground">
                  Quotation summary
                </h2>
              </div>
            </div>

            <div className="space-y-3.5 p-4 sm:space-y-4 sm:p-5">
              <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                <span>{itemLabel}</span>
                <span>{unitLabel}</span>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="quotation-discount"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Discount (Rs.)
                </Label>
                <Input
                  id="quotation-discount"
                  type="number"
                  min={0}
                  placeholder="0"
                  className="bg-muted/30"
                  value={discount}
                  onChange={(event) => setDiscount(Number(event.target.value) || 0)}
                />
                {discountPercent > 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    {discountPercent.toFixed(1)}% off the subtotal
                  </p>
                ) : null}
              </div>

              <div className="space-y-2.5 border-t border-dashed border-border pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="font-medium text-danger tabular-nums">
                    - {formatCurrency(discountAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    Tax{taxRate > 0 ? ` (${taxRate}%)` : ""}
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(tax)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-brand/15 bg-brand-soft/70 p-4">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-dark/70 uppercase">
                  Quotation total
                </p>
                <p className="mt-1 text-xl font-bold tracking-tight text-brand-dark tabular-nums sm:text-2xl">
                  {formatCurrency(total)}
                </p>
              </div>

              <Button
                className="w-full gap-2 py-4 shadow-sm sm:py-5"
                type="button"
                onClick={generateQuotation}
                disabled={rows.length === 0}
              >
                <FileText />
                Generate quotation
              </Button>
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                Creates a PDF you can download or send on WhatsApp.
              </p>
            </div>
          </Card>

          {generated ? (
            <Card className="animate-in gap-0 border-brand/20 bg-brand-soft/30 shadow-sm fade-in-0 slide-in-from-bottom-2 duration-300 [--card-spacing:0rem]">
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-primary-foreground">
                    <CheckCircle2 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-brand/80 uppercase">
                      Ready to share
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {generated.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF · {(generated.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid gap-2">
                  <Button
                    type="button"
                    onClick={downloadQuotation}
                    className="w-full"
                  >
                    <Download />
                    Download PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={sendOnWhatsApp}
                    className="w-full border-whatsapp/30 bg-whatsapp/10 text-whatsapp-dark hover:bg-whatsapp/20"
                  >
                    <MessageCircle />
                    Share on WhatsApp
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>

      <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent>
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Quotation</AlertTitle>
            <AlertDescription>{alertMessage}</AlertDescription>
          </Alert>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setAlertOpen(false)}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
