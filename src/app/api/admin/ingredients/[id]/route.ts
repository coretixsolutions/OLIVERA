import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  categoryId: z.string().optional().nullable(),
  name: z.string().min(1).max(120).optional(),
  sku: z.string().min(1).max(60).optional(),
  unit: z
    .enum(["kg", "g", "litre", "ml", "piece", "packet", "bottle"])
    .optional(),
  reorderLevel: z.number().min(0).optional(),
  reorderQty: z.number().min(0).optional(),
  costPerUnit: z.number().min(0).optional(),
  storageLocation: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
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

  const ingredient = await prisma.ingredient.findUnique({ where: { id } });
  if (!ingredient)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { expiryDate, ...rest } = parsed.data;
  const data = {
    ...rest,
    ...(expiryDate !== undefined
      ? { expiryDate: expiryDate ? new Date(expiryDate) : null }
      : {}),
  };

  const updated = await prisma.ingredient.update({
    where: { id },
    data,
    include: { category: true },
  });
  await logAudit({
    actorRole: role,
    action: "INGREDIENT_UPDATE",
    entityType: "Ingredient",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ ingredient: updated });
}
