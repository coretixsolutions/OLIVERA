"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type TrendPoint = { date: string; revenue: number; orders: number };
type StatusRow = { status: string; count: number; value: number };
type ChannelRow = { source: string; orders: number; revenue: number };
type TopItem = { name: string; quantity: number; revenue: number };
type CategoryRow = {
  category: string;
  orders: number;
  quantity: number;
  revenue: number;
};
type HourRow = { hour: number; orders: number; revenue: number };
type DayRow = { day: string; orders: number; revenue: number };
type PaymentRow = { method: string; count: number; amount: number };
type CustomerRow = { name: string; orders: number; revenue: number };
type Analytics = {
  summary: {
    grossSales: number;
    netSales: number;
    totalOrders: number;
    averageOrderValue: number;
    completedOrders: number;
    cancelledOrders: number;
    pendingOrders: number;
    refunds: number;
  };
  trend: TrendPoint[];
  statusBreakdown: StatusRow[];
  channels: ChannelRow[];
  topItems: TopItem[];
  categories: CategoryRow[];
  hourly: HourRow[];
  days: DayRow[];
  payments: PaymentRow[];
  inventory: {
    totalIngredients: number;
    stockValue: number;
    lowStock: number;
    outOfStock: number;
    consumptionQty: number;
    wasteQty: number;
  };
  pos: { total: number };
  customers: CustomerRow[];
};

const ranges = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["last7", "Last 7 days"],
  ["last30", "Last 30 days"],
  ["thisMonth", "This month"],
  ["prevMonth", "Previous month"],
  ["custom", "Custom"],
];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [range, setRange] = useState("last7");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === "custom" && from) params.set("from", from);
    if (range === "custom" && to) params.set("to", to);
    fetch(`/api/admin/analytics?${params.toString()}`, {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  if (loading) return <p className="text-text-secondary">Loading...</p>;
  if (!data) return <p className="text-text-secondary">No data</p>;

  const s = data.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Business metrics (demo, UTC)."
      />

      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-6">
          <Select value={range} onChange={(e) => setRange(e.target.value)}>
            {ranges.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          {range === "custom" && (
            <>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
              <Button size="sm" onClick={load}>
                Apply
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Gross Sales" value={`$${s.grossSales.toFixed(2)}`} />
        <Kpi
          title="Net Sales (Completed)"
          value={`$${s.netSales.toFixed(2)}`}
        />
        <Kpi title="Orders" value={String(s.totalOrders)} />
        <Kpi
          title="AOV (Completed)"
          value={`$${s.averageOrderValue.toFixed(2)}`}
        />
        <Kpi title="Completed" value={String(s.completedOrders)} />
        <Kpi title="Cancelled" value={String(s.cancelledOrders)} />
        <Kpi title="Pending" value={String(s.pendingOrders)} />
        <Kpi title="Refunds" value={`$${s.refunds.toFixed(2)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={data.trend} x="date" y="revenue" label="$" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Orders by Day</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={data.trend} x="date" y="orders" label="" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Status", "Count", "Value"]}
              rows={data.statusBreakdown.map((r) => [
                r.status,
                r.count,
                `$${r.value.toFixed(2)}`,
              ])}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Sales by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Channel", "Orders", "Revenue"]}
              rows={data.channels.map((r) => [
                r.source,
                r.orders,
                `$${r.revenue.toFixed(2)}`,
              ])}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Menu Items</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Item", "Qty", "Revenue"]}
              rows={data.topItems.map((r) => [
                r.name,
                r.quantity,
                `$${r.revenue.toFixed(2)}`,
              ])}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Category Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Category", "Orders", "Revenue"]}
              rows={data.categories.map((r) => [
                r.category,
                r.orders,
                `$${r.revenue.toFixed(2)}`,
              ])}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Hourly Distribution (UTC)</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={data.hourly} x="hour" y="orders" label="" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Day of Week</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={data.days} x="day" y="revenue" label="$" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Method", "Count", "Amount"]}
              rows={data.payments.map((r) => [
                r.method,
                r.count,
                `$${r.amount.toFixed(2)}`,
              ])}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Inventory Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={["Metric", "Value"]}
              rows={[
                ["Ingredients", data.inventory.totalIngredients],
                ["Stock value", `$${data.inventory.stockValue.toFixed(2)}`],
                ["Low stock", data.inventory.lowStock],
                ["Out of stock", data.inventory.outOfStock],
                ["Consumption qty", data.inventory.consumptionQty],
                ["Waste qty", data.inventory.wasteQty],
                ["PO total", data.pos.total],
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer Trends (demo)</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={["Customer", "Orders", "Revenue"]}
            rows={data.customers.map((r) => [
              r.name,
              r.orders,
              `$${r.revenue.toFixed(2)}`,
            ])}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-text-secondary text-sm font-medium">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function SimpleBarChart({
  data,
  x,
  y,
  label,
}: {
  data: Record<string, unknown>[];
  x: string;
  y: string;
  label: string;
}) {
  if (!data || data.length === 0)
    return <p className="text-text-secondary text-sm">No data</p>;
  const max = Math.max(...data.map((d) => Number(d[y]) || 0), 1);
  return (
    <div className="space-y-2">
      {data.map((d, i) => {
        const val = Number(d[y]) || 0;
        const w = (val / max) * 100;
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <div className="text-text-secondary w-20 shrink-0 truncate">
              {String(d[x])}
            </div>
            <div className="bg-surface-subtle flex-1 rounded">
              <div
                className="h-4 rounded bg-[#18181B]"
                style={{ width: `${w}%` }}
              />
            </div>
            <div className="w-16 text-right">
              {label}
              {typeof val === "number" && label === "$" ? val.toFixed(2) : val}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: (string | number)[][];
}) {
  if (!rows || rows.length === 0)
    return <p className="text-text-secondary text-sm">No data</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-text-secondary border-b text-left">
            {columns.map((c) => (
              <th key={c} className="py-2 pr-4">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-border border-b">
              {row.map((cell, j) => (
                <td key={j} className="py-2 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
