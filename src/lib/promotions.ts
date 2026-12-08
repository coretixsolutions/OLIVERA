import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/order";
import type { Promotion } from "@/generated/prisma/client";

export type PromotionValidationResult = {
  ok: boolean;
  reason?: string;
  promotion?: Promotion | null;
  discount?: number;
};

export async function findPromotionByCode(restaurantId: string, code: string) {
  return prisma.promotion.findFirst({
    where: { restaurantId, code: code.trim().toUpperCase() },
  });
}

export function isPromotionActive(promo: Promotion, now = new Date()) {
  if (!promo || !promo.isActive) return false;
  if (new Date(promo.startsAt) > now) return false;
  if (new Date(promo.endsAt) < now) return false;
  return true;
}

export function eligibleItemsDiscountBase(
  promo: Promotion,
  items: { dishId: string; categoryId?: string; lineTotal: number }[],
) {
  const dishIds: string[] = JSON.parse(promo.eligibleDishIds || "[]");
  const catIds: string[] = JSON.parse(promo.eligibleCategoryIds || "[]");
  const hasDishFilter = dishIds.length > 0;
  const hasCatFilter = catIds.length > 0;
  if (!hasDishFilter && !hasCatFilter) {
    return items.reduce((s, i) => s + i.lineTotal, 0);
  }
  return items.reduce((s, i) => {
    // if both filters present, require both? Use OR of specified filters
    const ok =
      (hasDishFilter && dishIds.includes(i.dishId)) ||
      (hasCatFilter && catIds.includes(i.categoryId ?? ""));
    return ok ? s + i.lineTotal : s;
  }, 0);
}

export function calculateDiscount(promo: Promotion, baseAmount: number) {
  if (promo.type === "PERCENT") {
    return round2((baseAmount * promo.value) / 100);
  }
  // AMOUNT
  return round2(Math.min(promo.value, baseAmount));
}

export async function validatePromotion(input: {
  restaurantId: string;
  code: string;
  subtotal: number;
  customerKey?: string;
  items: { dishId: string; categoryId?: string; lineTotal: number }[];
  now?: Date;
}): Promise<PromotionValidationResult> {
  const promo = await findPromotionByCode(input.restaurantId, input.code);
  if (!promo) return { ok: false, reason: "Promotion code not found" };
  if (!isPromotionActive(promo, input.now)) {
    return { ok: false, reason: "Promotion is not active or expired" };
  }
  if (input.subtotal < (promo.minOrderValue ?? 0)) {
    return {
      ok: false,
      reason: `Minimum order value ${promo.minOrderValue} required`,
    };
  }
  // usage limit
  if (promo.usageLimit != null) {
    const used = await prisma.promotionUsage.count({
      where: { promotionId: promo.id },
    });
    if (used >= promo.usageLimit) {
      return { ok: false, reason: "Promotion usage limit reached" };
    }
  }
  // per-customer limit
  if (promo.perCustomerLimit != null && input.customerKey) {
    const used = await prisma.promotionUsage.count({
      where: { promotionId: promo.id, customerKey: input.customerKey },
    });
    if (used >= promo.perCustomerLimit) {
      return { ok: false, reason: "You have already used this promotion" };
    }
  }
  const base = eligibleItemsDiscountBase(promo, input.items);
  if (base <= 0) {
    return { ok: false, reason: "No eligible items in cart" };
  }
  const discount = calculateDiscount(promo, base);
  if (discount <= 0) {
    return { ok: false, reason: "Discount calculates to zero" };
  }
  return { ok: true, promotion: promo, discount };
}

export async function recordPromotionUsage(input: {
  promotionId: string;
  orderId?: string;
  customerKey?: string;
  customerId?: string;
}) {
  await prisma.promotionUsage.create({
    data: {
      promotionId: input.promotionId,
      orderId: input.orderId,
      customerId: input.customerId,
      customerKey: input.customerKey,
    },
  });
}
