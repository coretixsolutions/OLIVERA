import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/order";
import { convertQuantity } from "@/lib/inventory";
import { getRoleFromRequestAsync, requireApiRole } from "@/lib/roles";
import { requireCsrf } from "@/lib/auth";

const itemSchema = z.object({
  dishId: z.string(),
  quantity: z.number().int().min(1).max(99),
  modifierIds: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const createSchema = z.object({
  idempotencyKey: z.string().min(8),
  source: z.enum(["CUSTOMER_WEB", "POS"]).default("CUSTOMER_WEB"),
  tableId: z.string().optional(),
  fulfillmentMethod: z.enum(["PICKUP", "DELIVERY", "DINE_IN"]),
  contactName: z.string().min(1).max(120),
  contactPhone: z.string().min(5).max(40),
  contactEmail: z.string().email().optional(),
  deliveryAddress: z.string().optional(),
  requestedTime: z.string().optional(),
  notes: z.string().optional(),
  paymentMethod: z.enum(["CASH", "SIMULATED_ONLINE"]).default("CASH"),
  promotionCode: z.string().optional(),
  items: z.array(itemSchema).min(1),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;

  if (data.source === "POS") {
    const auth = await requireApiRole(request, ["STAFF"]);
    if (auth instanceof NextResponse) return auth;
  } else {
    // Public customer checkout: no session required, but never trust client role.
    await getRoleFromRequestAsync(request);
  }
  if (data.fulfillmentMethod === "DINE_IN" && !data.tableId) {
    return NextResponse.json(
      { error: "Table required for dine-in" },
      { status: 400 },
    );
  }
  if (data.tableId) {
    const table = await prisma.table.findUnique({
      where: { id: data.tableId },
    });
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 400 });
    }
    if (table.status !== "AVAILABLE") {
      return NextResponse.json(
        { error: "Table not available" },
        { status: 409 },
      );
    }
  }

  // idempotency
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey: data.idempotencyKey },
  });
  if (existing) {
    return NextResponse.json({ order: existing }, { status: 200 });
  }

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) {
    return NextResponse.json(
      { error: "Restaurant not configured" },
      { status: 500 },
    );
  }

  if (data.fulfillmentMethod === "DELIVERY" && !data.deliveryAddress?.trim()) {
    return NextResponse.json(
      { error: "Delivery address required" },
      { status: 400 },
    );
  }

  // fetch dishes and modifiers
  const dishIds = [...new Set(data.items.map((i) => i.dishId))];
  const dishes = await prisma.dish.findMany({
    where: { id: { in: dishIds } },
    include: { modifierGroups: { include: { modifiers: true } } },
  });
  const dishMap = new Map(dishes.map((d) => [d.id, d]));

  // validate availability and modifiers
  const validatedItems: {
    dishId: string;
    categoryId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    itemNameSnapshot: string;
    customizations: string;
    modifiers: { modifierId: string; quantity: number; priceDelta: number }[];
    notes?: string;
  }[] = [];

  for (const it of data.items) {
    const dish = dishMap.get(it.dishId);
    if (!dish || !dish.isAvailable) {
      return NextResponse.json(
        { error: `Dish unavailable: ${it.dishId}` },
        { status: 400 },
      );
    }
    // stock availability check
    const recipe = await prisma.recipe.findUnique({
      where: { dishId: dish.id },
      include: { ingredients: { include: { ingredient: true } } },
    });
    if (recipe) {
      for (const ri of recipe.ingredients) {
        if (ri.optional) continue;
        const needed = convertQuantity(
          ri.quantity * it.quantity,
          ri.unit,
          ri.ingredient.unit,
        );
        if (ri.ingredient.quantityOnHand < needed) {
          return NextResponse.json(
            { error: `Insufficient stock for ${dish.name}` },
            { status: 400 },
          );
        }
      }
    }
    const allowedModifierIds = new Set(
      dish.modifierGroups.flatMap((g) => g.modifiers.map((m) => m.id)),
    );
    for (const mid of it.modifierIds) {
      if (!allowedModifierIds.has(mid)) {
        return NextResponse.json(
          { error: `Invalid modifier: ${mid}` },
          { status: 400 },
        );
      }
    }
    // required group validation
    const groups = dish.modifierGroups;
    for (const g of groups) {
      if (g.required) {
        const selectedInGroup = it.modifierIds.filter((mid) =>
          g.modifiers.some((m) => m.id === mid),
        ).length;
        if (selectedInGroup < g.minSelect) {
          return NextResponse.json(
            { error: `Missing required selection for ${g.name}` },
            { status: 400 },
          );
        }
        if (selectedInGroup > g.maxSelect) {
          return NextResponse.json(
            { error: `Too many selections for ${g.name}` },
            { status: 400 },
          );
        }
      } else {
        for (const g2 of groups) {
          const selectedInGroup = it.modifierIds.filter((mid) =>
            g2.modifiers.some((m) => m.id === mid),
          ).length;
          if (selectedInGroup > g2.maxSelect) {
            return NextResponse.json(
              { error: `Too many selections for ${g2.name}` },
              { status: 400 },
            );
          }
        }
      }
    }

    const mods = it.modifierIds
      .map((mid) => {
        const mod = dishes
          .flatMap((d) => d.modifierGroups)
          .flatMap((g) => g.modifiers)
          .find((m) => m.id === mid);
        return mod
          ? {
              modifierId: mid,
              quantity: 1,
              priceDelta: mod.priceDelta,
              name: mod.name,
            }
          : null;
      })
      .filter(Boolean) as {
      modifierId: string;
      quantity: number;
      priceDelta: number;
      name: string;
    }[];

    const modifierTotal = mods.reduce((s, m) => s + m.priceDelta, 0);
    const unitPrice = dish.price + modifierTotal;
    const lineTotal = round2(unitPrice * it.quantity);

    const customizations = JSON.stringify({
      modifiers: mods.map((m) => ({
        id: m.modifierId,
        name: m.name,
        priceDelta: m.priceDelta,
      })),
      specialInstructions: it.notes ?? null,
    });

    validatedItems.push({
      dishId: dish.id,
      categoryId: dish.categoryId,
      quantity: it.quantity,
      unitPrice: round2(unitPrice),
      lineTotal,
      itemNameSnapshot: dish.name,
      customizations,
      modifiers: mods.map((m) => ({
        modifierId: m.modifierId,
        quantity: m.quantity,
        priceDelta: m.priceDelta,
      })),
      notes: it.notes,
    });
  }

  const subtotal = round2(validatedItems.reduce((s, i) => s + i.lineTotal, 0));
  const fees =
    data.fulfillmentMethod === "DELIVERY" ? round2(restaurant.deliveryFee) : 0;
  const tax = round2(subtotal * restaurant.taxRate);

  // promotion validation & discount
  let discount = 0;
  let promotionId: string | null = null;
  let promotionCode: string | null = null;
  if (data.promotionCode?.trim()) {
    const { validatePromotion } = await import("@/lib/promotions");
    const customerKey = data.contactEmail || data.contactPhone;
    const v = await validatePromotion({
      restaurantId: restaurant.id,
      code: data.promotionCode,
      subtotal,
      customerKey,
      items: validatedItems.map((vi) => ({
        dishId: vi.dishId,
        categoryId: vi.categoryId,
        lineTotal: vi.lineTotal,
      })),
    });
    if (!v.ok) {
      return NextResponse.json(
        { error: v.reason ?? "Invalid promotion" },
        { status: 400 },
      );
    }
    discount = v.discount ?? 0;
    promotionId = v.promotion?.id ?? null;
    promotionCode = data.promotionCode.trim().toUpperCase();
  }
  const total = round2(Math.max(0, subtotal + fees + tax - discount));

  const requestedTime = data.requestedTime
    ? new Date(data.requestedTime)
    : null;

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          restaurantId: restaurant.id,
          source: data.source,
          status: data.source === "POS" ? "CONFIRMED" : "PENDING",
          tableId: data.tableId,
          fulfillmentMethod: data.fulfillmentMethod,
          paymentStatus: "UNPAID",
          contactName: data.contactName,
          contactPhone: data.contactPhone,
          contactEmail: data.contactEmail,
          deliveryAddress: data.deliveryAddress,
          requestedTime: requestedTime ?? undefined,
          subtotal,
          tax,
          fees,
          discount,
          promotionCode: promotionCode ?? undefined,
          promotionId: promotionId ?? undefined,
          total,
          notes: data.notes,
          idempotencyKey: data.idempotencyKey,
          items: {
            create: validatedItems.map((vi) => ({
              dishId: vi.dishId,
              quantity: vi.quantity,
              unitPrice: vi.unitPrice,
              lineTotal: vi.lineTotal,
              itemNameSnapshot: vi.itemNameSnapshot,
              customizations: vi.customizations,
              notes: vi.notes,
              modifiers: {
                create: vi.modifiers.map((m) => ({
                  modifierId: m.modifierId,
                  quantity: m.quantity,
                  priceDelta: m.priceDelta,
                })),
              },
            })),
          },
        },
        include: { items: true },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id,
          status: created.status,
          reason: "Order created",
        },
      });

      if (created.source === "CUSTOMER_WEB") {
        await tx.order.update({
          where: { id: created.id },
          data: { status: "CONFIRMED" },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: created.id,
            status: "CONFIRMED",
            reason: "Auto-confirmed (demo)",
          },
        });
      }
      if (created.tableId) {
        await tx.table.update({
          where: { id: created.tableId },
          data: { status: "OCCUPIED" },
        });
      }

      if (promotionId) {
        const promo = await tx.promotion.findUnique({
          where: { id: promotionId },
        });
        if (promo?.usageLimit != null) {
          const used = await tx.promotionUsage.count({
            where: { promotionId },
          });
          if (used >= promo.usageLimit) {
            throw new Error("Promotion usage limit reached");
          }
        }
        if (promo?.perCustomerLimit != null) {
          const customerKey = data.contactEmail || data.contactPhone;
          const used = await tx.promotionUsage.count({
            where: { promotionId, customerKey },
          });
          if (used >= promo.perCustomerLimit) {
            throw new Error("Promotion usage limit reached");
          }
        }
        await tx.promotionUsage.create({
          data: {
            promotionId,
            orderId: created.id,
            customerKey: data.contactEmail || data.contactPhone,
          },
        });
      }

      return created;
    });
  } catch (e: unknown) {
    const code = (e as { code?: string })?.code;
    if (code === "P2002") {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
      });
      if (existing) {
        return NextResponse.json({ order: existing }, { status: 200 });
      }
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 },
    );
  }

  // fetch access token
  const full = await prisma.order.findUnique({ where: { id: order!.id } });

  return NextResponse.json({ order: full }, { status: 201 });
}
