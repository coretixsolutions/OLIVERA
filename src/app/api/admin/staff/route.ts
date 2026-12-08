import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  role: z.enum(["CASHIER", "KITCHEN", "MANAGER", "ADMIN"]).default("CASHIER"),
  isActive: z.boolean().default(true),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const staff = await prisma.staff.findMany({
    where: { restaurantId: RESTAURANT_ID },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ staff });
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

  const existing = await prisma.staff.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing)
    return NextResponse.json(
      { error: "Email already exists" },
      { status: 409 },
    );

  const staff = await prisma.staff.create({
    data: { restaurantId: RESTAURANT_ID, ...parsed.data },
  });
  await logAudit({
    actorRole: role,
    action: "STAFF_CREATE",
    entityType: "Staff",
    entityId: staff.id,
  });
  return NextResponse.json({ staff }, { status: 201 });
}
