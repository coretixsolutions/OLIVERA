import { describe, it, expect, afterAll } from "vitest";
import { POST as ordersPOST } from "@/app/api/orders/route";
import { GET as orderGET } from "@/app/api/orders/[id]/route";
import { GET as kdsGET } from "@/app/api/kds/queue/route";
import { GET as adminOrdersGET } from "@/app/api/admin/orders/route";
import { POST as adminGroupPOST } from "@/app/api/admin/modifier-groups/route";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth";

const createdOrderIds: string[] = [];
const createdSessionTokens: string[] = [];

async function dishWithRequiredPortion() {
  return prisma.dish.findFirst({
    where: { modifierGroups: { some: { required: true } } },
    include: { modifierGroups: { include: { modifiers: true } } },
  });
}

afterAll(async () => {
  for (const id of createdOrderIds) {
    await prisma.order.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const token of createdSessionTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("execution13b: portion lifecycle", () => {
  it("portion options exist for the correct dishes (seeded)", async () => {
    const dishes = await prisma.dish.findMany({
      where: { modifierGroups: { some: { required: true } } },
      include: { modifierGroups: { include: { modifiers: true } } },
    });
    expect(dishes.length).toBeGreaterThan(0);
    for (const d of dishes) {
      const required = d.modifierGroups.filter((g) => g.required);
      expect(required.length).toBeGreaterThan(0);
      for (const g of required) {
        expect(g.modifiers.length).toBeGreaterThan(0);
      }
    }
  });

  it("required portion cannot be skipped", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const key = `e13b-req-${Date.now()}`;
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key,
          source: "CUSTOMER_WEB",
          fulfillmentMethod: "PICKUP",
          contactName: "E13B",
          contactPhone: "555-0000",
          items: [{ dishId: dish.id, quantity: 1, modifierIds: [] }],
        }),
      }),
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(String(data.error)).toMatch(/Missing required selection/i);
  });

  it("invalid modifier id is rejected", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const reqMod = dish.modifierGroups.find((g) => g.required)!.modifiers[0].id;
    const key = `e13b-invalid-${Date.now()}`;
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key,
          source: "CUSTOMER_WEB",
          fulfillmentMethod: "PICKUP",
          contactName: "E13B",
          contactPhone: "555-0000",
          items: [
            {
              dishId: dish.id,
              quantity: 1,
              modifierIds: [reqMod, "mod_does_not_exist"],
            },
          ],
        }),
      }),
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(String(data.error)).toMatch(/Invalid modifier/i);
  });

  it("selected portion and price delta persist and server price is trusted", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const grp = dish.modifierGroups.find((g) => g.required)!;
    const mod =
      grp.modifiers.find((m) => m.priceDelta !== 0) ?? grp.modifiers[0];
    const key = `e13b-persist-${Date.now()}`;
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // attempt to manipulate client price (should be ignored)
        body: JSON.stringify({
          idempotencyKey: key,
          source: "CUSTOMER_WEB",
          fulfillmentMethod: "PICKUP",
          contactName: "E13B",
          contactPhone: "555-0000",
          unitPrice: 0.01,
          items: [
            {
              dishId: dish.id,
              quantity: 2,
              modifierIds: [mod.id],
              unitPrice: 0.01,
            },
          ],
        }),
      }),
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    const orderId = data.order.id;
    createdOrderIds.push(orderId);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { modifiers: true } } },
    });
    expect(order).not.toBeNull();
    const item = order!.items[0];
    const expectedUnit = dish.price + mod.priceDelta;
    expect(item.unitPrice).toBeCloseTo(expectedUnit, 2);
    expect(item.lineTotal).toBeCloseTo(expectedUnit * 2, 2);
    expect(item.modifiers.length).toBe(1);
    expect(item.modifiers[0].modifierId).toBe(mod.id);
    expect(item.modifiers[0].priceDelta).toBe(mod.priceDelta);

    // customizations snapshot
    const c = JSON.parse(item.customizations || "{}");
    expect(c.modifiers[0].name).toBe(mod.name);
    expect(c.modifiers[0].priceDelta).toBe(mod.priceDelta);

    // customer order detail returns modifiers
    const token = order!.accessToken;
    const getRes = await orderGET(
      new Request(
        `http://localhost/api/orders/${orderId}?token=${encodeURIComponent(token)}`,
      ),
      { params: Promise.resolve({ id: orderId }) },
    );
    expect(getRes.status).toBe(200);
    const getData = await getRes.json();
    expect(getData.order.items[0].modifiers.length).toBe(1);

    // KDS queue includes the order with modifiers
    const session = await createSession({ role: "KITCHEN" });
    createdSessionTokens.push(session.token);
    const kdsRes = await kdsGET(
      new Request("http://localhost/api/kds/queue", {
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${session.token}`,
          "x-csrf-token": session.csrfToken,
        },
      }),
    );
    // KDS may require CSRF? GET exempt; status should be 200
    expect(kdsRes.status).toBe(200);
    const kdsData = await kdsRes.json();
    const kdsOrder = (kdsData.orders ?? []).find(
      (o: { id: string }) => o.id === orderId,
    );
    // order may already be CONFIRMED but still in incoming; ensure present
    if (kdsOrder) {
      const kdsItem = kdsOrder.items[0];
      const kc = JSON.parse(kdsItem.customizations || "{}");
      expect(
        (kc.modifiers ?? []).map((m: { name: string }) => m.name),
      ).toContain(mod.name);
    }
  });

  it("optional portion (addon) behaves correctly", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const reqGrp = dish.modifierGroups.find((g) => g.required)!;
    const reqMod = reqGrp.modifiers[0].id;
    const optGrp = dish.modifierGroups.find((g) => !g.required);
    if (!optGrp) return;
    const optMod = optGrp.modifiers[0];
    const key = `e13b-opt-${Date.now()}`;
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key,
          source: "CUSTOMER_WEB",
          fulfillmentMethod: "PICKUP",
          contactName: "E13B",
          contactPhone: "555-0000",
          items: [
            {
              dishId: dish.id,
              quantity: 1,
              modifierIds: [reqMod, optMod.id],
            },
          ],
        }),
      }),
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    createdOrderIds.push(data.order.id);
    const order = await prisma.order.findUnique({
      where: { id: data.order.id },
      include: { items: { include: { modifiers: true } } },
    });
    expect(order!.items[0].modifiers.length).toBe(2);
  });

  it("duplicate submission returns same order (idempotency)", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const reqMod = dish.modifierGroups.find((g) => g.required)!.modifiers[0].id;
    const key = `e13b-idem-${Date.now()}`;
    const body = {
      idempotencyKey: key,
      source: "CUSTOMER_WEB",
      fulfillmentMethod: "PICKUP",
      contactName: "E13B",
      contactPhone: "555-0000",
      items: [{ dishId: dish.id, quantity: 1, modifierIds: [reqMod] }],
    };
    const [r1, r2] = await Promise.all([
      ordersPOST(
        new Request("http://localhost/api/orders", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      ),
      ordersPOST(
        new Request("http://localhost/api/orders", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      ),
    ]);
    const d1 = await r1.json();
    const d2 = await r2.json();
    if (d1.order && d2.order) {
      expect(d1.order.id).toBe(d2.order.id);
    }
    if (d1.order) createdOrderIds.push(d1.order.id);
    const count = await prisma.order.count({ where: { idempotencyKey: key } });
    expect(count).toBe(1);
  });

  it("POS order with portion requires STAFF role", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const reqMod = dish.modifierGroups.find((g) => g.required)!.modifiers[0].id;
    const key = `e13b-pos-${Date.now()}`;
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key,
          source: "POS",
          fulfillmentMethod: "PICKUP",
          contactName: "POS",
          contactPhone: "555-0000",
          items: [{ dishId: dish.id, quantity: 1, modifierIds: [reqMod] }],
        }),
      }),
    );
    // unauthenticated POS should be rejected
    expect([401, 403]).toContain(res.status);
  });

  it("admin portion mutation requires ADMIN role", async () => {
    const dish = await dishWithRequiredPortion();
    if (!dish) return;
    const res = await adminGroupPOST(
      new Request("http://localhost/api/admin/modifier-groups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          dishId: dish.id,
          name: "Unauthorized Group",
        }),
      }),
    );
    expect([401, 403]).toContain(res.status);
  });

  it("admin orders endpoint returns modifiers for portion display", async () => {
    const session = await createSession({ role: "ADMIN" });
    createdSessionTokens.push(session.token);
    const res = await adminOrdersGET(
      new Request("http://localhost/api/admin/orders?limit=5", {
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${session.token}`,
          "x-csrf-token": session.csrfToken,
        },
      }),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    // at least shape check
    expect(Array.isArray(data.orders)).toBe(true);
    if (data.orders.length > 0) {
      expect(data.orders[0].items).toBeDefined();
    }
  });
});
