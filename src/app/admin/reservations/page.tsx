"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";

type Res = {
  id: string;
  name: string;
  email: string;
  phone: string;
  requestedDate: string;
  requestedTime: string;
  partySize: number;
  specialRequests?: string | null;
  status: string;
  internalNotes?: string | null;
};

export default function AdminReservationsPage() {
  const [items, setItems] = useState<Res[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Res | null>(null);
  const [notes, setNotes] = useState("");

  const load = () => {
    const params = new URLSearchParams({ status, q });
    fetch(`/api/admin/reservations?${params.toString()}`, {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setItems(data.reservations ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const update = async (id: string, newStatus: string) => {
    await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify({
        status: newStatus,
        internalNotes: notes || undefined,
      }),
      credentials: "include",
    });
    setSelected(null);
    setNotes("");
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reservations"
        description="Manage reservation enquiries (demo)."
      />
      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-6">
          <Input
            placeholder="Search name/email/phone"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            {["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            Search
          </Button>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-text-secondary">Loading...</p>
      ) : items.length === 0 ? (
        <EmptyState title="No reservations" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Party</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="border-border border-b">
                    <td className="py-2 pr-4">{r.name}</td>
                    <td className="py-2 pr-4">
                      {new Date(r.requestedDate).toLocaleDateString()}
                    </td>
                    <td className="py-2 pr-4">{r.requestedTime}</td>
                    <td className="py-2 pr-4">{r.partySize}</td>
                    <td className="py-2 pr-4">{r.status}</td>
                    <td className="py-2 pr-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSelected(r);
                          setNotes(r.internalNotes ?? "");
                        }}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-surface max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-text-primary text-lg font-semibold">
                {selected.name}
              </h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
            </div>
            <div className="space-y-2 text-sm">
              <p>Email: {selected.email}</p>
              <p>Phone: {selected.phone}</p>
              <p>Party: {selected.partySize}</p>
              <p>Requests: {selected.specialRequests ?? "—"}</p>
              <Textarea
                placeholder="Internal notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 pt-2">
                {["CONFIRMED", "CANCELLED", "COMPLETED"].map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant="secondary"
                    onClick={() => update(selected.id, s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
