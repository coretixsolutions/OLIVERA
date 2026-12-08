"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const reports = [
  ["sales-summary", "Sales Summary"],
  ["daily-sales", "Daily Sales"],
  ["monthly-sales", "Monthly Sales"],
  ["order-status", "Order Status"],
  ["menu-items", "Menu Item Performance"],
  ["categories", "Category Performance"],
  ["peak-hours", "Peak Hours"],
  ["payments", "Payment Summary"],
  ["channels", "Sales by Channel"],
  ["inventory", "Inventory Summary"],
  ["stock-movements", "Stock Movements"],
  ["waste", "Waste & Damaged"],
  ["low-stock", "Low Stock"],
  ["purchase-orders", "Purchase Orders"],
  ["customers", "Customer Trends"],
];

const ranges = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["last7", "Last 7 days"],
  ["last30", "Last 30 days"],
  ["thisMonth", "This month"],
  ["prevMonth", "Previous month"],
  ["custom", "Custom"],
];

export default function AdminReportsPage() {
  const [report, setReport] = useState("sales-summary");
  const [range, setRange] = useState("last7");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<{
    title: string;
    columns: string[];
    rows: (string | number)[][];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ name: report, range });
    if (range === "custom" && from) params.set("from", from);
    if (range === "custom" && to) params.set("to", to);
    fetch(`/api/admin/reports?${params.toString()}`, {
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
  }, [report, range]);

  const exportCsv = () => {
    const params = new URLSearchParams({ name: report, range, format: "csv" });
    if (range === "custom" && from) params.set("from", from);
    if (range === "custom" && to) params.set("to", to);
    window.open(`/api/admin/reports?${params.toString()}`, "_blank");
  };

  const exportPdf = () => {
    const params = new URLSearchParams({ name: report, range, format: "pdf" });
    if (range === "custom" && from) params.set("from", from);
    if (range === "custom" && to) params.set("to", to);
    window.open(`/api/admin/reports?${params.toString()}`, "_blank");
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Data-driven reports (demo)." />

      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-6">
          <Select value={report} onChange={(e) => setReport(e.target.value)}>
            {reports.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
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
            </>
          )}
          <Button size="sm" onClick={load}>
            Refresh
          </Button>
          <Button size="sm" variant="secondary" onClick={exportCsv}>
            Export CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={exportPdf}>
            Export PDF
          </Button>
        </CardContent>
      </Card>

      {data && (
        <Card>
          <CardHeader>
            <CardTitle>{data.title}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.rows.length === 0 ? (
              <p className="text-text-secondary text-sm">
                No data for this range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-text-secondary border-b text-left">
                      {data.columns.map((c) => (
                        <th key={c} className="py-2 pr-4">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row, i) => (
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
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
