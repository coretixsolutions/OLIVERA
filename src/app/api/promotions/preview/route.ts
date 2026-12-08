import { NextResponse } from "next/server";
import { validatePromotion } from "@/lib/promotions";

const RESTAURANT_ID = "rest_olivera_demo";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const code = (body.code ?? "").toString().trim();
  if (!code)
    return NextResponse.json({ error: "Code required" }, { status: 400 });

  const items = Array.isArray(body.items) ? body.items : [];
  const subtotal = Number(body.subtotal ?? 0);
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    return NextResponse.json({ error: "Invalid subtotal" }, { status: 400 });
  }

  const v = await validatePromotion({
    restaurantId: RESTAURANT_ID,
    code,
    subtotal,
    customerKey: body.customerKey,
    items: items.map(
      (i: { dishId?: string; categoryId?: string; lineTotal?: number }) => ({
        dishId: i.dishId,
        categoryId: i.categoryId,
        lineTotal: Number(i.lineTotal ?? 0),
      }),
    ),
  });

  if (!v.ok) {
    return NextResponse.json({ ok: false, reason: v.reason }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    code: code.trim().toUpperCase(),
    discount: v.discount ?? 0,
    subtotal,
    total: Math.max(0, subtotal - (v.discount ?? 0)),
    promotion: {
      id: v.promotion?.id,
      title: v.promotion?.title,
      type: v.promotion?.type,
      value: v.promotion?.value,
    },
  });
}
