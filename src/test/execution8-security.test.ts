import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { GET as orderGET } from "@/app/api/orders/[id]/route";
import { GET as adminPromotionsGET } from "@/app/api/admin/promotions/route";
import { POST as adminPromotionsPOST } from "@/app/api/admin/promotions/route";
import { GET as adminPOsGET } from "@/app/api/admin/purchase-orders/route";
import { POST as poReceivePOST } from "@/app/api/admin/purchase-orders/[id]/receive/route";
import { GET as transferGET } from "@/app/api/admin/stock-transfers/[id]/route";
import { PATCH as transferPATCH } from "@/app/api/admin/stock-transfers/[id]/route";
import { createSession, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth";

const createdTokens: string[] = [];

async function makeSession(
  role: "CUSTOMER" | "CASHIER" | "KITCHEN" | "MANAGER" | "ADMIN",
) {
  const s = await createSession({ role });
  createdTokens.push(s.token);
  return s;
}

function req(
  url: string,
  opts: {
    method?: string;
    cookie?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {},
) {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.body) headers["content-type"] = "application/json";
  return new Request(`http://localhost/api${url}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

afterAll(async () => {
  for (const token of createdTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("execution8: customer ownership / IDOR", () => {
  it("customer cannot retrieve another order with wrong token", async () => {
    const order = await prisma.order.findFirst({ select: { id: true } });
    if (!order) return;
    const res = await orderGET(
      req(`/orders/${order.id}?token=definitely-wrong`),
      {
        params: Promise.resolve({ id: order.id }),
      },
    );
    expect([401, 404]).toContain(res.status);
  });

  it("tampered order id returns 404", async () => {
    const res = await orderGET(req(`/orders/nonexistent-id-xyz?token=abc`), {
      params: Promise.resolve({ id: "nonexistent-id-xyz" }),
    });
    expect([401, 404]).toContain(res.status);
  });

  it("unauthenticated request to order endpoint is rejected", async () => {
    const order = await prisma.order.findFirst({ select: { id: true } });
    if (!order) return;
    const res = await orderGET(req(`/orders/${order.id}`), {
      params: Promise.resolve({ id: order.id }),
    });
    expect([401, 404]).toContain(res.status);
  });
});

describe("execution8: admin authorization boundaries", () => {
  it("unauthenticated cannot list purchase orders", async () => {
    const res = await adminPOsGET(req("/admin/purchase-orders"));
    expect(res.status).toBe(401);
  });

  it("customer cannot list purchase orders", async () => {
    const { token } = await makeSession("CUSTOMER");
    const res = await adminPOsGET(
      req("/admin/purchase-orders", {
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      }),
    );
    expect(res.status).toBe(403);
  });

  it("cashier cannot create promotions", async () => {
    const { token } = await makeSession("CASHIER");
    const res = await adminPromotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: {
          title: "X",
          type: "PERCENT",
          value: 5,
          startsAt: "2026-01-01T00:00:00Z",
          endsAt: "2027-01-01T00:00:00Z",
        },
      }),
    );
    expect([401, 403]).toContain(res.status);
  });

  it("unauthenticated cannot create promotions", async () => {
    const res = await adminPromotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        body: {
          title: "X",
          type: "PERCENT",
          value: 5,
          startsAt: "2026-01-01T00:00:00Z",
          endsAt: "2027-01-01T00:00:00Z",
        },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("customer cannot access admin promotions", async () => {
    const { token } = await makeSession("CUSTOMER");
    const res = await adminPromotionsGET(
      req("/admin/promotions", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(403);
  });
});

describe("execution8: purchase order / transfer mutations", () => {
  it("unauthenticated cannot receive PO", async () => {
    const po = await prisma.purchaseOrder.findFirst({ select: { id: true } });
    if (!po) return;
    const res = await poReceivePOST(
      req(`/admin/purchase-orders/${po.id}/receive`, {
        method: "POST",
        body: { items: [{ itemId: "x", receivedQty: 1 }] },
      }),
      { params: Promise.resolve({ id: po.id }) },
    );
    expect(res.status).toBe(401);
  });

  it("customer cannot receive PO", async () => {
    const { token } = await makeSession("CUSTOMER");
    const po = await prisma.purchaseOrder.findFirst({ select: { id: true } });
    if (!po) return;
    const res = await poReceivePOST(
      req(`/admin/purchase-orders/${po.id}/receive`, {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: { items: [{ itemId: "x", receivedQty: 1 }] },
      }),
      { params: Promise.resolve({ id: po.id }) },
    );
    expect([401, 403]).toContain(res.status);
  });

  it("tampered PO id returns 404 on receive", async () => {
    const { token } = await makeSession("ADMIN");
    const res = await poReceivePOST(
      req(`/admin/purchase-orders/does-not-exist/receive`, {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: { items: [{ itemId: "x", receivedQty: 1 }] },
      }),
      { params: Promise.resolve({ id: "does-not-exist" }) },
    );
    expect([401, 403, 404]).toContain(res.status);
  });

  it("unauthenticated cannot patch transfer", async () => {
    const t = await prisma.stockTransfer.findFirst({ select: { id: true } });
    if (!t) return;
    const res = await transferPATCH(
      req(`/admin/stock-transfers/${t.id}`, {
        method: "PATCH",
        body: { action: "APPROVE" },
      }),
      { params: Promise.resolve({ id: t.id }) },
    );
    expect(res.status).toBe(401);
  });

  it("cashier cannot approve transfer (role boundary)", async () => {
    const { token } = await makeSession("CASHIER");
    const t = await prisma.stockTransfer.findFirst({ select: { id: true } });
    if (!t) return;
    const res = await transferPATCH(
      req(`/admin/stock-transfers/${t.id}`, {
        method: "PATCH",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: { action: "APPROVE" },
      }),
      { params: Promise.resolve({ id: t.id }) },
    );
    // cashier not in allowed roles for transfer PATCH (ADMIN, STAFF) -> 403
    expect([401, 403]).toContain(res.status);
  });

  it("tampered transfer id returns 404", async () => {
    const { token } = await makeSession("ADMIN");
    const res = await transferGET(
      req(`/admin/stock-transfers/does-not-exist`, {
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      }),
      { params: Promise.resolve({ id: "does-not-exist" }) },
    );
    expect(res.status).toBe(404);
  });
});

describe("execution8: role escalation via tampered cookie", () => {
  it("tampered demo role cookie does not elevate session", async () => {
    const { token } = await makeSession("CUSTOMER");
    const res = await adminPromotionsGET(
      req("/admin/promotions", {
        cookie: `${SESSION_COOKIE_NAME}=${token}; olivera_role=ADMIN`,
        headers: { "x-olivera-role": "ADMIN" },
      }),
    );
    expect(res.status).toBe(403);
  });
});
