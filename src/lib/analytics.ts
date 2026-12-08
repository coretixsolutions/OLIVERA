import { prisma } from "@/lib/prisma";
import {
  parseDateRange,
  formatDateInTimeZone,
  type DateRangeKey,
} from "@/lib/date-range";

const RESTAURANT_ID = "rest_olivera_demo";

function rangeBounds(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
) {
  return parseDateRange(key, from, to, timeZone);
}

export type Summary = {
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  grossSales: number;
  netSales: number;
  tax: number;
  fees: number;
  subtotal: number;
  cancelledValue: number;
  averageOrderValue: number;
  refunds: number;
};

export async function getSalesSummary(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<Summary> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: { restaurantId: RESTAURANT_ID, placedAt: { gte: start, lt: end } },
    include: { payments: true },
  });

  let grossSales = 0;
  let netSales = 0;
  let tax = 0;
  let fees = 0;
  let subtotal = 0;
  let cancelledValue = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let pendingOrders = 0;
  let refunds = 0;

  for (const o of orders) {
    if (o.status === "CANCELLED") {
      cancelledOrders += 1;
      cancelledValue += o.total;
      continue;
    }
    grossSales += o.total;
    subtotal += o.subtotal;
    tax += o.tax;
    fees += o.fees;
    if (o.status === "COMPLETED") {
      completedOrders += 1;
      netSales += o.total;
    } else {
      pendingOrders += 1;
    }
    for (const p of o.payments) {
      if (p.status === "REFUNDED_DEMO") refunds += p.amount;
    }
  }

  const totalOrders = orders.length;
  const averageOrderValue =
    completedOrders > 0 ? netSales / completedOrders : 0;

  return {
    totalOrders,
    completedOrders,
    cancelledOrders,
    pendingOrders,
    grossSales: round2(grossSales),
    netSales: round2(netSales),
    tax: round2(tax),
    fees: round2(fees),
    subtotal: round2(subtotal),
    cancelledValue: round2(cancelledValue),
    averageOrderValue: round2(averageOrderValue),
    refunds: round2(refunds),
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export type TrendPoint = { date: string; revenue: number; orders: number };

export async function getRevenueTrend(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<TrendPoint[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      placedAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: { placedAt: true, total: true },
  });
  const map = new Map<string, { revenue: number; orders: number }>();
  for (const o of orders) {
    const d = formatDateInTimeZone(o.placedAt, timeZone);
    const cur = map.get(d) ?? { revenue: 0, orders: 0 };
    cur.revenue += o.total;
    cur.orders += 1;
    map.set(d, cur);
  }
  const result: TrendPoint[] = [];
  for (let t = start.getTime(); t < end.getTime(); t += 86400000) {
    const d = formatDateInTimeZone(new Date(t), timeZone);
    const cur = map.get(d) ?? { revenue: 0, orders: 0 };
    result.push({ date: d, revenue: round2(cur.revenue), orders: cur.orders });
  }
  return result;
}

export type StatusBreakdown = { status: string; count: number; value: number };

export async function getOrderStatusBreakdown(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<StatusBreakdown[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: { restaurantId: RESTAURANT_ID, placedAt: { gte: start, lt: end } },
    select: { status: true, total: true },
  });
  const map = new Map<string, { count: number; value: number }>();
  for (const o of orders) {
    const cur = map.get(o.status) ?? { count: 0, value: 0 };
    cur.count += 1;
    cur.value += o.total;
    map.set(o.status, cur);
  }
  return Array.from(map.entries()).map(([status, v]) => ({
    status,
    count: v.count,
    value: round2(v.value),
  }));
}

export type ChannelBreakdown = {
  source: string;
  orders: number;
  revenue: number;
};

export async function getSalesByChannel(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<ChannelBreakdown[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      placedAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: { source: true, total: true },
  });
  const map = new Map<string, { orders: number; revenue: number }>();
  for (const o of orders) {
    const cur = map.get(o.source) ?? { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total;
    map.set(o.source, cur);
  }
  return Array.from(map.entries()).map(([source, v]) => ({
    source,
    orders: v.orders,
    revenue: round2(v.revenue),
  }));
}

export type PaymentBreakdown = {
  method: string;
  count: number;
  amount: number;
};

export async function getSalesByPaymentMethod(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<PaymentBreakdown[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const payments = await prisma.payment.findMany({
    where: {
      order: { restaurantId: RESTAURANT_ID, placedAt: { gte: start, lt: end } },
    },
    select: { method: true, amount: true, status: true },
  });
  const map = new Map<string, { count: number; amount: number }>();
  for (const p of payments) {
    const cur = map.get(p.method) ?? { count: 0, amount: 0 };
    cur.count += 1;
    cur.amount += p.amount;
    map.set(p.method, cur);
  }
  return Array.from(map.entries()).map(([method, v]) => ({
    method,
    count: v.count,
    amount: round2(v.amount),
  }));
}

export type TopItem = { name: string; quantity: number; revenue: number };

export async function getTopMenuItems(
  key: DateRangeKey,
  from?: string,
  to?: string,
  limit = 10,
  timeZone = "UTC",
): Promise<TopItem[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const items = await prisma.orderItem.findMany({
    where: {
      order: {
        restaurantId: RESTAURANT_ID,
        placedAt: { gte: start, lt: end },
        status: { not: "CANCELLED" },
      },
    },
    select: { itemNameSnapshot: true, quantity: true, unitPrice: true },
  });
  const map = new Map<string, { quantity: number; revenue: number }>();
  for (const it of items) {
    const cur = map.get(it.itemNameSnapshot) ?? { quantity: 0, revenue: 0 };
    cur.quantity += it.quantity;
    cur.revenue += it.unitPrice * it.quantity;
    map.set(it.itemNameSnapshot, cur);
  }
  return Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      quantity: v.quantity,
      revenue: round2(v.revenue),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export type CategoryPerf = {
  category: string;
  orders: number;
  revenue: number;
  quantity: number;
};

export async function getCategoryPerformance(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<CategoryPerf[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const items = await prisma.orderItem.findMany({
    where: {
      order: {
        restaurantId: RESTAURANT_ID,
        placedAt: { gte: start, lt: end },
        status: { not: "CANCELLED" },
      },
    },
    include: { dish: { include: { category: true } } },
  });
  const map = new Map<
    string,
    { orders: Set<string>; revenue: number; quantity: number }
  >();
  for (const it of items) {
    const cat = it.dish?.category?.name ?? "Uncategorized";
    const cur = map.get(cat) ?? { orders: new Set(), revenue: 0, quantity: 0 };
    cur.orders.add(it.orderId);
    cur.revenue += it.unitPrice * it.quantity;
    cur.quantity += it.quantity;
    map.set(cat, cur);
  }
  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      orders: v.orders.size,
      revenue: round2(v.revenue),
      quantity: v.quantity,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export type HourPoint = { hour: number; orders: number; revenue: number };

export async function getHourlyDistribution(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<HourPoint[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      placedAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: { placedAt: true, total: true },
  });
  const arr = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    orders: 0,
    revenue: 0,
  }));
  for (const o of orders) {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hour12: false,
    }).format(o.placedAt);
    const h = Number(hourStr === "24" ? "0" : hourStr);
    if (h >= 0 && h < 24) {
      arr[h].orders += 1;
      arr[h].revenue += o.total;
    }
  }
  return arr.map((a) => ({
    hour: a.hour,
    orders: a.orders,
    revenue: round2(a.revenue),
  }));
}

export type DayPoint = { day: string; orders: number; revenue: number };

export async function getDayOfWeekDistribution(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<DayPoint[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      placedAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: { placedAt: true, total: true },
  });
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const arr = days.map((d) => ({ day: d, orders: 0, revenue: 0 }));
  for (const o of orders) {
    const weekday = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
    }).format(o.placedAt);
    const idx = days.indexOf(weekday);
    if (idx >= 0) {
      arr[idx].orders += 1;
      arr[idx].revenue += o.total;
    }
  }
  return arr.map((a) => ({
    day: a.day,
    orders: a.orders,
    revenue: round2(a.revenue),
  }));
}

export type InventorySummary = {
  totalIngredients: number;
  stockValue: number;
  lowStock: number;
  outOfStock: number;
  consumptionQty: number;
  wasteQty: number;
  damagedQty: number;
  adjustments: number;
};

export async function getInventorySummary(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<InventorySummary> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const ingredients = await prisma.ingredient.findMany({
    where: { restaurantId: RESTAURANT_ID, isActive: true },
  });
  const movements = await prisma.stockMovement.findMany({
    where: { restaurantId: RESTAURANT_ID, createdAt: { gte: start, lt: end } },
  });
  let consumptionQty = 0;
  let wasteQty = 0;
  let damagedQty = 0;
  let adjustments = 0;
  for (const m of movements) {
    if (m.type === "CONSUMPTION") consumptionQty += Math.abs(m.quantity);
    else if (m.type === "WASTE") wasteQty += Math.abs(m.quantity);
    else if (m.type === "DAMAGE") damagedQty += Math.abs(m.quantity);
    else if (m.type === "ADJUSTMENT" || m.type === "CORRECTION")
      adjustments += 1;
  }
  const stockValue = ingredients.reduce(
    (s, i) => s + i.quantityOnHand * i.costPerUnit,
    0,
  );
  return {
    totalIngredients: ingredients.length,
    stockValue: round2(stockValue),
    lowStock: ingredients.filter(
      (i) => i.quantityOnHand > 0 && i.quantityOnHand <= i.reorderLevel,
    ).length,
    outOfStock: ingredients.filter((i) => i.quantityOnHand <= 0).length,
    consumptionQty: round2(consumptionQty),
    wasteQty: round2(wasteQty),
    damagedQty: round2(damagedQty),
    adjustments,
  };
}

export type PurchaseOrderSummary = {
  total: number;
  draft: number;
  submitted: number;
  partial: number;
  received: number;
  cancelled: number;
  totalValue: number;
};

export async function getPurchaseOrderSummary(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<PurchaseOrderSummary> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const pos = await prisma.purchaseOrder.findMany({
    where: { restaurantId: RESTAURANT_ID, createdAt: { gte: start, lt: end } },
    include: { items: true },
  });
  const summary: PurchaseOrderSummary = {
    total: pos.length,
    draft: 0,
    submitted: 0,
    partial: 0,
    received: 0,
    cancelled: 0,
    totalValue: 0,
  };
  for (const po of pos) {
    const s = po.status.toLowerCase();
    if (s === "draft") summary.draft += 1;
    else if (s === "submitted") summary.submitted += 1;
    else if (s === "partial") summary.partial += 1;
    else if (s === "received") summary.received += 1;
    else if (s === "cancelled") summary.cancelled += 1;
    summary.totalValue += po.items.reduce(
      (a, i) => a + i.quantity * i.unitCost,
      0,
    );
  }
  summary.totalValue = round2(summary.totalValue);
  return summary;
}

export type CustomerTrend = { name: string; orders: number; revenue: number };

export async function getCustomerTrends(
  key: DateRangeKey,
  from?: string,
  to?: string,
  limit = 10,
  timeZone = "UTC",
): Promise<CustomerTrend[]> {
  const { start, end } = rangeBounds(key, from, to, timeZone);
  const orders = await prisma.order.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      placedAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    select: { contactName: true, contactEmail: true, total: true },
  });
  const map = new Map<string, { orders: number; revenue: number }>();
  for (const o of orders) {
    const keyName = o.contactEmail || o.contactName;
    const cur = map.get(keyName) ?? { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total;
    map.set(keyName, cur);
  }
  return Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      orders: v.orders,
      revenue: round2(v.revenue),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export async function getDashboardAnalytics(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
) {
  const [
    summary,
    trend,
    statusBreakdown,
    channels,
    payments,
    topItems,
    categories,
    hourly,
    days,
    inventory,
    pos,
    customers,
  ] = await Promise.all([
    getSalesSummary(key, from, to, timeZone),
    getRevenueTrend(key, from, to, timeZone),
    getOrderStatusBreakdown(key, from, to, timeZone),
    getSalesByChannel(key, from, to, timeZone),
    getSalesByPaymentMethod(key, from, to, timeZone),
    getTopMenuItems(key, from, to, 8, timeZone),
    getCategoryPerformance(key, from, to, timeZone),
    getHourlyDistribution(key, from, to, timeZone),
    getDayOfWeekDistribution(key, from, to, timeZone),
    getInventorySummary(key, from, to, timeZone),
    getPurchaseOrderSummary(key, from, to, timeZone),
    getCustomerTrends(key, from, to, 8, timeZone),
  ]);
  return {
    summary,
    trend,
    statusBreakdown,
    channels,
    payments,
    topItems,
    categories,
    hourly,
    days,
    inventory,
    pos,
    customers,
  };
}
