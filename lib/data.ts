export type ProductPrice = {
  label: string;
  amount: number;
  qty: number;
};

export type Product = {
  id: string;
  docId: string;
  machineId: string;
  name: string;
  sku: string;
  stock: number;
  reorderLevel: number;
  price: number;
  prices: ProductPrice[];
  supplier: string;
  supplierId: string;
};

export type PaymentMethod = "Cash" | "Card" | "Cheque";

export type Payment = {
  method: PaymentMethod;
  amount: number;
  bankName: string;
  checkNo: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  qty: number;
  price: number;
};

/**
 * Order view model built from the desktop POS Firestore mirror.
 *
 * The POS stores `balance = amountPaid - bill total`. A positive balance is
 * change handed back to the customer; a negative balance is money still owed.
 */
export type Order = {
  id: string;
  docId: string;
  machineId: string;
  customer: string;
  customerId: string;
  contact: string;
  date: string;
  discount: number;
  tax: number;
  taxRate: number;
  paymentMethod: string;
  items: OrderItem[];
  payments: Payment[];
  total: number;
  paid: number;
  amountPaid: number;
  balance: number;
};

export type Customer = {
  id: string;
  docId: string;
  machineId: string;
  name: string;
  phone: string;
  dueAmount: number;
};

/** A customer-level outstanding balance, as shown by POS Due Management. */
export type Due = {
  id: string;
  docId: string;
  machineId: string;
  customer: string;
  customerId: string;
  invoice: string;
  amount: number;
  paid: number;
  balance: number;
};

export type DuePayment = {
  id: string;
  docId: string;
  machineId: string;
  customer: string;
  customerId: string;
  invoice: string;
  amount: number;
  method: PaymentMethod;
  when: string;
  date: string;
  type: string;
  note: string;
};

export type GiftItem = {
  productId: string;
  name: string;
  qty: number;
  price: number;
};

export type Gift = {
  id: string;
  docId: string;
  machineId: string;
  customer: string;
  customerId: string;
  invoice: string;
  reason: string;
  when: string;
  date: string;
  items: GiftItem[];
};

export type Supplier = {
  id: string;
  docId: string;
  machineId: string;
  name: string;
  phone: string;
  category: string;
};

export type BankAccount = {
  id: string;
  bankName: string;
  accountNumber: string;
  holderName: string;
  branch: string;
};

export type TaxRate = {
  id: string;
  rate: number;
};

export type WeeklySale = {
  day: string;
  value: number;
};

export type MonthlySale = {
  month: string;
  value: number;
};

export type AppData = {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  dues: Due[];
  duePayments: DuePayment[];
  gifts: Gift[];
  suppliers: Supplier[];
  bankAccounts: BankAccount[];
  taxRates: TaxRate[];
  /** Rolling seven-day series used by the dashboard bar chart. */
  weeklySales: WeeklySale[];
  /** Six-month series used by the dashboard trend chart. */
  monthlySales: MonthlySale[];
  /** Money billed Monday through today, matching the POS dashboard. */
  weekSales: number;
};

export function formatCurrency(value: number) {
  const rounded = Math.round((value || 0) * 100) / 100;
  const fractionDigits = Number.isInteger(rounded) ? 0 : 2;

  return `Rs. ${rounded.toLocaleString("en-LK", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  })}`;
}

/** Quantities keep at most two decimals, avoiding floating-point tails. */
export function formatQuantity(value: number) {
  const rounded = Math.round((value || 0) * 100) / 100;

  return rounded.toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function sum<T>(
  items: T[] | null | undefined,
  pick: (item: T) => number,
) {
  return (items ?? []).reduce((total, item) => total + pick(item), 0);
}

export function roundMoney(value: number) {
  return Math.round((value || 0) * 100) / 100;
}

/** Local calendar date in the format used by the POS (`YYYY-MM-DD`). */
export function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isToday(value: string) {
  return asDateKey(value) === dateKey(new Date());
}

export function asDateKey(value: string) {
  return (value || "").trim().slice(0, 10);
}

/** Monday of the current week, the start date the POS dashboard uses. */
export function weekStartKey(reference = new Date()) {
  const day = reference.getDay();
  const offset = day === 0 ? 6 : day - 1;
  const monday = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate() - offset,
  );

  return dateKey(monday);
}

/** POS due-payment rows are a ledger: DUE_ADDED increases the balance. */
export function isDuePaid(payment: DuePayment) {
  return payment.type.toUpperCase() === "DUE_PAID";
}

export function formatDate(value: string) {
  const key = asDateKey(value);

  if (!key) return "Date not recorded";

  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Order placed: both date and time, e.g. `03 Dec 2026, 14:05`. */
export function formatDateTime(value: string) {
  const key = asDateKey(value);

  if (!key) return "Date not recorded";

  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  const formatted = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const time = (value || "").split("T")[1];
  if (!time) return formatted;

  const [hourText, minuteText = "0"] = time.split(":");
  const hour = Number(hourText);
  const minute = minuteText.slice(0, 2);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${formatted}, ${hour12}:${minute} ${suffix}`;
}

export function orderSubtotal(order: Order) {
  return sum(order.items, (item) => item.qty * item.price);
}

/** Bill total taken from the POS `amountPaid - balance` when available. */
export function orderTotal(order: Order) {
  return order.total;
}

export function orderPaid(order: Order) {
  return order.paid;
}

/** Outstanding money. In the POS, a negative balance means the customer owes. */
export function orderDue(order: Order) {
  return Math.max(0, -order.balance);
}

/** Change returned to the customer. */
export function orderChange(order: Order) {
  return Math.max(0, order.balance);
}

export type OrderStatus = "Paid" | "Partial" | "Due";

export function orderStatus(order: Order): OrderStatus {
  if (orderDue(order) <= 0) return "Paid";
  return orderPaid(order) > 0 ? "Partial" : "Due";
}

/** Products below this many units are shown as low stock. */
export const LOW_STOCK_THRESHOLD = 10;

export type StockStatus = "In stock" | "Low" | "Out of stock";

export function stockStatus(product: Product): StockStatus {
  if (product.stock <= 0) return "Out of stock";
  if (product.stock < LOW_STOCK_THRESHOLD) return "Low";
  return "In stock";
}

/** Value each price tier at its own price, matching the POS `priceQty` rows. */
export function productStockValue(product: Product) {
  const tierValue = product.prices.reduce(
    (total, price) => total + price.qty * price.amount,
    0,
  );

  return tierValue > 0 ? tierValue : product.stock * product.price;
}

export function sameCustomer(order: Order, customer: Customer) {
  return matchesCustomer(order, customer);
}

/** Joins any POS child row (order, due payment, gift) back to a customer. */
export function matchesCustomer(
  record: {
    machineId: string;
    customerId: string;
    customer: string;
  },
  customer: Customer,
) {
  if (customer.id && record.customerId === customer.id) {
    if (!customer.machineId || !record.machineId) return true;
    return customer.machineId === record.machineId;
  }

  return !record.customerId && record.customer === customer.name;
}

export function customerOrders(orders: Order[], customer: Customer) {
  return orders.filter((order) => sameCustomer(order, customer));
}

export function customerDuePayments(payments: DuePayment[], customer: Customer) {
  return payments.filter((payment) => matchesCustomer(payment, customer));
}

/** Cash / card / cheque split for one order, matching the POS invoice table. */
export function paymentSplit(payments: Payment[]) {
  const split = {
    Cash: 0,
    Card: 0,
    Cheque: 0,
  } satisfies Record<PaymentMethod, number>;

  for (const payment of payments) {
    split[payment.method] += payment.amount;
  }

  return split;
}

/**
 * POS Due Management reads `customer.dueAmount`. Older mirrors may leave that
 * field at zero, so fall back to the sum of the customer's open order balances.
 */
export function customerOutstanding(customer: Customer, orders: Order[]) {
  if (customer.dueAmount > 0) return customer.dueAmount;

  return sum(customerOrders(orders, customer), orderDue);
}
