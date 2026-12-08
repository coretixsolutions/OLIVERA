import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  groupId: z.string().min(1),
  name: z.string().min(1).max(80),
  priceDelta: z.number().finite().default(0),
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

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

  const group = await prisma.modifierGroup.findUnique({
    where: { id: parsed.data.groupId },
  });
  if (!group)
    return NextResponse.json({ error: "Group not found" }, { status: 404 });

  // duplicate name check within group
  const dup = await prisma.modifier.findFirst({
    where: { groupId: parsed.data.groupId, name: parsed.data.name },
  });
  if (dup)
    return NextResponse.json(
      { error: "Modifier name already exists in this group" },
      { status: 409 },
    );

  const modifier = await prisma.modifier.create({ data: parsed.data });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_CREATE",
    entityType: "Modifier",
    entityId: modifier.id,
    metadata: { name: modifier.name, groupId: modifier.groupId },
  });
  return NextResponse.json({ modifier }, { status: 201 });
}
