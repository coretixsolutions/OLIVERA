import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  sourceLocation: z.string().min(1),
  destLocation: z.string().min(1),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        ingredientId: z.string().min(1),
        quantity: z.number().positive(),
        unit: z.string().min(1),
      }),
    )
    .min(1),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
  if (auth instanceof NextResponse) return auth;
  const transfers = await prisma.stockTransfer.findMany({
    where: { restaurantId: RESTAURANT_ID },
    include: { items: { include: { ingredient: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ transfers });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  if (parsed.data.sourceLocation === parsed.data.destLocation) {
    return NextResponse.json(
      { error: "Source and destination must differ" },
      { status: 400 },
    );
  }
  // validate ingredients
  const ids = parsed.data.items.map((i) => i.ingredientId);
  const ingredients = await prisma.ingredient.findMany({
    where: { id: { in: ids } },
  });
  if (ingredients.length !== ids.length) {
    return NextResponse.json({ error: "Unknown ingredient" }, { status: 400 });
  }

  const transfer = await prisma.stockTransfer.create({
    data: {
      restaurantId: RESTAURANT_ID,
      sourceLocation: parsed.data.sourceLocation,
      destLocation: parsed.data.destLocation,
      notes: parsed.data.notes ?? null,
      requestedBy: null,
      requestedRole: role,
      status: "PENDING",
      items: {
        create: parsed.data.items.map((it) => ({
          ingredientId: it.ingredientId,
          quantity: it.quantity,
          unit: it.unit,
        })),
      },
    },
    include: { items: true },
  });
  await logAudit({
    actorRole: role,
    action: "TRANSFER_CREATE",
    entityType: "StockTransfer",
    entityId: transfer.id,
  });
  return NextResponse.json({ transfer }, { status: 201 });
}
