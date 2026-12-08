import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [
    totalOrders,
    todayOrders,
    completedOrders,
    activeOrders,
    paidPayments,
    recentOrders,
    popular,
    typeBreakdown,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { placedAt: { gte: startOfDay } } }),
    prisma.order.count({ where: { status: "COMPLETED" } }),
    prisma.order.count({
      where: {
        status: {
          in: ["PENDING", "CONFIRMED", "ACCEPTED", "PREPARING", "READY"],
        },
      },
    }),
    prisma.payment.aggregate({ _sum: { amount: true } }),
    prisma.order.findMany({
      orderBy: { placedAt: "desc" },
      take: 8,
      include: { items: true, table: true },
    }),
    prisma.orderItem.groupBy({
      by: ["itemNameSnapshot"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.order.groupBy({
      by: ["fulfillmentMethod"],
      _count: { _all: true },
    }),
  ]);

  const revenue = paidPayments._sum.amount ?? 0;
  const avgOrderValue =
    totalOrders > 0 ? revenue / Math.max(1, totalOrders) : 0;

  // recent operational activity from audit log
  const activity = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json({
    metrics: {
      totalOrders,
      todayOrders,
      completedOrders,
      activeOrders,
      revenue: Math.round(revenue * 100) / 100,
      avgOrderValue: Math.round(avgOrderValue * 100) / 100,
    },
    popularItems: popular.map((p) => ({
      name: p.itemNameSnapshot,
      quantity: p._sum.quantity ?? 0,
    })),
    recentOrders,
    typeBreakdown: typeBreakdown.map((t) => ({
      type: t.fulfillmentMethod,
      count: t._count._all,
    })),
    activity,
  });
}
