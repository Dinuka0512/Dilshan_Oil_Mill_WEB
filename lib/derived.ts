import {
  asDateKey,
  customerOutstanding as outstandingForCustomer,
  isDuePaid,
  isToday,
  matchesCustomer,
  orderDue,
  sum,
  type AppData,
  type Customer,
  type Due,
  type DuePayment,
  type Gift,
  type Order,
  type PaymentMethod,
  type Product,
} from "@/lib/data";

export function createDerived(data: AppData) {
  const { products, orders, dues, duePayments } = data;

  const paymentTotals = (day?: string) => {
    const matchesDay = (value: string) =>
      day ? asDateKey(value) === day : isToday(value);

    const totals = {
      cash: 0,
      card: 0,
      cheque: 0,
      change: 0,
      due: 0,
      duePaymentsReceived: 0,
    };

    orders
      .filter((order: Order) => matchesDay(order.date))
      .forEach((order) => {
        order.payments.forEach((payment) => {
          if (payment.method === "Card") totals.card += payment.amount;
          else if (payment.method === "Cheque") totals.cheque += payment.amount;
          else totals.cash += payment.amount;
        });

        totals.change += Math.max(0, order.balance);
        totals.due += Math.max(0, -order.balance);
      });

    duePayments
      .filter(
        (payment: DuePayment) => isDuePaid(payment) && matchesDay(payment.date),
      )
      .forEach((payment) => {
        totals.duePaymentsReceived += payment.amount;
      });

    return totals;
  };

  const netCash = (totals: ReturnType<typeof paymentTotals>) =>
    totals.cash - totals.change + totals.duePaymentsReceived;

  return {
    outstandingTotal() {
      return sum(dues, (due: Due) => due.amount - due.paid);
    },
    todaysOrders() {
      return orders.filter((order: Order) => isToday(order.date));
    },
    /** Orders placed on a `YYYY-MM-DD` calendar day. */
    ordersFor(day: string) {
      return orders.filter((order: Order) => asDateKey(order.date) === day);
    },
    paymentTotals,
    /**
     * Net money received: cash tendered minus change, plus dues collected.
     * POS due payments carry no method, so they are counted as cash.
     */
    paymentBreakdown() {
      const totals = paymentTotals();

      return {
        Cash: totals.cash - totals.change + totals.duePaymentsReceived,
        Card: totals.card,
        Cheque: totals.cheque,
      } satisfies Record<PaymentMethod, number>;
    },
    duePaymentsReceivedToday() {
      return sum(
        duePayments.filter(
          (payment: DuePayment) => isDuePaid(payment) && isToday(payment.date),
        ),
        (payment: DuePayment) => payment.amount,
      );
    },
    duePaymentsReceivedTotal() {
      return sum(
        duePayments.filter(isDuePaid),
        (payment: DuePayment) => payment.amount,
      );
    },
    /** Net cash in the drawer today: cash minus change, plus dues collected. */
    netCashToday() {
      return netCash(paymentTotals());
    },
    /** Net cash taken on a specific `YYYY-MM-DD` day. */
    netCashFor(day: string) {
      return netCash(paymentTotals(day));
    },
    totalReceivedToday() {
      const totals = paymentTotals();

      return (
        totals.cash +
        totals.card +
        totals.cheque -
        totals.change +
        totals.duePaymentsReceived
      );
    },
    recentOrders(limit = 5) {
      return orders.slice(0, limit);
    },
    totalSales() {
      return sum(orders, (order: Order) => order.total);
    },
    monthlySalesTotal() {
      return sum(data.monthlySales, (entry) => entry.value);
    },
    /** Products sold today, matching the POS "Today's Product Sales" table. */
    todaysProductSales() {
      const byProduct = new Map<string, { name: string; qty: number; amount: number }>();

      orders
        .filter((order: Order) => isToday(order.date))
        .forEach((order) =>
          order.items.forEach((item) => {
            const current = byProduct.get(item.name) ?? {
              name: item.name,
              qty: 0,
              amount: 0,
            };

            current.qty += item.qty;
            current.amount += item.qty * item.price;
            byProduct.set(item.name, current);
          }),
        );

      return [...byProduct.values()].sort((a, b) => b.qty - a.qty);
    },
    /** DUE_ADDED / DUE_PAID history for one customer, oldest first. */
    dueLedgerFor(customer: Customer) {
      return duePayments
        .filter((payment: DuePayment) => matchesCustomer(payment, customer))
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) || a.docId.localeCompare(b.docId),
        );
    },
    dueAddedTotal() {
      return sum(
        duePayments.filter((payment: DuePayment) => !isDuePaid(payment)),
        (payment: DuePayment) => payment.amount,
      );
    },
    topProducts() {
      const quantities = new Map<string, number>();

      orders.forEach((order) =>
        order.items.forEach((item) => {
          quantities.set(item.name, (quantities.get(item.name) ?? 0) + item.qty);
        }),
      );

      return [...quantities.entries()]
        .map(([name, qty]) => ({ name, qty }))
        .sort((a, b) => b.qty - a.qty);
    },
    supplierProducts(supplierId: string) {
      return products.filter(
        (product: Product) => product.supplierId === supplierId,
      );
    },
    giftValue(gift: Gift) {
      return sum(gift.items, (item) => {
        const price =
          item.price > 0
            ? item.price
            : (products.find((product) => product.name === item.name)?.price ??
              0);

        return item.qty * price;
      });
    },
    productPrice(name: string) {
      return products.find((product) => product.name === name)?.price ?? 0;
    },
    ordersDueTotal() {
      return sum(orders, orderDue);
    },
    customerOutstanding(customer: Customer) {
      return outstandingForCustomer(customer, orders);
    },
    weeklySalesTotal() {
      return sum(data.weeklySales, (entry) => entry.value);
    },
  };
}
