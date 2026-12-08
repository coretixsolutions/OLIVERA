import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default async function OffersPage() {
  await connection();
  const now = new Date();
  let promos: Awaited<ReturnType<typeof prisma.promotion.findMany>> = [];
  try {
    promos = await prisma.promotion.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
      },
      orderBy: { startsAt: "desc" },
    });
  } catch {
    promos = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Offers & Promotions"
        description="Current promotions and seasonal offers (demo)."
      />
      <div className="mt-8">
        {promos.length === 0 ? (
          <EmptyState
            title="No active offers"
            description="Promotions will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {promos.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle>{p.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {p.description && (
                    <p className="text-text-secondary text-sm">
                      {p.description}
                    </p>
                  )}
                  <p className="text-text-primary mt-2 text-lg font-semibold">
                    {p.type === "PERCENT"
                      ? `${p.value}% off`
                      : `$${p.value} off`}
                  </p>
                  {p.code && (
                    <p className="text-text-muted text-xs">Code: {p.code}</p>
                  )}
                  {p.minOrderValue > 0 && (
                    <p className="text-text-muted text-xs">
                      Min order: ${p.minOrderValue}
                    </p>
                  )}
                  <p className="text-text-muted text-xs">
                    Valid until {new Date(p.endsAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
