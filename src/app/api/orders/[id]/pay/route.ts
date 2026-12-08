import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCsrf } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const token = body?.token;
  const success = body?.success !== false;
  if (!token)
    return NextResponse.json({ error: "Missing token" }, { status: 401 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.accessToken !== token) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (success) {
    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { paymentStatus: "PAID" } }),
      prisma.payment.create({
        data: {
          orderId: id,
          method: body?.method ?? "CARD",
          amount: order.total,
          status: "SIMULATED_SUCCESS",
          recordedByStaffId: null,
        },
      }),
    ]);
    return NextResponse.json({ ok: true, paymentStatus: "PAID" });
  }

  await prisma.order.update({
    where: { id },
    data: { paymentStatus: "UNPAID" },
  });
  return NextResponse.json(
    { ok: false, paymentStatus: "UNPAID" },
    { status: 400 },
  );
}
