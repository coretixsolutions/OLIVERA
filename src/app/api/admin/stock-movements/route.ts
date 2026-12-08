import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
  if (auth instanceof NextResponse) return auth;
  const url = new URL(request.url);
  const ingredientId = url.searchParams.get("ingredientId");
  const movements = await prisma.stockMovement.findMany({
    where: ingredientId ? { ingredientId } : {},
    include: { ingredient: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ movements });
}
