import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { getCategories, getMenuItems } from "@/lib/menu";

export const metadata = {
  title: "Menu — OLIVÉRA",
  description:
    "Explore the fictional OLIVÉRA menu: starters, mains, pasta, desserts, beverages and chef's specials.",
};

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Menu"
        description="A seasonal, fictional demonstration menu."
      />
      <div className="mt-8">
        <Suspense
          fallback={
            <div className="text-text-secondary text-sm">Loading menu…</div>
          }
        >
          <MenuData />
        </Suspense>
      </div>
    </div>
  );
}

async function MenuData() {
  try {
    const [categories, items] = await Promise.all([
      getCategories(),
      getMenuItems(),
    ]);
    return <MenuBrowser categories={categories} items={items} />;
  } catch {
    return (
      <div className="text-text-secondary text-sm">
        Menu is temporarily unavailable.
      </div>
    );
  }
}
