import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/lib/order";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { consumeForOrder, restoreForOrder } from "@/lib/inventory";
import { logAudit } from "@/lib/audit";

const patchSchema = z.object({
  status: z
    .enum([
      "CONFIRMED",
      "ACCEPTED",
      "PREPARING",
      "READY",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
  reason: z.string().optional(),
  cancelledReason: z.string().optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { modifiers: true } },
      table: true,
      payments: true,
      statusHistory: true,
      customer: true,
    },
  });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.status) {
    if (!canTransition(order.status, parsed.data.status)) {
      return NextResponse.json(
        { error: "Invalid transition" },
        { status: 409 },
      );
    }
    try {
      await prisma.$transaction(async (tx) => {
        const current = await tx.order.findUnique({ where: { id } });
        if (!current || current.status !== order.status)
          throw new Error("Invalid transition");
        await tx.order.update({
          where: { id },
          data: {
            status: parsed.data.status!,
            cancelledReason:
              parsed.data.cancelledReason ?? order.cancelledReason,
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            status: parsed.data.status!,
            reason: parsed.data.reason ?? "Admin update",
            actorRole: role,
          },
        });
        if (
          (parsed.data.status === "COMPLETED" ||
            parsed.data.status === "CANCELLED") &&
          current.tableId
        ) {
          await tx.table.update({
            where: { id: current.tableId },
            data: { status: "AVAILABLE" },
          });
        }
        if (parsed.data.status === "PREPARING")
          await consumeForOrder(id, role, tx);
        if (parsed.data.status === "CANCELLED")
          await restoreForOrder(id, role, tx);
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Inventory error" },
        { status: 409 },
      );
    }
    await logAudit({
      actorRole: role,
      action: "ORDER_STATUS_CHANGE",
      entityType: "Order",
      entityId: id,
      metadata: { from: order.status, to: parsed.data.status },
    });
  }

  const updated = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { modifiers: true } },
      table: true,
      payments: true,
      statusHistory: true,
      customer: true,
    },
  });
  return NextResponse.json({ order: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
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
        data: { status: "CANCELLED", cancelledReason: "Admin cancelled" },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: "CANCELLED",
          reason: "Admin cancelled",
          actorRole: role,
        },
      });
      await restoreForOrder(id, role, tx);
      if (order.tableId) {
        await tx.table.update({
          where: { id: order.tableId },
          data: { status: "AVAILABLE" },
        });
      }
    });
  } catch {
    // ignore
  }
  await logAudit({
    actorRole: role,
    action: "ORDER_CANCEL",
    entityType: "Order",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
