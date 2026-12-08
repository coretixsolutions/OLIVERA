import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional(),
  timezone: z.string().min(1).optional(),
  taxRate: z.number().min(0).max(1).optional(),
  deliveryFee: z.number().min(0).optional(),
  currency: z.string().min(1).max(5).optional(),
  openingHours: z.string().optional(),
  pickupEnabled: z.boolean().optional(),
  deliveryEnabled: z.boolean().optional(),
  prepTimeMinutes: z.number().int().positive().optional(),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: RESTAURANT_ID },
  });
  if (!restaurant)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ settings: restaurant });
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const updated = await prisma.restaurant.update({
    where: { id: RESTAURANT_ID },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "SETTINGS_UPDATE",
    entityType: "Restaurant",
    entityId: RESTAURANT_ID,
    metadata: parsed.data,
  });
  return NextResponse.json({ settings: updated });
}
