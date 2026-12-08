import { describe, it, expect, afterAll } from "vitest";
import { POST as ordersPOST } from "@/app/api/orders/route";
import { PATCH as orderStatusPATCH } from "@/app/api/orders/[id]/status/route";

import { POST as poReceivePOST } from "@/app/api/admin/purchase-orders/[id]/receive/route";
import { PATCH as transferPATCH } from "@/app/api/admin/stock-transfers/[id]/route";
import { POST as transferPOST } from "@/app/api/admin/stock-transfers/route";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  hashToken,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
} from "@/lib/auth";

const createdOrderIds: string[] = [];
const createdPoIds: string[] = [];
const createdTransferIds: string[] = [];
const createdSupplierIds: string[] = [];
const createdIngredientIds: string[] = [];
const createdSessionTokens: string[] = [];

async function makeAdminSession() {
  const s = await createSession({ role: "ADMIN" });
  createdSessionTokens.push(s.token);
  return s;
}

async function makeAdmin() {
  const s = await createSession({ role: "ADMIN" });
  createdSessionTokens.push(s.token);
  return { token: s.token, csrf: s.csrfToken };
}

function adminReq(
  url: string,
  method: string,
  cookie: string,
  csrf: string,
  body?: unknown,
) {
  return new Request(`http://localhost/api${url}`, {
    method,
    headers: {
      cookie: `${SESSION_COOKIE_NAME}=${cookie}; ${CSRF_COOKIE_NAME}=${csrf}`,
      "x-csrf-token": csrf,
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

afterAll(async () => {
  for (const id of createdOrderIds) {
    await prisma.order.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const id of createdTransferIds) {
    await prisma.stockTransfer.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const id of createdPoIds) {
    await prisma.purchaseOrder.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const id of createdSupplierIds) {
    await prisma.supplier.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const id of createdIngredientIds) {
    await prisma.ingredient.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const token of createdSessionTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("execution10: PO receipt integrity", () => {
  it("partial receipt updates status and stock; over-receipt rejected", async () => {
    const { token, csrf } = await makeAdmin();
    const ing = await prisma.ingredient.create({
      data: {
        restaurantId: "rest_olivera_demo",
        name: "Exec10 Ing",
        sku: `exec10-${Date.now()}`,
        unit: "kg",
        quantityOnHand: 0,
      },
    });
    createdIngredientIds.push(ing.id);
    const supplier = await prisma.supplier.create({
      data: { restaurantId: "rest_olivera_demo", name: "Exec10 Sup" },
    });
    createdSupplierIds.push(supplier.id);
    const po = await prisma.purchaseOrder.create({
      data: {
        restaurantId: "rest_olivera_demo",
        supplierId: supplier.id,
        status: "SUBMITTED",
        items: {
          create: [
            { ingredientId: ing.id, quantity: 10, unitCost: 1, receivedQty: 0 },
          ],
        },
      },
      include: { items: true },
    });
    createdPoIds.push(po.id);
    const itemId = po.items[0].id;

    const res = await poReceivePOST(
      adminReq(`/admin/purchase-orders/${po.id}/receive`, "POST", token, csrf, {
        items: [{ itemId, receivedQty: 4, damagedQty: 1 }],
      }),
      { params: Promise.resolve({ id: po.id }) },
    );
    expect(res.status).toBe(200);

    const updatedPo = await prisma.purchaseOrder.findUnique({
      where: { id: po.id },
      include: { items: true },
    });
    expect(updatedPo?.status).toBe("PARTIAL");
    expect(updatedPo?.items[0].receivedQty).toBe(4);

    const ingAfter = await prisma.ingredient.findUnique({
      where: { id: ing.id },
    });
    expect(ingAfter?.quantityOnHand).toBe(4);

    // over-receipt
    const res2 = await poReceivePOST(
      adminReq(`/admin/purchase-orders/${po.id}/receive`, "POST", token, csrf, {
        items: [{ itemId, receivedQty: 10 }],
      }),
      { params: Promise.resolve({ id: po.id }) },
    );
    expect(res2.status).toBe(400);
  });

  it("concurrent receipts cannot exceed outstanding quantity", async () => {
    const { token, csrf } = await makeAdmin();
    const ing = await prisma.ingredient.create({
      data: {
        restaurantId: "rest_olivera_demo",
        name: "Exec10 Conc Ing",
        sku: `exec10c-${Date.now()}`,
        unit: "kg",
        quantityOnHand: 0,
      },
    });
    createdIngredientIds.push(ing.id);
    const supplier = await prisma.supplier.create({
      data: { restaurantId: "rest_olivera_demo", name: "Exec10 Conc Sup" },
    });
    createdSupplierIds.push(supplier.id);
    const po = await prisma.purchaseOrder.create({
      data: {
        restaurantId: "rest_olivera_demo",
        supplierId: supplier.id,
        status: "SUBMITTED",
        items: {
          create: [
            { ingredientId: ing.id, quantity: 10, unitCost: 1, receivedQty: 0 },
          ],
        },
      },
      include: { items: true },
    });
    createdPoIds.push(po.id);
    const itemId = po.items[0].id;

    const [r1, r2] = await Promise.all([
      poReceivePOST(
        adminReq(
          `/admin/purchase-orders/${po.id}/receive`,
          "POST",
          token,
          csrf,
          {
            items: [{ itemId, receivedQty: 6 }],
          },
        ),
        { params: Promise.resolve({ id: po.id }) },
      ),
      poReceivePOST(
        adminReq(
          `/admin/purchase-orders/${po.id}/receive`,
          "POST",
          token,
          csrf,
          {
            items: [{ itemId, receivedQty: 6 }],
          },
        ),
        { params: Promise.resolve({ id: po.id }) },
      ),
    ]);
    // At least one should fail
    expect([r1.status, r2.status]).toContain(400);

    const finalPo = await prisma.purchaseOrder.findUnique({
      where: { id: po.id },
      include: { items: true },
    });
    expect(finalPo!.items[0].receivedQty).toBeLessThanOrEqual(10);
    const finalIng = await prisma.ingredient.findUnique({
      where: { id: ing.id },
    });
    expect(finalIng!.quantityOnHand).toBe(finalPo!.items[0].receivedQty);
  });
});

describe("execution10: transfer integrity", () => {
  it("insufficient stock prevents dispatch and leaves state unchanged", async () => {
    const { token, csrf } = await makeAdmin();
    const ing = await prisma.ingredient.create({
      data: {
        restaurantId: "rest_olivera_demo",
        name: "Exec10 Tr Ing",
        sku: `exec10tr-${Date.now()}`,
        unit: "kg",
        quantityOnHand: 2,
      },
    });
    createdIngredientIds.push(ing.id);
    const tRes = await transferPOST(
      adminReq("/admin/stock-transfers", "POST", token, csrf, {
        sourceLocation: "Main Store",
        destLocation: "Kitchen",
        items: [{ ingredientId: ing.id, quantity: 5, unit: "kg" }],
      }),
    );
    expect(tRes.status).toBe(201);
    const tJson = await tRes.json();
    const tid = tJson.transfer.id;
    createdTransferIds.push(tid);

    // approve then dispatch
    await transferPATCH(
      adminReq(`/admin/stock-transfers/${tid}`, "PATCH", token, csrf, {
        action: "APPROVE",
      }),
      { params: Promise.resolve({ id: tid }) },
    );
    const disp = await transferPATCH(
      adminReq(`/admin/stock-transfers/${tid}`, "PATCH", token, csrf, {
        action: "DISPATCH",
      }),
      { params: Promise.resolve({ id: tid }) },
    );
    expect(disp.status).toBe(400);
    const ingAfter = await prisma.ingredient.findUnique({
      where: { id: ing.id },
    });
    expect(ingAfter?.quantityOnHand).toBe(2);
    const tr = await prisma.stockTransfer.findUnique({ where: { id: tid } });
    expect(tr?.status).not.toBe("DISPATCHED");
  });

  it("duplicate dispatch is rejected", async () => {
    const { token, csrf } = await makeAdmin();
    const ing = await prisma.ingredient.create({
      data: {
        restaurantId: "rest_olivera_demo",
        name: "Exec10 Tr2 Ing",
        sku: `exec10tr2-${Date.now()}`,
        unit: "kg",
        quantityOnHand: 10,
      },
    });
    createdIngredientIds.push(ing.id);
    const tRes = await transferPOST(
      adminReq("/admin/stock-transfers", "POST", token, csrf, {
        sourceLocation: "Main Store",
        destLocation: "Kitchen",
        items: [{ ingredientId: ing.id, quantity: 3, unit: "kg" }],
      }),
    );
    const tid = (await tRes.json()).transfer.id;
    createdTransferIds.push(tid);
    await transferPATCH(
      adminReq(`/admin/stock-transfers/${tid}`, "PATCH", token, csrf, {
        action: "APPROVE",
      }),
      { params: Promise.resolve({ id: tid }) },
    );
    const d1 = await transferPATCH(
      adminReq(`/admin/stock-transfers/${tid}`, "PATCH", token, csrf, {
        action: "DISPATCH",
      }),
      { params: Promise.resolve({ id: tid }) },
    );
    expect(d1.status).toBe(200);
    const d2 = await transferPATCH(
      adminReq(`/admin/stock-transfers/${tid}`, "PATCH", token, csrf, {
        action: "DISPATCH",
      }),
      { params: Promise.resolve({ id: tid }) },
    );
    expect(d2.status).toBe(400);
    const ingAfter = await prisma.ingredient.findUnique({
      where: { id: ing.id },
    });
    expect(ingAfter?.quantityOnHand).toBe(7);
  });
});

describe("execution10: order idempotency and cancellation", () => {
  it("concurrent identical idempotency key returns same order", async () => {
    const key = `exec10-idem-${Date.now()}`;
    const menu = await prisma.dish.findFirst({ where: { isAvailable: true } });
    if (!menu) return;
    const body = {
      idempotencyKey: key,
      source: "CUSTOMER_WEB",
      fulfillmentMethod: "PICKUP",
      contactName: "Exec10",
      contactPhone: "555-0000",
      items: [{ dishId: menu.id, quantity: 1, modifierIds: [] }],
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
    createdOrderIds.push(d1.order.id);
    const count = await prisma.order.count({ where: { idempotencyKey: key } });
    expect(count).toBe(1);
  });

  it("duplicate cancellation does not double-restore stock", async () => {
    const menu = await prisma.dish.findFirst({
      where: { isAvailable: true },
      include: { recipe: { include: { ingredients: true } } },
    });
    if (!menu || !menu.recipe?.ingredients?.length) return;
    const key = `exec10-cancel-${Date.now()}`;
    const body = {
      idempotencyKey: key,
      source: "CUSTOMER_WEB",
      fulfillmentMethod: "PICKUP",
      contactName: "Exec10 Cancel",
      contactPhone: "555-0000",
      items: [{ dishId: menu.id, quantity: 1, modifierIds: [] }],
    };
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    const d = await res.json();
    const orderId = d.order.id;
    createdOrderIds.push(orderId);

    const admin = await makeAdminSession();
    const cookie = `${SESSION_COOKIE_NAME}=${admin.token}`;
    // move to PREPARING to consume stock
    await orderStatusPATCH(
      new Request(`http://localhost/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie,
          "x-csrf-token": admin.csrfToken,
        },
        body: JSON.stringify({ status: "PREPARING" }),
      }),
      { params: Promise.resolve({ id: orderId }) },
    );

    const beforeCancel = await prisma.stockConsumption.count({
      where: { orderId },
    });
    expect(beforeCancel).toBeGreaterThan(0);

    // cancel once
    const c1 = await orderStatusPATCH(
      new Request(`http://localhost/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie,
          "x-csrf-token": admin.csrfToken,
        },
        body: JSON.stringify({ status: "CANCELLED" }),
      }),
      { params: Promise.resolve({ id: orderId }) },
    );
    expect(c1.status).toBe(200);

    // duplicate cancel should fail invalid transition
    const c2 = await orderStatusPATCH(
      new Request(`http://localhost/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie,
          "x-csrf-token": admin.csrfToken,
        },
        body: JSON.stringify({ status: "CANCELLED" }),
      }),
      { params: Promise.resolve({ id: orderId }) },
    );
    expect(c2.status).toBe(409);

    const afterConsumptions = await prisma.stockConsumption.count({
      where: { orderId },
    });
    expect(afterConsumptions).toBe(0);
  });
});

describe("execution10: invalid transitions", () => {
  it("invalid status transition returns 409", async () => {
    const menu = await prisma.dish.findFirst({ where: { isAvailable: true } });
    if (!menu) return;
    const key = `exec10-inv-${Date.now()}`;
    const body = {
      idempotencyKey: key,
      source: "CUSTOMER_WEB",
      fulfillmentMethod: "PICKUP",
      contactName: "Exec10 Inv",
      contactPhone: "555-0000",
      items: [{ dishId: menu.id, quantity: 1, modifierIds: [] }],
    };
    const res = await ordersPOST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    const orderId = (await res.json()).order.id;
    createdOrderIds.push(orderId);
    // PENDING -> COMPLETED invalid
    const admin = await makeAdminSession();
    const cookie = `${SESSION_COOKIE_NAME}=${admin.token}`;
    const r = await orderStatusPATCH(
      new Request(`http://localhost/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie,
          "x-csrf-token": admin.csrfToken,
        },
        body: JSON.stringify({ status: "COMPLETED" }),
      }),
      { params: Promise.resolve({ id: orderId }) },
    );
    expect(r.status).toBe(409);
  });
});
