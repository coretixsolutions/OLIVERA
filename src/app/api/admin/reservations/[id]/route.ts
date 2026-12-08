import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]).optional(),
  internalNotes: z.string().optional().nullable(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const reservation = await prisma.reservationRequest.findUnique({
    where: { id },
  });
  if (!reservation)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ reservation });
}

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

  const reservation = await prisma.reservationRequest.findUnique({
    where: { id },
  });
  if (!reservation)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.reservationRequest.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "RESERVATION_UPDATE",
    entityType: "ReservationRequest",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ reservation: updated });
}
