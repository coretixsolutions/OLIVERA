import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  action: z.enum(["APPROVE", "DISPATCH", "RECEIVE", "CANCEL"]),
  receivedQuantities: z
    .array(z.object({ itemId: z.string(), quantity: z.number().min(0) }))
    .optional(),
  notes: z.string().optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const transfer = await prisma.stockTransfer.findUnique({
    where: { id },
    include: { items: { include: { ingredient: true } } },
  });
  if (!transfer)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ transfer });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const { id } = await context.params;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const transfer = await prisma.stockTransfer.findUnique({
    where: { id },
    include: { items: { include: { ingredient: true } } },
  });
  if (!transfer)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.stockTransfer.findUnique({
        where: { id },
        include: { items: { include: { ingredient: true } } },
      });
      if (!current) throw new Error("Not found");
      const t = current;
      if (parsed.data.action === "APPROVE") {
        if (t.status !== "PENDING")
          throw new Error("Only pending transfers can be approved");
        await tx.stockTransfer.update({
          where: { id },
          data: { status: "APPROVED", approvedBy: role },
        });
      } else if (parsed.data.action === "DISPATCH") {
        if (!["APPROVED", "PENDING"].includes(t.status))
          throw new Error("Transfer must be approved/pending to dispatch");
        if (t.status === "DISPATCHED")
          throw new Error("Transfer already dispatched");
        // deduct stock at source
        for (const it of t.items) {
          const ing = await tx.ingredient.findUnique({
            where: { id: it.ingredientId },
          });
          if (!ing) throw new Error("Ingredient not found");
          const needed = it.quantity;
          if (ing.quantityOnHand < needed)
            throw new Error(`Insufficient stock for ${ing.name}`);
          await tx.ingredient.update({
            where: { id: it.ingredientId },
            data: { quantityOnHand: ing.quantityOnHand - needed },
          });
          await tx.stockMovement.create({
            data: {
              restaurantId: t.restaurantId ?? "rest_olivera_demo",
              ingredientId: it.ingredientId,
              type: "TRANSFER_OUT",
              quantity: -needed,
              previousStock: ing.quantityOnHand,
              newStock: ing.quantityOnHand - needed,
              reason: `Transfer ${id} dispatch`,
              actorRole: role,
            },
          });
        }
        await tx.stockTransfer.update({
          where: { id },
          data: { status: "DISPATCHED" },
        });
      } else if (parsed.data.action === "RECEIVE") {
        if (t.status !== "DISPATCHED")
          throw new Error("Only dispatched transfers can be received");
        for (const it of t.items) {
          const rq = parsed.data.receivedQuantities?.find(
            (q) => q.itemId === it.id,
          );
          const qty = rq ? rq.quantity : it.quantity;
          if (qty < 0 || qty > it.quantity + 1e-9)
            throw new Error("Invalid received quantity");
          const ing = await tx.ingredient.findUnique({
            where: { id: it.ingredientId },
          });
          if (!ing) throw new Error("Ingredient not found");
          await tx.ingredient.update({
            where: { id: it.ingredientId },
            data: { quantityOnHand: ing.quantityOnHand + qty },
          });
          await tx.stockMovement.create({
            data: {
              restaurantId: t.restaurantId ?? "rest_olivera_demo",
              ingredientId: it.ingredientId,
              type: "TRANSFER_IN",
              quantity: qty,
              previousStock: ing.quantityOnHand,
              newStock: ing.quantityOnHand + qty,
              reason: `Transfer ${id} receive`,
              actorRole: role,
            },
          });
        }
        await tx.stockTransfer.update({
          where: { id },
          data: { status: "RECEIVED" },
        });
      } else if (parsed.data.action === "CANCEL") {
        if (t.status === "RECEIVED")
          throw new Error("Cannot cancel received transfer");
        if (t.status === "CANCELLED")
          throw new Error("Transfer already cancelled");
        if (t.status === "DISPATCHED") {
          // restore stock
          for (const it of t.items) {
            const ing = await tx.ingredient.findUnique({
              where: { id: it.ingredientId },
            });
            if (!ing) continue;
            await tx.ingredient.update({
              where: { id: it.ingredientId },
              data: { quantityOnHand: ing.quantityOnHand + it.quantity },
            });
            await tx.stockMovement.create({
              data: {
                restaurantId: t.restaurantId ?? "rest_olivera_demo",
                ingredientId: it.ingredientId,
                type: "TRANSFER_CANCEL_RESTORE",
                quantity: it.quantity,
                previousStock: ing.quantityOnHand,
                newStock: ing.quantityOnHand + it.quantity,
                reason: `Transfer ${id} cancelled`,
                actorRole: role,
              },
            });
          }
        }
        await tx.stockTransfer.update({
          where: { id },
          data: { status: "CANCELLED" },
        });
      }
    });

    await logAudit({
      actorRole: role,
      action: `TRANSFER_${parsed.data.action}`,
      entityType: "StockTransfer",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 },
    );
  }
}
