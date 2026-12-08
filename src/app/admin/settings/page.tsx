"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Settings = {
  name: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  taxRate: number;
  deliveryFee: number;
  currency: string;
  openingHours: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  prepTimeMinutes: number;
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Partial<Settings>>({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/settings", {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setSettings(data.settings);
        setForm(data.settings ?? {});
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify(form),
      credentials: "include",
    });
    if (!res.ok) alert((await res.json()).error ?? "Failed");
    else load();
    setSaving(false);
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;
  if (!settings) return <EmptyState title="No settings" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Restaurant configuration (demo)."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
            <Input
              placeholder="Restaurant name"
              value={form.name ?? ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              placeholder="Address"
              value={form.address ?? ""}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <Input
              placeholder="Phone"
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              placeholder="Email"
              value={form.email ?? ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              placeholder="Timezone"
              value={form.timezone ?? ""}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Tax rate"
              value={form.taxRate ?? ""}
              onChange={(e) =>
                setForm({ ...form, taxRate: Number(e.target.value) })
              }
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Delivery fee"
              value={form.deliveryFee ?? ""}
              onChange={(e) =>
                setForm({ ...form, deliveryFee: Number(e.target.value) })
              }
            />
            <Input
              placeholder="Currency"
              value={form.currency ?? ""}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Prep time (min)"
              value={form.prepTimeMinutes ?? ""}
              onChange={(e) =>
                setForm({ ...form, prepTimeMinutes: Number(e.target.value) })
              }
            />
            <Input
              placeholder="Opening hours (JSON)"
              value={form.openingHours ?? ""}
              onChange={(e) =>
                setForm({ ...form, openingHours: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.pickupEnabled}
                onChange={(e) =>
                  setForm({ ...form, pickupEnabled: e.target.checked })
                }
              />{" "}
              Pickup enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.deliveryEnabled}
                onChange={(e) =>
                  setForm({ ...form, deliveryEnabled: e.target.checked })
                }
              />{" "}
              Delivery enabled
            </label>
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
