"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";

type DashboardData = {
  metrics: {
    totalOrders: number;
    todayOrders: number;
    completedOrders: number;
    activeOrders: number;
    revenue: number;
    avgOrderValue: number;
  };
  popularItems: { name: string; quantity: number }[];
  recentOrders: {
    id: string;
    source: string;
    status: string;
    total: number;
    placedAt: string;
  }[];
  typeBreakdown: { type: string; count: number }[];
  activity: {
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
  }[];
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard", {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <p className="text-text-secondary">Loading dashboard...</p>;
  if (!data) return <p className="text-text-secondary">No data.</p>;

  const { metrics } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Operational overview (demo data)."
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              {metrics.totalOrders}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Today&apos;s Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              {metrics.todayOrders}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Completed Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              {metrics.completedOrders}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Active Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              {metrics.activeOrders}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Revenue (Simulated)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              ${metrics.revenue.toFixed(2)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-text-secondary text-sm font-medium">
              Avg Order Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-2xl font-semibold">
              ${metrics.avgOrderValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Popular Items</CardTitle>
          </CardHeader>
          <CardContent>
            {data.popularItems.length === 0 ? (
              <p className="text-text-secondary text-sm">No data yet.</p>
            ) : (
              <ul className="space-y-2">
                {data.popularItems.map((p) => (
                  <li key={p.name} className="flex justify-between text-sm">
                    <span>{p.name}</span>
                    <span className="text-text-muted">{p.quantity}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Order Type Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {data.typeBreakdown.length === 0 ? (
              <p className="text-text-secondary text-sm">No data yet.</p>
            ) : (
              <ul className="space-y-2">
                {data.typeBreakdown.map((t) => (
                  <li key={t.type} className="flex justify-between text-sm">
                    <span>{t.type}</span>
                    <span className="text-text-muted">{t.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentOrders.length === 0 ? (
            <p className="text-text-secondary text-sm">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-secondary border-b text-left">
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-border border-b">
                      <td className="py-2 pr-4 font-mono text-xs">
                        {o.id.slice(0, 8)}
                      </td>
                      <td className="py-2 pr-4">{o.source}</td>
                      <td className="py-2 pr-4">{o.status}</td>
                      <td className="py-2 pr-4">${o.total.toFixed(2)}</td>
                      <td className="py-2 pr-4">
                        {new Date(o.placedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data.activity.length === 0 ? (
            <p className="text-text-secondary text-sm">No activity yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.activity.map((a) => (
                <li key={a.id} className="flex justify-between">
                  <span>
                    {a.action} · {a.entityType}
                  </span>
                  <span className="text-text-muted">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
