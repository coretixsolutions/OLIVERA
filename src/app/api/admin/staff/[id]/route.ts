import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  role: z.enum(["CASHIER", "KITCHEN", "MANAGER", "ADMIN"]).optional(),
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

  const staff = await prisma.staff.findUnique({ where: { id } });
  if (!staff) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.email && parsed.data.email !== staff.email) {
    const existing = await prisma.staff.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing)
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 },
      );
  }

  const updated = await prisma.staff.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "STAFF_UPDATE",
    entityType: "Staff",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ staff: updated });
}
