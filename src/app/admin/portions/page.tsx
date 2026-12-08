"use client";
import { getCsrfToken } from "@/lib/csrf-client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Dish = { id: string; name: string };
type Modifier = {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  sortOrder: number;
};
type Group = {
  id: string;
  dishId: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  modifiers: Modifier[];
};

export default function AdminPortionsPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [dishId, setDishId] = useState("");
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [newMod, setNewMod] = useState<Record<string, string>>({});
  const [newPrice, setNewPrice] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const [editGroupName, setEditGroupName] = useState("");
  const [editingMod, setEditingMod] = useState<string | null>(null);
  const [editModName, setEditModName] = useState("");
  const [editModPrice, setEditModPrice] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/dishes?limit=100", {
          headers: { "x-csrf-token": getCsrfToken() },
          credentials: "include",
        });
        const data = await res.json();
        if (!cancelled) {
          setDishes(data.dishes ?? []);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setStatus({ kind: "error", text: "Failed to load dishes." });
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadGroups = async (id: string) => {
    if (!id) {
      setGroups([]);
      return;
    }
    setGroupsLoading(true);
    try {
      const res = await fetch(`/api/admin/modifier-groups?dishId=${id}`, {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      });
      const data = await res.json();
      setGroups(data.groups ?? []);
    } catch {
      setStatus({ kind: "error", text: "Failed to load portion groups." });
    } finally {
      setGroupsLoading(false);
    }
  };

  useEffect(() => {
    if (!dishId) return;
    (async () => {
      await loadGroups(dishId);
    })();
  }, [dishId]);

  const createGroup = async () => {
    if (!dishId || !groupName.trim()) return;
    setStatus(null);
    const res = await fetch("/api/admin/modifier-groups", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({
        dishId,
        name: groupName.trim(),
        required: true,
        minSelect: 1,
        maxSelect: 1,
        sortOrder: groups.length + 1,
      }),
    });
    if (res.ok) {
      setGroupName("");
      setStatus({ kind: "success", text: "Portion group created." });
      loadGroups(dishId);
    } else {
      const data = await res.json().catch(() => ({}));
      setStatus({
        kind: "error",
        text: data.error ?? "Failed to create group.",
      });
    }
  };

  const addModifier = async (groupId: string) => {
    const name = newMod[groupId]?.trim();
    if (!name) return;
    const price = Number(newPrice[groupId] || 0);
    if (!Number.isFinite(price)) {
      setStatus({ kind: "error", text: "Invalid price." });
      return;
    }
    setStatus(null);
    const res = await fetch("/api/admin/modifiers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({
        groupId,
        name,
        priceDelta: price,
        isAvailable: true,
        sortOrder:
          (groups.find((g) => g.id === groupId)?.modifiers.length ?? 0) + 1,
      }),
    });
    if (res.ok) {
      setNewMod((p) => ({ ...p, [groupId]: "" }));
      setNewPrice((p) => ({ ...p, [groupId]: "" }));
      setStatus({ kind: "success", text: "Option added." });
      loadGroups(dishId);
    } else {
      const data = await res.json().catch(() => ({}));
      setStatus({ kind: "error", text: data.error ?? "Failed to add option." });
    }
  };

  const toggleMod = async (m: Modifier) => {
    setStatus(null);
    await fetch(`/api/admin/modifiers/${m.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({ isAvailable: !m.isAvailable }),
    });
    setStatus({
      kind: "success",
      text: `Option ${m.isAvailable ? "disabled" : "enabled"}.`,
    });
    loadGroups(dishId);
  };

  const saveGroup = async (id: string) => {
    if (!editGroupName.trim()) return;
    setStatus(null);
    const res = await fetch(`/api/admin/modifier-groups/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({ name: editGroupName.trim() }),
    });
    if (res.ok) {
      setEditingGroup(null);
      setStatus({ kind: "success", text: "Group updated." });
      loadGroups(dishId);
    } else {
      const data = await res.json().catch(() => ({}));
      setStatus({
        kind: "error",
        text: data.error ?? "Failed to update group.",
      });
    }
  };

  const saveMod = async (m: Modifier) => {
    const name = editModName.trim();
    const price = Number(editModPrice);
    if (!name) return;
    if (!Number.isFinite(price)) {
      setStatus({ kind: "error", text: "Invalid price." });
      return;
    }
    setStatus(null);
    const res = await fetch(`/api/admin/modifiers/${m.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({ name, priceDelta: price }),
    });
    if (res.ok) {
      setEditingMod(null);
      setStatus({ kind: "success", text: "Option updated." });
      loadGroups(dishId);
    } else {
      const data = await res.json().catch(() => ({}));
      setStatus({
        kind: "error",
        text: data.error ?? "Failed to update option.",
      });
    }
  };

  const deleteGroup = async (id: string) => {
    if (!confirm("Delete this portion group and all options?")) return;
    setStatus(null);
    await fetch(`/api/admin/modifier-groups/${id}`, {
      method: "DELETE",
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    });
    setStatus({ kind: "success", text: "Group deleted." });
    loadGroups(dishId);
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portion Management"
        description="Manage portion/size options for dishes (demo)."
      />
      {status ? (
        <p
          className={
            status.kind === "success"
              ? "text-success text-sm"
              : "text-error text-sm"
          }
          role="status"
        >
          {status.text}
        </p>
      ) : null}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <Select value={dishId} onChange={(e) => setDishId(e.target.value)}>
            <option value="">Select dish</option>
            {dishes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>

          {dishId && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="New portion group name (e.g. Portion)"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
                <Button size="sm" onClick={createGroup}>
                  Add Group
                </Button>
              </div>

              {groupsLoading ? (
                <p className="text-text-secondary text-sm">Loading groups...</p>
              ) : groups.length === 0 ? (
                <EmptyState title="No portion groups for this dish" />
              ) : (
                groups.map((g) => (
                  <Card key={g.id}>
                    <CardContent className="space-y-3 pt-4">
                      <div className="flex items-center justify-between gap-2">
                        {editingGroup === g.id ? (
                          <div className="flex flex-1 gap-2">
                            <Input
                              value={editGroupName}
                              onChange={(e) => setEditGroupName(e.target.value)}
                            />
                            <Button size="sm" onClick={() => saveGroup(g.id)}>
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingGroup(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <p className="font-medium">
                            {g.name}{" "}
                            <span className="text-text-secondary text-xs">
                              (required: {g.required ? "yes" : "no"})
                            </span>
                          </p>
                        )}
                        {editingGroup !== g.id ? (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingGroup(g.id);
                                setEditGroupName(g.name);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteGroup(g.id)}
                            >
                              Delete Group
                            </Button>
                          </div>
                        ) : null}
                      </div>
                      <ul className="space-y-1 text-sm">
                        {g.modifiers.map((m) => (
                          <li
                            key={m.id}
                            className="flex items-center justify-between gap-2"
                          >
                            {editingMod === m.id ? (
                              <div className="flex flex-1 gap-2">
                                <Input
                                  value={editModName}
                                  onChange={(e) =>
                                    setEditModName(e.target.value)
                                  }
                                />
                                <Input
                                  type="number"
                                  step="0.01"
                                  className="w-28"
                                  value={editModPrice}
                                  onChange={(e) =>
                                    setEditModPrice(e.target.value)
                                  }
                                />
                                <Button size="sm" onClick={() => saveMod(m)}>
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingMod(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <>
                                <span>
                                  {m.name}{" "}
                                  {m.priceDelta !== 0
                                    ? `(+${m.priceDelta.toFixed(2)})`
                                    : ""}
                                </span>
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditingMod(m.id);
                                      setEditModName(m.name);
                                      setEditModPrice(String(m.priceDelta));
                                    }}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => toggleMod(m)}
                                  >
                                    {m.isAvailable ? "Disable" : "Enable"}
                                  </Button>
                                </div>
                              </>
                            )}
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Option name"
                          value={newMod[g.id] ?? ""}
                          onChange={(e) =>
                            setNewMod((p) => ({
                              ...p,
                              [g.id]: e.target.value,
                            }))
                          }
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Price delta"
                          className="w-28"
                          value={newPrice[g.id] ?? ""}
                          onChange={(e) =>
                            setNewPrice((p) => ({
                              ...p,
                              [g.id]: e.target.value,
                            }))
                          }
                        />
                        <Button size="sm" onClick={() => addModifier(g.id)}>
                          Add Option
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
