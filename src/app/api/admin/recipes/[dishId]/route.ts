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

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  servings: z.number().int().positive().optional(),
  ingredients: z.array(ingredientSchema).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ dishId: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { dishId } = await context.params;
  const recipe = await prisma.recipe.findUnique({
    where: { dishId },
    include: { dish: true, ingredients: { include: { ingredient: true } } },
  });
  if (!recipe)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ recipe });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ dishId: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;
  const { dishId } = await context.params;

  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid", details: parsed.error.flatten() },
      { status: 400 },
    );

  const recipe = await prisma.recipe.findUnique({ where: { dishId } });
  if (!recipe)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.recipe.update({
      where: { dishId },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.servings ? { servings: parsed.data.servings } : {}),
      },
    });
    if (parsed.data.ingredients) {
      await tx.recipeIngredient.deleteMany({ where: { recipeId: recipe.id } });
      for (let idx = 0; idx < parsed.data.ingredients.length; idx++) {
        const ing = parsed.data.ingredients[idx];
        await tx.recipeIngredient.create({
          data: {
            recipeId: recipe.id,
            ingredientId: ing.ingredientId,
            quantity: ing.quantity,
            unit: ing.unit,
            optional: ing.optional,
            sortOrder: idx,
          },
        });
      }
    }
  });

  const updated = await prisma.recipe.findUnique({
    where: { dishId },
    include: { dish: true, ingredients: { include: { ingredient: true } } },
  });
  await logAudit({
    actorRole: role,
    action: "RECIPE_UPDATE",
    entityType: "Recipe",
    entityId: recipe.id,
  });
  return NextResponse.json({ recipe: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ dishId: string }> },
) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;
  const { role } = auth;

  const csrfDel = await requireCsrf(request);
  if (csrfDel) return csrfDel;

  const { dishId } = await context.params;
  await prisma.recipe.delete({ where: { dishId } });
  await logAudit({
    actorRole: role,
    action: "RECIPE_DELETE",
    entityType: "Recipe",
    entityId: dishId,
  });
  return NextResponse.json({ ok: true });
}
