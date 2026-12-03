"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  collection,
  getDocs,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";

import { LoadingScreen } from "@/components/common/loading-screen";
import { createDerived } from "@/lib/derived";
import {
  dateKey,
  weekStartKey,
  type AppData,
  type BankAccount,
  type Customer,
  type Due,
  type DuePayment,
  type Gift,
  type GiftItem,
  type MonthlySale,
  type Order,
  type OrderItem,
  type Payment,
  type PaymentMethod,
  type Product,
  type ProductPrice,
  type Supplier,
  type TaxRate,
  type WeeklySale,
} from "@/lib/data";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/firebase/auth-provider";

type DataSource = "firestore" | "local";

type DataContextValue = {
  data: AppData;
  derived: ReturnType<typeof createDerived>;
  source: DataSource;
  error: string | null;
  lastUpdated: string | null;
  refresh: () => void;
};

type DataDocument = {
  docId: string;
  data: Record<string, unknown>;
};

type Indexed<T> = {
  byKey: Map<string, T>;
  byId: Map<string, T>;
};

const DataContext = createContext<DataContextValue | null>(null);

const emptyData: AppData = {
  products: [],
  orders: [],
  customers: [],
  dues: [],
  duePayments: [],
  gifts: [],
  suppliers: [],
  bankAccounts: [],
  taxRates: [],
  weeklySales: [],
  monthlySales: [],
  weekSales: 0,
};

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);

  return Number.isFinite(number) ? number : 0;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * The POS mirror writes `isDeleted` as a boolean, but older/manual documents
 * may use `1` or `"true"` (and the POS database column is `is_deleted`). Treat
 * every truthy representation as deleted so soft-deleted rows never reach the
 * pages, totals or derived data.
 */
function isDeleted(data: Record<string, unknown>) {
  const value = data.isDeleted ?? data.is_deleted;

  return (
    value === true ||
    value === 1 ||
    value === "true" ||
    value === "1"
  );
}

function toDocuments(
  snapshot: QueryDocumentSnapshot<DocumentData, DocumentData>[],
) {
  return snapshot.map((item) => ({ docId: item.id, data: item.data() }));
}

/** Documents that have not been soft-deleted in the POS. */
function activeDocuments(
  snapshot: QueryDocumentSnapshot<DocumentData, DocumentData>[],
) {
  return toDocuments(snapshot).filter((item) => !isDeleted(item.data));
}

/**
 * A document's last cloud sync time. `cloudSyncedAt` is a Firestore timestamp;
 * older mirrors may only have `updatedAt`/`createdAt` strings.
 */
function documentSyncedAt(data: Record<string, unknown>) {
  const synced = data.cloudSyncedAt;
  if (synced && typeof (synced as { toMillis?: unknown }).toMillis === "function") {
    return (synced as { toMillis: () => number }).toMillis();
  }

  for (const key of ["updatedAt", "createdAt"]) {
    const raw = data[key];
    if (typeof raw === "string") {
      const parsed = Date.parse(raw);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }

  return 0;
}

/**
 * The POS prefixes every document id with the machine id of the desktop install
 * that wrote it. Reinstalling the POS gives it a new machine id, and the old
 * machine's documents stay in Firestore forever. Without this filter the
 * dashboard merges the old copies with the current ones and keeps showing rows
 * that were deleted from the live POS.
 *
 * The machine that synced most recently is the active install, so only its
 * documents (plus unprefixed legacy documents) are shown.
 */
function activeMachineId(
  snapshots: QuerySnapshot<DocumentData, DocumentData>[],
) {
  const latestByMachine = new Map<string, number>();

  for (const snapshot of snapshots) {
    for (const document of snapshot.docs) {
      const data = document.data();
      const machineId = asString(data.machineId);
      if (!machineId) continue;

      const syncedAt = documentSyncedAt(data);
      const current = latestByMachine.get(machineId) ?? 0;
      if (syncedAt > current) latestByMachine.set(machineId, syncedAt);
    }
  }

  let activeId = "";
  let activeTime = -1;

  for (const [machineId, syncedAt] of latestByMachine) {
    if (syncedAt > activeTime) {
      activeId = machineId;
      activeTime = syncedAt;
    }
  }

  return activeId;
}

/** Keeps documents from the active POS install, or legacy docs without one. */
function selectActiveDocuments(
  snapshot: QueryDocumentSnapshot<DocumentData, DocumentData>[],
  activeId: string,
) {
  const documents = activeDocuments(snapshot);
  if (!activeId) return documents;

  return documents.filter((item) => {
    const machineId = asString(item.data.machineId);
    return !machineId || machineId === activeId;
  });
}

function linkKey(machineId: string, id: string) {
  return `${machineId}::${id}`;
}

function indexById<T>(
  items: T[],
  getId: (item: T) => string,
  getMachineId: (item: T) => string,
): Indexed<T> {
  const byKey = new Map<string, T>();
  const byId = new Map<string, T>();

  for (const item of items) {
    const id = getId(item);
    if (!id) continue;

    byKey.set(linkKey(getMachineId(item), id), item);
    byId.set(id, item);
  }

  return { byKey, byId };
}

function pick<T>(index: Indexed<T>, machineId: string, id: string) {
  if (!id) return undefined;

  return index.byKey.get(linkKey(machineId, id)) ?? index.byId.get(id);
}

function asPaymentMethod(value: unknown): PaymentMethod {
  const method = asString(value).trim().toLowerCase();

  if (method === "card") return "Card";
  if (method === "cheque" || method === "checque" || method === "check") {
    return "Cheque";
  }
  return "Cash";
}

function parsePriceQty(
  raw: unknown,
  fallbackPrice: number,
  fallbackQty: number,
): { price: number; qty: number }[] {
  const rows: { price: number; qty: number }[] = [];

  if (typeof raw === "string") {
    const pattern =
      /\[\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*\]/g;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(raw)) !== null) {
      rows.push({
        price: Number(match[1]),
        qty: Number(match[2]),
      });
    }
  } else if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (Array.isArray(entry) && entry.length >= 2) {
        rows.push({ price: Number(entry[0]), qty: Number(entry[1]) });
        continue;
      }

      const record = asRecord(entry);
      if (Object.keys(record).length > 0) {
        rows.push({
          price: asNumber(record.price ?? record.amount),
          qty: asNumber(record.qty ?? record.quantity),
        });
      }
    }
  }

  const clean = rows.filter(
    (row) =>
      Number.isFinite(row.price) &&
      Number.isFinite(row.qty) &&
      row.price >= 0 &&
      row.qty >= 0,
  );

  if (clean.length === 0 && (fallbackPrice > 0 || fallbackQty > 0)) {
    clean.push({ price: fallbackPrice, qty: fallbackQty });
  }

  return clean;
}

function toProductPrices(rows: { price: number; qty: number }[]): ProductPrice[] {
  return rows.map((row, index) => ({
    label: rows.length === 1 ? "Retail" : `Price ${index + 1}`,
    amount: row.price,
    qty: row.qty,
  }));
}

function groupByOrder(documents: DataDocument[]) {
  const byKey = new Map<string, DataDocument[]>();
  const byId = new Map<string, DataDocument[]>();

  for (const document of documents) {
    const orderId = asString(document.data.orderId);
    if (!orderId) continue;

    const machineId = asString(document.data.machineId);
    const key = linkKey(machineId, orderId);

    byKey.set(key, [...(byKey.get(key) ?? []), document]);
    byId.set(orderId, [...(byId.get(orderId) ?? []), document]);
  }

  return { byKey, byId };
}

function rowsForOrder(
  groups: ReturnType<typeof groupByOrder>,
  machineId: string,
  orderId: string,
) {
  return (
    groups.byKey.get(linkKey(machineId, orderId)) ??
    groups.byId.get(orderId) ??
    []
  );
}

function buildWeeklySales(orders: Order[]): WeeklySale[] {
  const today = new Date();
  const entries: WeeklySale[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - offset,
    );
    const key = dateKey(date);
    const value = orders
      .filter((order) => order.date.slice(0, 10) === key)
      .reduce((total, order) => total + order.total, 0);

    entries.push({
      day: date.toLocaleDateString("en-GB", { weekday: "short" }),
      value,
    });
  }

  return entries;
}

/** Six calendar months, matching the POS dashboard line chart. */
function buildMonthlySales(orders: Order[]): MonthlySale[] {
  const today = new Date();
  const entries: MonthlySale[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const value = orders
      .filter((order) => order.date.slice(0, 7) === key)
      .reduce((total, order) => total + order.total, 0);

    entries.push({
      month: date.toLocaleDateString("en-GB", { month: "short" }),
      value,
    });
  }

  return entries;
}

function errorMessage(error: unknown) {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";

  if (code) return code;
  if (error instanceof Error && error.message) return error.message;
  return "";
}

function withTimeout<T>(promise: Promise<T>, milliseconds = 25000) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Firestore did not respond in time.")),
      milliseconds,
    );

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function readFirestoreData(): Promise<{
  data: AppData;
  source: DataSource;
  error: string | null;
}> {
  try {
    const [
      productsSnapshot,
      ordersSnapshot,
      customersSnapshot,
      suppliersSnapshot,
      orderDetailsSnapshot,
      orderPaymentsSnapshot,
      duePaymentsSnapshot,
      giftingSnapshot,
      giftingDetailsSnapshot,
      bankAccountsSnapshot,
      taxSnapshot,
    ] = await Promise.all([
      // Only active rows are read from collections that carry the POS
      // `isDeleted` flag. Hard-deleted collections (payments, due payments,
      // tax) do not have the field and are filtered client-side below.
      getDocs(query(collection(db, "products"), where("isDeleted", "==", false))),
      getDocs(query(collection(db, "orders"), where("isDeleted", "==", false))),
      getDocs(query(collection(db, "customers"), where("isDeleted", "==", false))),
      getDocs(query(collection(db, "suppliers"), where("isDeleted", "==", false))),
      getDocs(
        query(
          collection(db, "orderProductDetails"),
          where("isDeleted", "==", false),
        ),
      ),
      getDocs(collection(db, "orderPayments")),
      getDocs(collection(db, "duePayments")),
      getDocs(query(collection(db, "gifting"), where("isDeleted", "==", false))),
      getDocs(
        query(
          collection(db, "giftingProductDetails"),
          where("isDeleted", "==", false),
        ),
      ),
      getDocs(
        query(collection(db, "bankAccounts"), where("isDeleted", "==", false)),
      ),
      getDocs(collection(db, "tax")),
    ]);

    const activeId = activeMachineId([
      productsSnapshot,
      ordersSnapshot,
      customersSnapshot,
      suppliersSnapshot,
      orderDetailsSnapshot,
      orderPaymentsSnapshot,
      duePaymentsSnapshot,
      giftingSnapshot,
      giftingDetailsSnapshot,
      bankAccountsSnapshot,
      taxSnapshot,
    ]);

    const customerDocuments = selectActiveDocuments(customersSnapshot.docs, activeId);
    const supplierDocuments = selectActiveDocuments(suppliersSnapshot.docs, activeId);
    const productDocuments = selectActiveDocuments(productsSnapshot.docs, activeId);

    const customers: Customer[] = customerDocuments.map((item) => ({
      id: asString(item.data.id) || item.docId,
      docId: item.docId,
      machineId: asString(item.data.machineId),
      name: asString(item.data.name),
      phone: asString(item.data.contact ?? item.data.phone),
      dueAmount: asNumber(item.data.dueAmount ?? item.data.due_amount),
    }));

    const suppliers: Supplier[] = supplierDocuments.map((item) => ({
      id: asString(item.data.id) || item.docId,
      docId: item.docId,
      machineId: asString(item.data.machineId),
      name: asString(item.data.name),
      phone: asString(item.data.contact ?? item.data.phone),
      category: asString(item.data.category) || "Supplier",
    }));

    const customerIndex = indexById(
      customers,
      (item) => item.id,
      (item) => item.machineId,
    );
    const supplierIndex = indexById(
      suppliers,
      (item) => item.id,
      (item) => item.machineId,
    );

    const products: Product[] = productDocuments
      .map((item) => {
        const machineId = asString(item.data.machineId);
        const supplierId = asString(item.data.supplierId);
        const supplier = pick(supplierIndex, machineId, supplierId);
        const legacyPrice = asNumber(item.data.price);
        const legacyQty = asNumber(item.data.qty);
        const priceRows = parsePriceQty(
          item.data.priceQty ?? item.data.price_qty,
          legacyPrice,
          legacyQty,
        );
        const prices = toProductPrices(priceRows);

        return {
          id: asString(item.data.id) || item.docId,
          docId: item.docId,
          machineId,
          name: asString(item.data.name),
          sku:
            asString(item.data.itemcode ?? item.data.sku) ||
            asString(item.data.id) ||
            item.docId,
          stock: priceRows.reduce((total, row) => total + row.qty, 0),
          reorderLevel: asNumber(
            item.data.reorderLevel ?? item.data.reorder_level,
          ),
          price: priceRows[0]?.price ?? legacyPrice,
          prices,
          supplier: supplier?.name ?? asString(item.data.supplier),
          supplierId,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const productIndex = indexById(
      products,
      (item) => item.id,
      (item) => item.machineId,
    );

    const orderDetails = selectActiveDocuments(orderDetailsSnapshot.docs, activeId);
    const orderPayments = selectActiveDocuments(orderPaymentsSnapshot.docs, activeId);
    const detailsByOrder = groupByOrder(orderDetails);
    const paymentsByOrder = groupByOrder(orderPayments);

    const orders: Order[] = selectActiveDocuments(ordersSnapshot.docs, activeId)
      .map((item) => {
        const machineId = asString(item.data.machineId);
        const customerId = asString(item.data.customerId);
        const customer = pick(customerIndex, machineId, customerId);
        const orderId = asString(item.data.id) || item.docId;
        const discount = asNumber(item.data.discount);
        const tax = asNumber(item.data.tax);
        const taxRate = asNumber(item.data.taxRate);
        const amountPaid = asNumber(item.data.amountPaid);
        const balance = asNumber(item.data.balance);
        const paymentMethod = asString(item.data.paymentMethod);

        const detailRows = rowsForOrder(detailsByOrder, machineId, orderId);
        const embeddedItems = asArray(item.data.items);

        const items: OrderItem[] =
          detailRows.length > 0
            ? detailRows.map((detail) => {
                const productId = asString(detail.data.productId);
                const product = pick(productIndex, machineId, productId);

                return {
                  productId,
                  name:
                    product?.name ||
                    asString(detail.data.name) ||
                    (productId ? `Deleted product (${productId})` : "Product"),
                  qty: asNumber(detail.data.quantity ?? detail.data.qty),
                  price: asNumber(detail.data.unitPrice ?? detail.data.price),
                };
              })
            : embeddedItems.map((entry) => {
                const record = asRecord(entry);

                return {
                  productId: asString(record.productId),
                  name: asString(record.name) || "Product",
                  qty: asNumber(record.qty ?? record.quantity),
                  price: asNumber(record.price ?? record.unitPrice),
                };
              });

        const paymentRows = rowsForOrder(paymentsByOrder, machineId, orderId);
        const embeddedPayments = asArray(item.data.payments);

        const payments: Payment[] =
          paymentRows.length > 0
            ? paymentRows.map((payment) => ({
                method: asPaymentMethod(payment.data.method),
                amount: asNumber(payment.data.amount),
                bankName: asString(payment.data.bankName),
                checkNo: asString(payment.data.checkNo),
              }))
            : embeddedPayments.length > 0
              ? embeddedPayments.map((entry) => {
                  const record = asRecord(entry);

                  return {
                    method: asPaymentMethod(record.method),
                    amount: asNumber(record.amount),
                    bankName: asString(record.bankName),
                    checkNo: asString(record.checkNo),
                  };
                })
              : amountPaid > 0 || paymentMethod
                ? [
                    {
                      method: asPaymentMethod(paymentMethod),
                      amount: amountPaid,
                      bankName: "",
                      checkNo: "",
                    },
                  ]
                : [];

        const subtotal = items.reduce(
          (total, line) => total + line.qty * line.price,
          0,
        );
        const computedTotal = Math.max(
          0,
          subtotal - discount + (tax || (subtotal - discount) * (taxRate / 100)),
        );
        const storedTotal = amountPaid - balance;
        const total =
          Math.abs(amountPaid) > 0 || Math.abs(balance) > 0
            ? Math.max(0, storedTotal)
            : computedTotal;
        const due = Math.max(0, -balance);
        const paid = Math.max(0, total - due);

        return {
          id: orderId,
          docId: item.docId,
          machineId,
          customerId,
          customer:
            customer?.name ||
            asString(item.data.billCustomerName) ||
            "Walk-in customer",
          contact:
            asString(item.data.billContact) || customer?.phone || "",
          // Use the cloud/audited createdAt (date + time) for display; fall
          // back to the POS order date when createdAt is missing.
          date: asString(item.data.createdAt) || asString(item.data.date),
          discount,
          tax,
          taxRate,
          paymentMethod,
          items,
          payments,
          total,
          paid,
          amountPaid,
          balance,
        };
      })
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
      );

    const duePayments: DuePayment[] = selectActiveDocuments(
      duePaymentsSnapshot.docs,
      activeId,
    )
      .map((item) => {
        const machineId = asString(item.data.machineId);
        const customerId = asString(item.data.customerId);
        const customer = pick(customerIndex, machineId, customerId);
        const date = asString(item.data.date);

        return {
          id: asString(item.data.id) || item.docId,
          docId: item.docId,
          machineId,
          customerId,
          customer: customer?.name || "Walk-in customer",
          invoice: asString(item.data.orderId) || "Account",
          amount: asNumber(item.data.amount),
          method: asPaymentMethod(item.data.method),
          when: date,
          date,
          type: asString(item.data.type),
          note: asString(item.data.note),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const giftingDetails = selectActiveDocuments(
      giftingDetailsSnapshot.docs,
      activeId,
    );
    const giftDetailsByGift = groupByOrder(
      giftingDetails
        .map((item) => ({
          ...item,
          data: {
            ...item.data,
            orderId: item.data.giftingId,
          },
        }))
        .filter((item) => asString(item.data.orderId)),
    );

    const gifts: Gift[] = selectActiveDocuments(giftingSnapshot.docs, activeId)
      .map((item) => {
        const machineId = asString(item.data.machineId);
        const giftId = asString(item.data.id) || item.docId;
        const customerId = asString(item.data.customerId);
        const customer = pick(customerIndex, machineId, customerId);
        const date = asString(item.data.date);
        const detailRows = rowsForOrder(giftDetailsByGift, machineId, giftId);

        const items: GiftItem[] = detailRows.map((detail) => {
          const productId = asString(detail.data.productId);
          const product = pick(productIndex, machineId, productId);

          return {
            productId,
            name:
              product?.name ||
              asString(detail.data.name) ||
              (productId ? `Deleted product (${productId})` : "Product"),
            qty: asNumber(detail.data.quantity ?? detail.data.qty),
            price: asNumber(detail.data.unitPrice ?? detail.data.price),
          };
        });

        return {
          id: giftId,
          docId: item.docId,
          machineId,
          customerId,
          customer: customer?.name || "Walk-in customer",
          invoice: "",
          reason: asString(item.data.note) || "Gift",
          when: date,
          date,
          items,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    const orderDueByCustomer = new Map<string, number>();
    const orderDueByCustomerId = new Map<string, number>();
    for (const order of orders) {
      const due = Math.max(0, -order.balance);
      if (due <= 0) continue;

      const key = linkKey(order.machineId, order.customerId);
      orderDueByCustomer.set(key, (orderDueByCustomer.get(key) ?? 0) + due);
      orderDueByCustomerId.set(
        order.customerId,
        (orderDueByCustomerId.get(order.customerId) ?? 0) + due,
      );
    }

    const dues: Due[] = customers.flatMap((customer) => {
      const computedDue =
        orderDueByCustomer.get(linkKey(customer.machineId, customer.id)) ??
        orderDueByCustomerId.get(customer.id) ??
        0;
      const amount =
        customer.dueAmount > 0 ? customer.dueAmount : computedDue;

      if (amount <= 0) return [];

      return [
        {
          id: customer.id,
          docId: customer.docId,
          machineId: customer.machineId,
          customerId: customer.id,
          customer: customer.name,
          invoice: "Account",
          amount,
          paid: 0,
          balance: amount,
        },
      ];
    });

    const bankAccounts: BankAccount[] = selectActiveDocuments(
      bankAccountsSnapshot.docs,
      activeId,
    )
      .map((item) => ({
        id: asString(item.data.id) || item.docId,
        bankName: asString(item.data.bankName),
        accountNumber: asString(item.data.accountNumber),
        holderName: asString(item.data.holderName),
        branch: asString(item.data.branch),
      }));

    const taxRates: TaxRate[] = selectActiveDocuments(
      taxSnapshot.docs,
      activeId,
    ).map((item) => ({
      id: asString(item.data.id) || item.docId,
      rate: asNumber(item.data.tax ?? item.data.rate),
    }));

    const monday = weekStartKey();
    const todayKey = dateKey(new Date());
    const weekSales = orders
      .filter((order) => {
        const day = order.date.slice(0, 10);
        return day >= monday && day <= todayKey;
      })
      .reduce((total, order) => total + order.total, 0);

    return {
      data: {
        products,
        orders,
        customers: customers.sort((a, b) => a.name.localeCompare(b.name)),
        dues,
        duePayments,
        gifts,
        suppliers: suppliers.sort((a, b) => a.name.localeCompare(b.name)),
        bankAccounts,
        taxRates,
        weeklySales: buildWeeklySales(orders),
        monthlySales: buildMonthlySales(orders),
        weekSales,
      },
      source: "firestore",
      error: null,
    };
  } catch (error) {
    const reason = errorMessage(error);

    return {
      data: emptyData,
      source: "local",
      error: `Firestore could not be reached${reason ? ` (${reason})` : ""}. No data is shown until it is available.`,
    };
  }
}

async function loadAppData(): Promise<{
  data: AppData;
  source: DataSource;
  error: string | null;
}> {
  try {
    return await withTimeout(readFirestoreData());
  } catch {
    return {
      data: emptyData,
      source: "local",
      error:
        "Firestore is taking too long to respond. No data is shown until it is available.",
    };
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<AppData | null>(null);
  const [source, setSource] = useState<DataSource>("local");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) return;

    let active = true;

    loadAppData().then((result) => {
      if (!active) return;
      setData(result.data);
      setSource(result.source);
      setError(result.error);
      if (!result.error) setLastUpdated(new Date().toISOString());
    });

    return () => {
      active = false;
    };
  }, [user, version]);

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  const value = useMemo<DataContextValue | null>(() => {
    if (!data) return null;

    return {
      data,
      derived: createDerived(data),
      source,
      error,
      lastUpdated,
      refresh,
    };
  }, [data, source, error, lastUpdated, refresh]);

  if (!value) {
    return <LoadingScreen label="Loading your business data…" />;
  }

  return (
    <DataContext.Provider value={value}>{children}</DataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error("useAppData must be used inside DataProvider");
  }

  return context;
}
