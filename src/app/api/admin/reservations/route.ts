import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const where: Prisma.ReservationRequestWhereInput = {};
  if (status && status !== "ALL") where.status = status;
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
    ];
  }
  if (from || to) {
    where.requestedDate = {};
    if (from) where.requestedDate.gte = new Date(from);
    if (to) where.requestedDate.lte = new Date(to);
  }
  const reservations = await prisma.reservationRequest.findMany({
    where,
    orderBy: { requestedDate: "asc" },
  });
  return NextResponse.json({ reservations });
}
