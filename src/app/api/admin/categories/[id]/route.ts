import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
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

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.slug && parsed.data.slug !== category.slug) {
    const existing = await prisma.category.findUnique({
      where: {
        restaurantId_slug: {
          restaurantId: category.restaurantId,
          slug: parsed.data.slug,
        },
      },
    });
    if (existing)
      return NextResponse.json(
        { error: "Slug already exists" },
        { status: 409 },
      );
  }

  const updated = await prisma.category.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "CATEGORY_UPDATE",
    entityType: "Category",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ category: updated });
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
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { dishes: true } } },
  });
  if (!category)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (category._count.dishes > 0) {
    return NextResponse.json(
      { error: "Category has dishes; reassign or remove them first" },
      { status: 409 },
    );
  }
  await prisma.category.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "CATEGORY_DELETE",
    entityType: "Category",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
