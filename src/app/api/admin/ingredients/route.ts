import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  categoryId: z.string().optional().nullable(),
  name: z.string().min(1).max(120),
  sku: z.string().min(1).max(60),
  unit: z.enum(["kg", "g", "litre", "ml", "piece", "packet", "bottle"]),
  quantityOnHand: z.number().min(0).default(0),
  reorderLevel: z.number().min(0).default(0),
  reorderQty: z.number().min(0).default(0),
  costPerUnit: z.number().min(0).default(0),
  storageLocation: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const q = url.searchParams.get("q");
  const status = url.searchParams.get("status");
  const all = await prisma.ingredient.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      ...(q
        ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }] }
        : {}),
    },
    include: { category: true },
    orderBy: { name: "asc" },
  });
  let ingredients = all;
  if (status === "low")
    ingredients = all.filter(
      (i) => i.quantityOnHand <= i.reorderLevel && i.quantityOnHand > 0,
    );
  if (status === "out") ingredients = all.filter((i) => i.quantityOnHand <= 0);
  return NextResponse.json({ ingredients });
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

  const existing = await prisma.ingredient.findUnique({
    where: {
      restaurantId_sku: { restaurantId: RESTAURANT_ID, sku: parsed.data.sku },
    },
  });
  if (existing)
    return NextResponse.json({ error: "SKU already exists" }, { status: 409 });

  const ingredient = await prisma.ingredient.create({
    data: {
      restaurantId: RESTAURANT_ID,
      categoryId: parsed.data.categoryId ?? null,
      name: parsed.data.name,
      sku: parsed.data.sku,
      unit: parsed.data.unit,
      quantityOnHand: parsed.data.quantityOnHand,
      reorderLevel: parsed.data.reorderLevel,
      reorderQty: parsed.data.reorderQty,
      costPerUnit: parsed.data.costPerUnit,
      storageLocation: parsed.data.storageLocation ?? null,
      expiryDate: parsed.data.expiryDate
        ? new Date(parsed.data.expiryDate)
        : null,
      isActive: parsed.data.isActive,
    },
    include: { category: true },
  });
  await logAudit({
    actorRole: role,
    action: "INGREDIENT_CREATE",
    entityType: "Ingredient",
    entityId: ingredient.id,
  });
  return NextResponse.json({ ingredient }, { status: 201 });
}
