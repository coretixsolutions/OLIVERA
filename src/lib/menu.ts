import { prisma } from "@/lib/prisma";
import { isDishAvailableByStock } from "@/lib/inventory";

export type MenuCategory = Awaited<ReturnType<typeof getCategories>>[number];
export type MenuItem = Awaited<ReturnType<typeof getMenuItems>>[number];

export async function getCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getMenuItems(options?: {
  categorySlug?: string;
  search?: string;
  featuredOnly?: boolean;
}) {
  const { categorySlug, search, featuredOnly } = options ?? {};
  const dishes = await prisma.dish.findMany({
    where: {
      isAvailable: true,
      ...(featuredOnly ? { isFeatured: true } : {}),
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { description: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
      modifierGroups: {
        include: { modifiers: true },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
  });
  // filter by stock availability
  const result = [];
  for (const d of dishes) {
    if (await isDishAvailableByStock(d.id)) result.push(d);
  }
  return result;
}

export async function getMenuItemBySlug(slug: string) {
  return prisma.dish.findFirst({
    where: { slug },
    include: {
      category: true,
      modifierGroups: { include: { modifiers: true } },
    },
  });
}
