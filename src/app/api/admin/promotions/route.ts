import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().optional().nullable(),
  code: z.string().optional().nullable(),
  type: z.enum(["PERCENT", "AMOUNT"]),
  value: z.number().positive(),
  minOrderValue: z.number().min(0).default(0),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  isActive: z.boolean().default(true),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const promotions = await prisma.promotion.findMany({
    where: { restaurantId: RESTAURANT_ID },
    orderBy: { startsAt: "desc" },
  });
  return NextResponse.json({ promotions });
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

  const startsAt = new Date(parsed.data.startsAt);
  const endsAt = new Date(parsed.data.endsAt);
  if (
    isNaN(startsAt.getTime()) ||
    isNaN(endsAt.getTime()) ||
    endsAt <= startsAt
  ) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }
  if (parsed.data.type === "PERCENT" && parsed.data.value > 100) {
    return NextResponse.json(
      { error: "Percentage cannot exceed 100" },
      { status: 400 },
    );
  }

  const promotion = await prisma.promotion.create({
    data: {
      restaurantId: RESTAURANT_ID,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      code: parsed.data.code ?? null,
      type: parsed.data.type,
      value: parsed.data.value,
      minOrderValue: parsed.data.minOrderValue,
      startsAt,
      endsAt,
      isActive: parsed.data.isActive,
    },
  });
  await logAudit({
    actorRole: role,
    action: "PROMOTION_CREATE",
    entityType: "Promotion",
    entityId: promotion.id,
  });
  return NextResponse.json({ promotion }, { status: 201 });
}
