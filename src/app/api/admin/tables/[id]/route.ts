import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  number: z.number().int().positive().optional(),
  capacity: z.number().int().positive().optional(),
  location: z.string().optional().nullable(),
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"]).optional(),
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

  const table = await prisma.table.findUnique({
    where: { id },
    include: {
      orders: {
        where: {
          status: {
            in: ["PENDING", "CONFIRMED", "ACCEPTED", "PREPARING", "READY"],
          },
        },
      },
    },
  });
  if (!table) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.number && parsed.data.number !== table.number) {
    const existing = await prisma.table.findUnique({
      where: {
        restaurantId_number: {
          restaurantId: table.restaurantId,
          number: parsed.data.number,
        },
      },
    });
    if (existing)
      return NextResponse.json(
        { error: "Table number already exists" },
        { status: 409 },
      );
  }

  // prevent disabling/releasing with active orders
  if (table.orders.length > 0 && parsed.data.status === "AVAILABLE") {
    return NextResponse.json(
      { error: "Table has active orders" },
      { status: 409 },
    );
  }

  const updated = await prisma.table.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "TABLE_UPDATE",
    entityType: "Table",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ table: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const { id } = await context.params;
  const table = await prisma.table.findUnique({
    where: { id },
    include: { orders: true },
  });
  if (!table) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (table.orders.length > 0)
    return NextResponse.json(
      { error: "Table has orders; cannot delete" },
      { status: 409 },
    );
  await prisma.table.delete({ where: { id } });
  await logAudit({
    actorRole: role,
    action: "TABLE_DELETE",
    entityType: "Table",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
