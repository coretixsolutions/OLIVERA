import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { KdsBoard } from "@/components/kitchen/kds-board";

export const metadata: Metadata = {
  title: "KDS — OLIVÉRA",
};

function KitchenQueueFallback() {
  return (
    <div className="mx-auto max-w-[1800px] px-4 py-4 sm:px-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-surface h-24 animate-pulse rounded-xl border"
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-surface/70 min-h-[16rem] animate-pulse rounded-xl border"
          />
        ))}
      </div>
    </div>
  );
}

async function KitchenOrders() {
  const orders = await prisma.order.findMany({
    where: {
      status: {
        in: ["PENDING", "CONFIRMED", "ACCEPTED", "PREPARING", "READY"],
      },
    },
    include: { items: { include: { modifiers: true } }, table: true },
    orderBy: { placedAt: "asc" },
  });
  return <KdsBoard initialOrders={orders as never} />;
}

export default function KitchenPage() {
  return (
    <Suspense fallback={<KitchenQueueFallback />}>
      <KitchenOrders />
    </Suspense>
  );
}
