import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const createGroupSchema = z.object({
  dishId: z.string().min(1),
  name: z.string().min(1).max(80),
  required: z.boolean().default(false),
  minSelect: z.number().int().min(0).default(0),
  maxSelect: z.number().int().min(1).default(1),
  sortOrder: z.number().int().default(0),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const dishId = url.searchParams.get("dishId");
  const groups = await prisma.modifierGroup.findMany({
    where: dishId ? { dishId } : {},
    include: { modifiers: { orderBy: { sortOrder: "asc" } } },
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = createGroupSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const dish = await prisma.dish.findUnique({
    where: { id: parsed.data.dishId },
  });
  if (!dish)
    return NextResponse.json({ error: "Dish not found" }, { status: 404 });

  // duplicate group name within dish
  const dupGroup = await prisma.modifierGroup.findFirst({
    where: { dishId: parsed.data.dishId, name: parsed.data.name },
  });
  if (dupGroup)
    return NextResponse.json(
      { error: "A group with this name already exists for this dish" },
      { status: 409 },
    );

  if (parsed.data.minSelect > parsed.data.maxSelect)
    return NextResponse.json(
      { error: "minSelect cannot exceed maxSelect" },
      { status: 400 },
    );

  const group = await prisma.modifierGroup.create({
    data: parsed.data,
    include: { modifiers: true },
  });
  await logAudit({
    actorRole: role,
    action: "MODIFIER_GROUP_CREATE",
    entityType: "ModifierGroup",
    entityId: group.id,
    metadata: { name: group.name, dishId: group.dishId },
  });
  return NextResponse.json({ group }, { status: 201 });
}
