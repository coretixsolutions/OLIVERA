import { Suspense } from "react";
import type { Metadata } from "next";
import { getCategories, getMenuItems } from "@/lib/menu";
import { PosWorkspace } from "@/components/pos/pos-workspace";

export const metadata: Metadata = {
  title: "POS — OLIVÉRA",
};

function PosFallback() {
  return (
    <div className="bg-surface-subtle flex min-h-screen items-center justify-center">
      <div className="bg-border h-10 w-10 animate-pulse rounded-full" />
    </div>
  );
}

async function PosData() {
  const [categories, items] = await Promise.all([
    getCategories(),
    getMenuItems(),
  ]);
  return (
    <div className="bg-surface-subtle min-h-screen">
      <PosWorkspace categories={categories} items={items} />
    </div>
  );
}

export default function PosPage() {
  return (
    <Suspense fallback={<PosFallback />}>
      <PosData />
    </Suspense>
  );
}
