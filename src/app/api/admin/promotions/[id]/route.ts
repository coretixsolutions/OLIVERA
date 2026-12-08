import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().optional().nullable(),
  code: z.string().optional().nullable(),
  type: z.enum(["PERCENT", "AMOUNT"]).optional(),
  value: z.number().positive().optional(),
  minOrderValue: z.number().min(0).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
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

  const promotion = await prisma.promotion.findUnique({ where: { id } });
  if (!promotion)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Prisma.PromotionUpdateInput = {
    ...parsed.data,
    ...(parsed.data.startsAt
      ? { startsAt: new Date(parsed.data.startsAt) }
      : {}),
    ...(parsed.data.endsAt ? { endsAt: new Date(parsed.data.endsAt) } : {}),
  };
  const startsAt =
    data.startsAt instanceof Date ? data.startsAt : promotion.startsAt;
  const endsAt = data.endsAt instanceof Date ? data.endsAt : promotion.endsAt;
  if (endsAt <= startsAt) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }
  const type = (data.type as string | undefined) ?? promotion.type;
  const value = typeof data.value === "number" ? data.value : promotion.value;
  if (type === "PERCENT" && value > 100) {
    return NextResponse.json(
      { error: "Percentage cannot exceed 100" },
      { status: 400 },
    );
  }

  const updated = await prisma.promotion.update({ where: { id }, data });
  await logAudit({
    actorRole: role,
    action: "PROMOTION_UPDATE",
    entityType: "Promotion",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ promotion: updated });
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
  await prisma.promotion.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "PROMOTION_DELETE",
    entityType: "Promotion",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
