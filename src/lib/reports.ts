import { prisma } from "@/lib/prisma";
import {
  getSalesSummary,
  getRevenueTrend,
  getOrderStatusBreakdown,
  getSalesByChannel,
  getSalesByPaymentMethod,
  getTopMenuItems,
  getCategoryPerformance,
  getHourlyDistribution,
  getInventorySummary,
  getCustomerTrends,
} from "@/lib/analytics";
import type { DateRangeKey } from "@/lib/date-range";
import { parseDateRange } from "@/lib/date-range";

const RESTAURANT_ID = "rest_olivera_demo";

export type ReportResult = {
  title: string;
  columns: string[];
  rows: (string | number)[][];
};

export async function getReport(
  name: string,
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
): Promise<ReportResult> {
  const { start, end } = parseDateRange(key, from, to, timeZone);

  switch (name) {
    case "sales-summary": {
      const s = await getSalesSummary(key, from, to, timeZone);
      return {
        title: "Sales Summary",
        columns: ["Metric", "Value"],
        rows: [
          ["Total orders", s.totalOrders],
          ["Completed orders", s.completedOrders],
          ["Cancelled orders", s.cancelledOrders],
          ["Pending orders", s.pendingOrders],
          ["Gross sales", s.grossSales],
          ["Net sales (completed)", s.netSales],
          ["Subtotal", s.subtotal],
          ["Tax", s.tax],
          ["Fees", s.fees],
          ["Cancelled value", s.cancelledValue],
          ["Refunds", s.refunds],
          ["Average order value", s.averageOrderValue],
        ],
      };
    }
    case "daily-sales": {
      const trend = await getRevenueTrend(key, from, to, timeZone);
      return {
        title: "Daily Sales",
        columns: ["Date", "Revenue", "Orders"],
        rows: trend.map((t) => [t.date, t.revenue, t.orders]),
      };
    }
    case "monthly-sales": {
      const trend = await getRevenueTrend(key, from, to, timeZone);
      const map = new Map<string, { revenue: number; orders: number }>();
      for (const t of trend) {
        const m = t.date.slice(0, 7);
        const cur = map.get(m) ?? { revenue: 0, orders: 0 };
        cur.revenue += t.revenue;
        cur.orders += t.orders;
        map.set(m, cur);
      }
      return {
        title: "Monthly Sales",
        columns: ["Month", "Revenue", "Orders"],
        rows: Array.from(map.entries()).map(([m, v]) => [
          m,
          Math.round(v.revenue * 100) / 100,
          v.orders,
        ]),
      };
    }
    case "order-status": {
      const b = await getOrderStatusBreakdown(key, from, to, timeZone);
      return {
        title: "Order Status",
        columns: ["Status", "Count", "Value"],
        rows: b.map((x) => [x.status, x.count, x.value]),
      };
    }
    case "menu-items": {
      const items = await getTopMenuItems(key, from, to, 50, timeZone);
      return {
        title: "Menu Item Performance",
        columns: ["Item", "Quantity", "Revenue"],
        rows: items.map((x) => [x.name, x.quantity, x.revenue]),
      };
    }
    case "categories": {
      const cats = await getCategoryPerformance(key, from, to, timeZone);
      return {
        title: "Category Performance",
        columns: ["Category", "Orders", "Quantity", "Revenue"],
        rows: cats.map((x) => [x.category, x.orders, x.quantity, x.revenue]),
      };
    }
    case "peak-hours": {
      const hours = await getHourlyDistribution(key, from, to, timeZone);
      return {
        title: "Peak Hours",
        columns: ["Hour (UTC)", "Orders", "Revenue"],
        rows: hours.map((h) => [h.hour, h.orders, h.revenue]),
      };
    }
    case "payments": {
      const pays = await getSalesByPaymentMethod(key, from, to, timeZone);
      return {
        title: "Payment Summary",
        columns: ["Method", "Count", "Amount"],
        rows: pays.map((p) => [p.method, p.count, p.amount]),
      };
    }
    case "channels": {
      const ch = await getSalesByChannel(key, from, to, timeZone);
      return {
        title: "Sales by Channel",
        columns: ["Channel", "Orders", "Revenue"],
        rows: ch.map((c) => [c.source, c.orders, c.revenue]),
      };
    }
    case "inventory": {
      const inv = await getInventorySummary(key, from, to, timeZone);
      return {
        title: "Inventory Summary",
        columns: ["Metric", "Value"],
        rows: [
          ["Total ingredients", inv.totalIngredients],
          ["Stock value", inv.stockValue],
          ["Low stock", inv.lowStock],
          ["Out of stock", inv.outOfStock],
          ["Consumption qty", inv.consumptionQty],
          ["Waste qty", inv.wasteQty],
          ["Damaged qty", inv.damagedQty],
          ["Adjustments", inv.adjustments],
        ],
      };
    }
    case "stock-movements": {
      const movements = await prisma.stockMovement.findMany({
        where: {
          restaurantId: RESTAURANT_ID,
          createdAt: { gte: start, lt: end },
        },
        include: { ingredient: true },
        orderBy: { createdAt: "desc" },
        take: 500,
      });
      return {
        title: "Stock Movements",
        columns: [
          "Time",
          "Ingredient",
          "Type",
          "Quantity",
          "Previous",
          "New",
          "Reason",
        ],
        rows: movements.map((m) => [
          m.createdAt.toISOString(),
          m.ingredient?.name ?? "",
          m.type,
          m.quantity,
          m.previousStock,
          m.newStock,
          m.reason ?? "",
        ]),
      };
    }
    case "waste": {
      const movements = await prisma.stockMovement.findMany({
        where: {
          restaurantId: RESTAURANT_ID,
          createdAt: { gte: start, lt: end },
          type: { in: ["WASTE", "DAMAGE"] },
        },
        include: { ingredient: true },
        orderBy: { createdAt: "desc" },
      });
      return {
        title: "Waste & Damaged Stock",
        columns: ["Time", "Ingredient", "Type", "Quantity", "Reason"],
        rows: movements.map((m) => [
          m.createdAt.toISOString(),
          m.ingredient?.name ?? "",
          m.type,
          Math.abs(m.quantity),
          m.reason ?? "",
        ]),
      };
    }
    case "low-stock": {
      const ingredients = await prisma.ingredient.findMany({
        where: { restaurantId: RESTAURANT_ID, isActive: true },
        orderBy: { quantityOnHand: "asc" },
      });
      const low = ingredients.filter((i) => i.quantityOnHand <= i.reorderLevel);
      return {
        title: "Low Stock Report",
        columns: ["Ingredient", "SKU", "On Hand", "Reorder Level", "Unit"],
        rows: low.map((i) => [
          i.name,
          i.sku,
          i.quantityOnHand,
          i.reorderLevel,
          i.unit,
        ]),
      };
    }
    case "purchase-orders": {
      const pos = await prisma.purchaseOrder.findMany({
        where: {
          restaurantId: RESTAURANT_ID,
          createdAt: { gte: start, lt: end },
        },
        include: { supplier: true, items: { include: { ingredient: true } } },
        orderBy: { createdAt: "desc" },
      });
      return {
        title: "Purchase Orders",
        columns: [
          "ID",
          "Supplier",
          "Status",
          "Items",
          "Total Value",
          "Created",
        ],
        rows: pos.map((po) => [
          po.id,
          po.supplier.name,
          po.status,
          po.items.length,
          Math.round(
            po.items.reduce((a, i) => a + i.quantity * i.unitCost, 0) * 100,
          ) / 100,
          po.createdAt.toISOString().slice(0, 10),
        ]),
      };
    }
    case "customers": {
      const c = await getCustomerTrends(key, from, to, 50, timeZone);
      return {
        title: "Customer Trends",
        columns: ["Customer", "Orders", "Revenue"],
        rows: c.map((x) => [x.name, x.orders, x.revenue]),
      };
    }
    default:
      return { title: "Unknown Report", columns: [], rows: [] };
  }
}

export const REPORT_NAMES = [
  "sales-summary",
  "daily-sales",
  "monthly-sales",
  "order-status",
  "menu-items",
  "categories",
  "peak-hours",
  "payments",
  "channels",
  "inventory",
  "stock-movements",
  "waste",
  "low-stock",
  "purchase-orders",
  "customers",
];
