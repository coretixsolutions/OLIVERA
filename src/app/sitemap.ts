import type { MetadataRoute } from "next";
import { getMenuItems } from "@/lib/menu";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://olivera.demo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await getMenuItems();
  const staticRoutes = [
    "",
    "/menu",
    "/about",
    "/offers",
    "/reservations",
    "/contact",
    "/order",
  ].map((path) => ({
    url: `${baseUrl}${path || "/"}`,
    lastModified: new Date(),
  }));
  const itemRoutes = items.map((item) => ({
    url: `${baseUrl}/menu/${item.slug}`,
    lastModified: new Date(),
  }));
  return [...staticRoutes, ...itemRoutes];
}
