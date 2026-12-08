import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMenuItemBySlug } from "@/lib/menu";
import { parseJsonArray } from "@/lib/utils";
import { AddToCartPanel } from "@/components/menu/add-to-cart-panel";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getMenuItemBySlug(slug);
  if (!item) return { title: "Menu Item — OLIVÉRA" };
  return {
    title: `${item.name} — OLIVÉRA`,
    description: item.description,
  };
}

export default async function MenuItemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getMenuItemBySlug(slug);
  if (!item) notFound();

  const dietary = parseJsonArray(item.dietaryTags);
  const allergens = parseJsonArray(item.allergens);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader title={item.name} description={item.category.name} />
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="border-border bg-brand-background relative aspect-[4/3] overflow-hidden rounded-xl border">
          <Image
            src={item.imageUrl ?? "/images/main.jpg"}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
          />
        </div>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-text-primary text-2xl font-semibold">
              ${item.price.toFixed(2)}
            </span>
            <Badge variant={item.isAvailable ? "success" : "error"}>
              {item.isAvailable ? "Available" : "Unavailable"}
            </Badge>
          </div>
          <p className="text-text-secondary">{item.description}</p>
          <div className="space-y-2">
            <h3 className="text-text-primary text-sm font-semibold">Dietary</h3>
            <div className="flex flex-wrap gap-1.5">
              {dietary.length ? (
                dietary.map((d) => (
                  <Badge key={d} variant="secondary">
                    {d}
                  </Badge>
                ))
              ) : (
                <span className="text-text-muted text-sm">None specified</span>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-text-primary text-sm font-semibold">
              Allergens
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {allergens.length ? (
                allergens.map((a) => (
                  <Badge key={a} variant="outline">
                    {a}
                  </Badge>
                ))
              ) : (
                <span className="text-text-muted text-sm">None listed</span>
              )}
            </div>
          </div>
          {item.calories || item.prepTimeMinutes ? (
            <div className="border-border bg-surface grid grid-cols-2 gap-4 rounded-md border p-4 text-sm">
              {item.calories ? (
                <div>
                  <p className="text-text-muted">Calories</p>
                  <p className="text-text-primary font-medium">
                    {item.calories}
                  </p>
                </div>
              ) : null}
              {item.prepTimeMinutes ? (
                <div>
                  <p className="text-text-muted">Prep time</p>
                  <p className="text-text-primary font-medium">
                    {item.prepTimeMinutes} min
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
          {item.modifierGroups.length ? (
            <div className="space-y-3">
              <h3 className="text-text-primary text-sm font-semibold">
                Available add-ons
              </h3>
              {item.modifierGroups.map((g) => (
                <div key={g.id} className="space-y-1">
                  <p className="text-text-secondary text-sm font-medium">
                    {g.name}
                  </p>
                  <ul className="text-text-muted text-sm">
                    {g.modifiers.map((m) => (
                      <li key={m.id}>
                        {m.name}{" "}
                        {m.priceDelta !== 0
                          ? `(+${m.priceDelta.toFixed(2)})`
                          : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
          <AddToCartPanel
            dish={{
              id: item.id,
              slug: item.slug,
              name: item.name,
              price: item.price,
              imageUrl: item.imageUrl,
              isAvailable: item.isAvailable,
            }}
            groups={item.modifierGroups}
          />
          <div className="flex gap-3">
            <Link href="/menu">
              <Button variant="secondary">Back to menu</Button>
            </Link>
          </div>
          <p className="text-text-muted text-xs">
            This is a fictional demonstration menu. Prices and availability are
            demo data.
          </p>
        </div>
      </div>
    </div>
  );
}
