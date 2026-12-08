import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/lib/order";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { consumeForOrder, restoreForOrder } from "@/lib/inventory";

const schema = z.object({
  status: z.enum([
    "CONFIRMED",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "COMPLETED",
    "CANCELLED",
  ]),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const auth = await requireApiRole(request, ["STAFF", "KITCHEN", "ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // kitchen role restrictions
  if (
    role === "KITCHEN" &&
    !["PREPARING", "READY", "COMPLETED"].includes(parsed.data.status)
  ) {
    return NextResponse.json(
      { error: "Forbidden transition for kitchen" },
      { status: 403 },
    );
  }

  if (!canTransition(order.status, parsed.data.status)) {
    return NextResponse.json({ error: "Invalid transition" }, { status: 409 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({ where: { id } });
      if (!current) throw new Error("Not found");
      if (current.status !== order.status)
        throw new Error("Invalid transition");
      await tx.order.update({
        where: { id },
        data: { status: parsed.data.status },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: parsed.data.status,
          reason: parsed.data.reason ?? `${role} update`,
        },
      });
      if (parsed.data.status === "PREPARING") {
        await consumeForOrder(id, role, tx);
      }
      if (parsed.data.status === "CANCELLED") {
        await restoreForOrder(id, role, tx);
      }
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
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inventory error" },
      { status: 409 },
    );
  }

  const updated = await prisma.order.findUnique({ where: { id } });
  return NextResponse.json({ order: updated });
}
