import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["STAFF", "KITCHEN", "ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const orders = await prisma.order.findMany({
    where: {
      status: {
        in: ["PENDING", "CONFIRMED", "ACCEPTED", "PREPARING", "READY"],
      },
    },
    include: { items: { include: { modifiers: true } }, table: true },
    orderBy: { placedAt: "asc" },
  });
  return NextResponse.json({ orders });
}
