import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  status: z.enum(["DRAFT", "SUBMITTED", "CANCELLED"]).optional(),
  notes: z.string().optional().nullable(),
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
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const po = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!po) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.purchaseOrder.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actorRole: role,
    action: "PO_UPDATE",
    entityType: "PurchaseOrder",
    entityId: id,
    metadata: parsed.data,
  });
  return NextResponse.json({ order: updated });
}
