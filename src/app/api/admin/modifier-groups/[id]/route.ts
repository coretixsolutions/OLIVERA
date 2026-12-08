import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  required: z.boolean().optional(),
  minSelect: z.number().int().min(0).optional(),
  maxSelect: z.number().int().min(1).optional(),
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

  const group = await prisma.modifierGroup.findUnique({ where: { id } });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.name && parsed.data.name !== group.name) {
    const dup = await prisma.modifierGroup.findFirst({
      where: { dishId: group.dishId, name: parsed.data.name, NOT: { id } },
    });
    if (dup)
      return NextResponse.json(
        { error: "A group with this name already exists for this dish" },
        { status: 409 },
      );
  }

  const min = parsed.data.minSelect ?? group.minSelect;
  const max = parsed.data.maxSelect ?? group.maxSelect;
  if (min > max)
    return NextResponse.json(
      { error: "minSelect cannot exceed maxSelect" },
      { status: 400 },
    );

  const updated = await prisma.modifierGroup.update({
    where: { id },
    data: parsed.data,
    include: { modifiers: true },
  });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_GROUP_UPDATE",
    entityType: "ModifierGroup",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ group: updated });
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

  const group = await prisma.modifierGroup.findUnique({ where: { id } });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.modifierGroup.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_GROUP_DELETE",
    entityType: "ModifierGroup",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
