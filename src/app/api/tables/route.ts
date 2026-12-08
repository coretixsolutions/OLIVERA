import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["STAFF", "KITCHEN", "ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const tables = await prisma.table.findMany({ orderBy: { number: "asc" } });
  return NextResponse.json({ tables });
}
