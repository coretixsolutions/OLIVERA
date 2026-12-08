import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { adjustStock } from "@/lib/inventory";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  type: z.enum(["RECEIVE", "ADJUSTMENT", "WASTE", "DAMAGE", "CORRECTION"]),
  quantity: z.number(), // signed delta
  reason: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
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

  const ingredient = await prisma.ingredient.findUnique({ where: { id } });
  if (!ingredient)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const newStock = await adjustStock({
      ingredientId: id,
      delta: parsed.data.quantity,
      type: parsed.data.type,
      reason: parsed.data.reason,
      actorRole: role,
      allowNegative: false,
    });
    await logAudit({
      actorRole: role,
      action: "STOCK_" + parsed.data.type,
      entityType: "Ingredient",
      entityId: id,
      metadata: { quantity: parsed.data.quantity, newStock },
    });
    return NextResponse.json({ ok: true, newStock });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 },
    );
  }
}
