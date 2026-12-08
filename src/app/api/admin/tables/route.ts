import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const RESTAURANT_ID = "rest_olivera_demo";

const createSchema = z.object({
  number: z.number().int().positive(),
  capacity: z.number().int().positive(),
  location: z.string().optional().nullable(),
  status: z
    .enum(["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"])
    .default("AVAILABLE"),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const tables = await prisma.table.findMany({
    where: { restaurantId: RESTAURANT_ID },
    orderBy: { number: "asc" },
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
  return NextResponse.json({ tables });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const existing = await prisma.table.findUnique({
    where: {
      restaurantId_number: {
        restaurantId: RESTAURANT_ID,
        number: parsed.data.number,
      },
    },
  });
  if (existing)
    return NextResponse.json(
      { error: "Table number already exists" },
      { status: 409 },
    );

  const table = await prisma.table.create({
    data: { restaurantId: RESTAURANT_ID, ...parsed.data },
  });
  await logAudit({
    actorRole: role,
    action: "TABLE_CREATE",
    entityType: "Table",
    entityId: table.id,
  });
  return NextResponse.json({ table }, { status: 201 });
}
