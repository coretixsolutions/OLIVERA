import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCsrf } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  date: z.string().min(1),
  time: z.string().min(1),
  partySize: z.coerce.number().int().min(1).max(12),
  specialRequests: z.string().optional(),
});

export async function POST(request: Request) {
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, errors: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const requestedDate = new Date(parsed.data.date);
    if (
      Number.isNaN(requestedDate.getTime()) ||
      requestedDate < new Date(new Date().toDateString())
    ) {
      return NextResponse.json(
        { ok: false, error: "Past date not allowed" },
        { status: 400 },
      );
    }
    await prisma.reservationRequest.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        requestedDate,
        requestedTime: parsed.data.time,
        partySize: parsed.data.partySize,
        specialRequests: parsed.data.specialRequests || null,
        status: "PENDING",
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
