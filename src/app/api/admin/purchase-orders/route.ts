import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  supplierId: z.string().min(1),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        ingredientId: z.string().min(1),
        quantity: z.number().positive(),
        unitCost: z.number().min(0),
      }),
    )
    .min(1),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const orders = await prisma.purchaseOrder.findMany({
    where: { restaurantId: RESTAURANT_ID },
    include: { supplier: true, items: { include: { ingredient: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const po = await prisma.purchaseOrder.create({
    data: {
      restaurantId: RESTAURANT_ID,
      supplierId: parsed.data.supplierId,
      status: "DRAFT",
      notes: parsed.data.notes ?? null,
      items: {
        create: parsed.data.items.map((it) => ({
          ingredientId: it.ingredientId,
          quantity: it.quantity,
          unitCost: it.unitCost,
          receivedQty: 0,
        })),
      },
    },
    include: { items: true },
  });
  await logAudit({
    actorRole: role,
    action: "PO_CREATE",
    entityType: "PurchaseOrder",
    entityId: po.id,
  });
  return NextResponse.json({ order: po }, { status: 201 });
}
