import { prisma } from "@/lib/prisma";

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const CONVERSIONS: Record<string, Record<string, number>> = {
  g: { kg: 0.001, g: 1 },
  kg: { g: 1000, kg: 1 },
  ml: { litre: 0.001, ml: 1 },
  litre: { ml: 1000, litre: 1 },
  piece: { piece: 1 },
  packet: { packet: 1 },
  bottle: { bottle: 1 },
};

export function convertQuantity(qty: number, fromUnit: string, toUnit: string) {
  const from = fromUnit.toLowerCase();
  const to = toUnit.toLowerCase();
  if (from === to) return qty;
  const factor = CONVERSIONS[from]?.[to];
  if (!factor) throw new Error(`Incompatible units: ${fromUnit} -> ${toUnit}`);
  return qty * factor;
}

export async function recordMovement(input: {
  restaurantId: string;
  ingredientId: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  orderId?: string;
  purchaseOrderId?: string;
  actorRole?: string;
}) {
  await prisma.stockMovement.create({ data: input });
}

export async function adjustStock(input: {
  ingredientId: string;
  delta: number; // positive add, negative remove
  type: string;
  reason?: string;
  orderId?: string;
  purchaseOrderId?: string;
  actorRole?: string;
  allowNegative?: boolean;
  tx?: TxClient;
}) {
  const db = (input.tx ?? prisma) as typeof prisma;
  const ingredient = await db.ingredient.findUnique({
    where: { id: input.ingredientId },
  });
  if (!ingredient) throw new Error("Ingredient not found");
  const newStock = ingredient.quantityOnHand + input.delta;
  if (!input.allowNegative && newStock < 0)
    throw new Error("Insufficient stock");
  const runner = async (tx: TxClient) => {
    await tx.ingredient.update({
      where: { id: input.ingredientId },
      data: { quantityOnHand: newStock },
    });
    await tx.stockMovement.create({
      data: {
        restaurantId: ingredient.restaurantId,
        ingredientId: input.ingredientId,
        type: input.type,
        quantity: input.delta,
        previousStock: ingredient.quantityOnHand,
        newStock,
        reason: input.reason,
        orderId: input.orderId,
        purchaseOrderId: input.purchaseOrderId,
        actorRole: input.actorRole,
      },
    });
  };
  if (input.tx) {
    await runner(input.tx);
  } else {
    await prisma.$transaction(runner);
  }
  return newStock;
}

export async function isDishAvailableByStock(dishId: string) {
  const recipe = await prisma.recipe.findUnique({
    where: { dishId },
    include: { ingredients: { include: { ingredient: true } } },
  });
  if (!recipe) return true;
  for (const ri of recipe.ingredients) {
    if (ri.optional) continue;
    const needed = convertQuantity(ri.quantity, ri.unit, ri.ingredient.unit);
    if (ri.ingredient.quantityOnHand < needed) return false;
  }
  return true;
}

export async function calculateOrderConsumption(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          dish: {
            include: {
              recipe: {
                include: { ingredients: { include: { ingredient: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!order)
    return new Map<
      string,
      { ingredientId: string; quantity: number; unit: string }
    >();

  const aggregate = new Map<
    string,
    { ingredientId: string; quantity: number; unit: string }
  >();
  for (const item of order.items) {
    const recipe = item.dish.recipe;
    if (!recipe) continue;
    for (const ri of recipe.ingredients) {
      const needed = convertQuantity(
        ri.quantity * item.quantity,
        ri.unit,
        ri.ingredient.unit,
      );
      const existing = aggregate.get(ri.ingredientId);
      if (existing) {
        existing.quantity += needed;
      } else {
        aggregate.set(ri.ingredientId, {
          ingredientId: ri.ingredientId,
          quantity: needed,
          unit: ri.ingredient.unit,
        });
      }
    }
  }
  return aggregate;
}

export async function consumeForOrder(
  orderId: string,
  actorRole?: string,
  tx?: TxClient,
) {
  // idempotency: if consumption exists for this order, skip
  const existing = await prisma.stockConsumption.findFirst({
    where: { orderId },
  });
  if (existing) return { skipped: true };

  const requirements = await calculateOrderConsumption(orderId);
  if (requirements.size === 0) return { skipped: true, reason: "no recipe" };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Order not found");

  const runner = async (tx: TxClient) => {
    for (const req of requirements.values()) {
      const ingredient = await tx.ingredient.findUnique({
        where: { id: req.ingredientId },
      });
      if (!ingredient) continue;
      const newStock = ingredient.quantityOnHand - req.quantity;
      if (newStock < 0)
        throw new Error(`Insufficient stock for ${ingredient.name}`);
      await tx.ingredient.update({
        where: { id: req.ingredientId },
        data: { quantityOnHand: newStock },
      });
      await tx.stockMovement.create({
        data: {
          restaurantId: order.restaurantId,
          ingredientId: req.ingredientId,
          type: "CONSUMPTION",
          quantity: -req.quantity,
          previousStock: ingredient.quantityOnHand,
          newStock,
          reason: "Order consumption",
          orderId,
          actorRole,
        },
      });
      await tx.stockConsumption.create({
        data: {
          orderId,
          ingredientId: req.ingredientId,
          quantity: req.quantity,
          unit: req.unit,
        },
      });
    }
  };
  if (tx) await runner(tx);
  else await prisma.$transaction(runner);
  return { skipped: false };
}

export async function restoreForOrder(
  orderId: string,
  actorRole?: string,
  tx?: TxClient,
) {
  const consumptions = await prisma.stockConsumption.findMany({
    where: { orderId },
  });
  if (consumptions.length === 0) return { restored: false };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Order not found");

  const runner = async (tx: TxClient) => {
    for (const c of consumptions) {
      const ingredient = await tx.ingredient.findUnique({
        where: { id: c.ingredientId },
      });
      if (!ingredient) continue;
      const newStock = ingredient.quantityOnHand + c.quantity;
      await tx.ingredient.update({
        where: { id: c.ingredientId },
        data: { quantityOnHand: newStock },
      });
      await tx.stockMovement.create({
        data: {
          restaurantId: order.restaurantId,
          ingredientId: c.ingredientId,
          type: "RESTORATION",
          quantity: c.quantity,
          previousStock: ingredient.quantityOnHand,
          newStock,
          reason: "Order cancellation restoration",
          orderId,
          actorRole,
        },
      });
    }
    await tx.stockConsumption.deleteMany({ where: { orderId } });
  };
  if (tx) await runner(tx);
  else await prisma.$transaction(runner);
  return { restored: true };
}
