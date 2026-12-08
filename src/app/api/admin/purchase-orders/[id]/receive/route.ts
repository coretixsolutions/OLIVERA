import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { adjustStock } from "@/lib/inventory";
import { logAudit } from "@/lib/audit";

const itemSchema = z.object({
  itemId: z.string(),
  receivedQty: z.number().min(0).optional(),
  damagedQty: z.number().min(0).optional(),
  rejectedQty: z.number().min(0).optional(),
  quantity: z.number().positive().optional(), // backward compat
  notes: z.string().optional(),
});

const schema = z.object({
  items: z.array(itemSchema).min(1),
  notes: z.string().optional(),
});

export async function POST(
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

  const po = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: { items: { include: { ingredient: true } } },
  });
  if (!po) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    let receiptId: string | null = null;
    await prisma.$transaction(async (tx) => {
      const receipt = await tx.purchaseOrderReceipt.create({
        data: {
          purchaseOrderId: id,
          receivedByRole: role,
          notes: parsed.data.notes ?? null,
        },
      });
      receiptId = receipt.id;

      for (const r of parsed.data.items) {
        const freshItem = await tx.purchaseOrderItem.findUnique({
          where: { id: r.itemId },
        });
        if (!freshItem || freshItem.purchaseOrderId !== id)
          throw new Error("Item not found");
        const item = po.items.find((i) => i.id === r.itemId)!;
        const receivedQty = r.receivedQty ?? r.quantity ?? 0;
        const damagedQty = r.damagedQty ?? 0;
        const rejectedQty = r.rejectedQty ?? 0;
        if (receivedQty < 0 || damagedQty < 0 || rejectedQty < 0)
          throw new Error("Invalid quantity");
        if (receivedQty === 0 && damagedQty === 0 && rejectedQty === 0)
          continue;
        const newReceived = freshItem.receivedQty + receivedQty;
        if (newReceived > freshItem.quantity + 1e-9)
          throw new Error("Over-receipt");
        await tx.purchaseOrderItem.update({
          where: { id: r.itemId },
          data: { receivedQty: newReceived },
        });
        await tx.purchaseOrderReceiptItem.create({
          data: {
            receiptId: receipt.id,
            poItemId: r.itemId,
            receivedQty,
            damagedQty,
            rejectedQty,
            notes: r.notes ?? null,
          },
        });
        if (receivedQty > 0) {
          await adjustStock({
            ingredientId: item.ingredientId,
            delta: receivedQty,
            type: "RECEIVE",
            reason: "PO receipt",
            purchaseOrderId: id,
            actorRole: role,
            tx,
          });
        }
      }

      const updatedItems = await tx.purchaseOrderItem.findMany({
        where: { purchaseOrderId: id },
      });
      const allReceived = updatedItems.every(
        (i) => i.receivedQty >= i.quantity - 1e-9,
      );
      const anyReceived = updatedItems.some((i) => i.receivedQty > 0);
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: allReceived
            ? "RECEIVED"
            : anyReceived
              ? "PARTIAL"
              : po.status,
        },
      });
    });

    await logAudit({
      actorRole: role,
      action: "PO_RECEIVE",
      entityType: "PurchaseOrder",
      entityId: id,
      metadata: { receiptId },
    });
    return NextResponse.json({ ok: true, receiptId });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 },
    );
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF"]);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const receipts = await prisma.purchaseOrderReceipt.findMany({
    where: { purchaseOrderId: id },
    include: {
      items: { include: { poItem: { include: { ingredient: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ receipts });
}
