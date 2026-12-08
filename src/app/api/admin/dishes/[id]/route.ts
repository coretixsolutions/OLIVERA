import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(1).max(120).optional(),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().min(1).optional(),
  price: z.number().positive().optional(),
  imageUrl: z.string().optional().nullable(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  allergens: z.array(z.string()).optional(),
  dietaryTags: z.array(z.string()).optional(),
  calories: z.number().int().positive().optional().nullable(),
  prepTimeMinutes: z.number().int().positive().optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const { id } = await context.params;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const dish = await prisma.dish.findUnique({ where: { id } });
  if (!dish) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.slug && parsed.data.slug !== dish.slug) {
    const existing = await prisma.dish.findFirst({
      where: {
        restaurantId: dish.restaurantId,
        slug: parsed.data.slug,
        NOT: { id },
      },
    });
    if (existing)
      return NextResponse.json(
        { error: "Slug already exists" },
        { status: 409 },
      );
  }

  const { allergens, dietaryTags, ...rest } = parsed.data;
  const data: Prisma.DishUpdateInput = {
    ...rest,
    ...(allergens ? { allergens: JSON.stringify(allergens) } : {}),
    ...(dietaryTags ? { dietaryTags: JSON.stringify(dietaryTags) } : {}),
  };

  const updated = await prisma.dish.update({
    where: { id },
    data,
    include: { category: true },
  });
  await logAudit({
    actorRole: role,
    action: "DISH_UPDATE",
    entityType: "Dish",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ dish: updated });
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
  const dish = await prisma.dish.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  });
  if (!dish) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (dish._count.orderItems > 0) {
    return NextResponse.json(
      { error: "Dish has order history; mark unavailable instead of deleting" },
      { status: 409 },
    );
  }
  await prisma.dish.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "DISH_DELETE",
    entityType: "Dish",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
