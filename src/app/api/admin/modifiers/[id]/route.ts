import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  priceDelta: z.number().finite().optional(),
  isAvailable: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;
  const { id } = await context.params;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const modifier = await prisma.modifier.findUnique({ where: { id } });
  if (!modifier)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.name && parsed.data.name !== modifier.name) {
    const dup = await prisma.modifier.findFirst({
      where: {
        groupId: modifier.groupId,
        name: parsed.data.name,
        NOT: { id },
      },
    });
    if (dup)
      return NextResponse.json(
        { error: "Modifier name already exists in this group" },
        { status: 409 },
      );
  }

  const updated = await prisma.modifier.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_UPDATE",
    entityType: "Modifier",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ modifier: updated });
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

  const modifier = await prisma.modifier.findUnique({ where: { id } });
  if (!modifier)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.modifier.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_DELETE",
    entityType: "Modifier",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
