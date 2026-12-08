import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const ingredientSchema = z.object({
  ingredientId: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  optional: z.boolean().default(false),
});

const createSchema = z.object({
  dishId: z.string().min(1),
  name: z.string().min(1),
  servings: z.number().int().positive().default(1),
  ingredients: z.array(ingredientSchema).default([]),
});

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const recipes = await prisma.recipe.findMany({
    include: { dish: true, ingredients: { include: { ingredient: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ recipes });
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

  const existing = await prisma.recipe.findUnique({
    where: { dishId: parsed.data.dishId },
  });
  if (existing)
    return NextResponse.json(
      { error: "Recipe already exists for this dish" },
      { status: 409 },
    );

  const recipe = await prisma.recipe.create({
    data: {
      dishId: parsed.data.dishId,
      name: parsed.data.name,
      servings: parsed.data.servings,
      ingredients: {
        create: parsed.data.ingredients.map((ing, idx) => ({
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unit: ing.unit,
          optional: ing.optional,
          sortOrder: idx,
        })),
      },
    },
    include: { ingredients: { include: { ingredient: true } } },
  });
  await logAudit({
    actorRole: role,
    action: "RECIPE_CREATE",
    entityType: "Recipe",
    entityId: recipe.id,
  });
  return NextResponse.json({ recipe }, { status: 201 });
}
