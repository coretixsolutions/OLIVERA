import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/lib/order";
import { requireCsrf } from "@/lib/auth";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { modifiers: true } },
      statusHistory: true,
      payments: true,
    },
  });
  if (!order || order.accessToken !== token) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;
  const { id } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token)
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.accessToken !== token) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!canTransition(order.status, "CANCELLED")) {
    return NextResponse.json(
      { error: "Cannot cancel at this stage" },
      { status: 400 },
    );
  }
  try {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: {
          status: "CANCELLED",
          cancelledReason: "Customer cancelled (demo)",
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: "CANCELLED",
          reason: "Customer cancelled (demo)",
        },
      });
      const { restoreForOrder } = await import("@/lib/inventory");
      await restoreForOrder(id, undefined, tx);
      if (order.tableId) {
        await tx.table.update({
          where: { id: order.tableId },
          data: { status: "AVAILABLE" },
        });
      }
    });
  } catch {
    // best-effort; already updated? transaction rolled back on failure
  }
  return NextResponse.json({ ok: true });
}
