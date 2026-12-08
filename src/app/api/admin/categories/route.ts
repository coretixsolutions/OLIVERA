import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  name: z.string().min(1).max(80),
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const categories = await prisma.category.findMany({
    where: { restaurantId: RESTAURANT_ID },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { dishes: true } } },
  });
  return NextResponse.json({ categories });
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

  const existing = await prisma.category.findUnique({
    where: {
      restaurantId_slug: {
        restaurantId: RESTAURANT_ID,
        slug: parsed.data.slug,
      },
    },
  });
  if (existing)
    return NextResponse.json({ error: "Slug already exists" }, { status: 409 });

  const category = await prisma.category.create({
    data: { restaurantId: RESTAURANT_ID, ...parsed.data },
  });
  await logAudit({
    actorRole: role,
    action: "CATEGORY_CREATE",
    entityType: "Category",
    entityId: category.id,
  });
  return NextResponse.json({ category }, { status: 201 });
}
