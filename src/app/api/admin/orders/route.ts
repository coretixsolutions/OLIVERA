import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const source = url.searchParams.get("source");
  const type = url.searchParams.get("type");
  const q = url.searchParams.get("q");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1"));
  const limit = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get("limit") ?? "25")),
  );

  const where: Prisma.OrderWhereInput = {};
  if (status && status !== "ALL")
    where.status = status as unknown as Prisma.OrderWhereInput["status"];
  if (source && source !== "ALL")
    where.source = source as unknown as Prisma.OrderWhereInput["source"];
  if (type && type !== "ALL")
    where.fulfillmentMethod =
      type as unknown as Prisma.OrderWhereInput["fulfillmentMethod"];
  if (q) where.id = { contains: q };
  if (from || to) {
    where.placedAt = {};
    if (from) where.placedAt.gte = new Date(from);
    if (to) where.placedAt.lte = new Date(to);
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: {
        items: { include: { modifiers: true } },
        table: true,
        payments: true,
        statusHistory: true,
        customer: true,
      },
      orderBy: { placedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({ orders, total, page, limit });
}
