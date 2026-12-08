import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1).max(120),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().min(1),
  price: z.number().positive(),
  imageUrl: z.string().optional().nullable(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  allergens: z.array(z.string()).default([]),
  dietaryTags: z.array(z.string()).default([]),
  calories: z.number().int().positive().optional().nullable(),
  prepTimeMinutes: z.number().int().positive().optional().nullable(),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const q = url.searchParams.get("q");
  const categoryId = url.searchParams.get("categoryId");
  const dishes = await prisma.dish.findMany({
    where: {
      restaurantId: RESTAURANT_ID,
      ...(categoryId && categoryId !== "ALL" ? { categoryId } : {}),
      ...(q
        ? { OR: [{ name: { contains: q } }, { description: { contains: q } }] }
        : {}),
    },
    include: { category: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
  });
  return NextResponse.json({ dishes });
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

  const existing = await prisma.dish.findFirst({
    where: { restaurantId: RESTAURANT_ID, slug: parsed.data.slug },
  });
  if (existing)
    return NextResponse.json({ error: "Slug already exists" }, { status: 409 });

  const dish = await prisma.dish.create({
    data: {
      restaurantId: RESTAURANT_ID,
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description,
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl ?? null,
      isAvailable: parsed.data.isAvailable,
      isFeatured: parsed.data.isFeatured,
      allergens: JSON.stringify(parsed.data.allergens),
      dietaryTags: JSON.stringify(parsed.data.dietaryTags),
      calories: parsed.data.calories ?? null,
      prepTimeMinutes: parsed.data.prepTimeMinutes ?? null,
    },
    include: { category: true },
  });
  await logAudit({
    actorRole: role,
    action: "DISH_CREATE",
    entityType: "Dish",
    entityId: dish.id,
    metadata: { name: dish.name },
  });
  return NextResponse.json({ dish }, { status: 201 });
}
