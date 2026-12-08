import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";

const RESTAURANT_ID = "rest_olivera_demo";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN", "STAFF", "KITCHEN"]);
  if (auth instanceof NextResponse) return auth;

  const ingredients = await prisma.ingredient.findMany({
    where: { restaurantId: RESTAURANT_ID, isActive: true },
  });
  const totalIngredients = ingredients.length;
  const stockValue = ingredients.reduce(
    (s, i) => s + i.quantityOnHand * i.costPerUnit,
    0,
  );
  const lowStock = ingredients.filter(
    (i) => i.quantityOnHand > 0 && i.quantityOnHand <= i.reorderLevel,
  ).length;
  const outOfStock = ingredients.filter((i) => i.quantityOnHand <= 0).length;
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 86400000);
  const expiring = ingredients.filter(
    (i) => i.expiryDate && i.expiryDate <= soon && i.expiryDate >= now,
  ).length;
  const expired = ingredients.filter(
    (i) => i.expiryDate && i.expiryDate < now,
  ).length;

  const movements = await prisma.stockMovement.findMany({
    where: { restaurantId: RESTAURANT_ID },
    include: { ingredient: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const pendingPOs = await prisma.purchaseOrder.count({
    where: {
      restaurantId: RESTAURANT_ID,
      status: { in: ["DRAFT", "SUBMITTED", "PARTIAL"] },
    },
  });

  return NextResponse.json({
    metrics: {
      totalIngredients,
      stockValue: Math.round(stockValue * 100) / 100,
      lowStock,
      outOfStock,
      expiring,
      expired,
      pendingPOs,
    },
    movements,
    alerts: [
      ...ingredients
        .filter((i) => i.quantityOnHand <= 0)
        .map((i) => ({
          type: "OUT_OF_STOCK",
          message: `${i.name} is out of stock`,
        })),
      ...ingredients
        .filter(
          (i) => i.quantityOnHand > 0 && i.quantityOnHand <= i.reorderLevel,
        )
        .map((i) => ({
          type: "LOW_STOCK",
          message: `${i.name} is low (${i.quantityOnHand} ${i.unit})`,
        })),
      ...ingredients
        .filter((i) => i.expiryDate && i.expiryDate < now)
        .map((i) => ({ type: "EXPIRED", message: `${i.name} expired` })),
    ],
  });
}
