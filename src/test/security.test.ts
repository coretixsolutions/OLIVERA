import { describe, it, expect, afterAll } from "vitest";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { GET as adminDashboardGET } from "@/app/api/admin/dashboard/route";
import { GET as adminOrdersGET } from "@/app/api/admin/orders/route";
import { GET as promotionsGET } from "@/app/api/admin/promotions/route";
import { POST as promotionsPOST } from "@/app/api/admin/promotions/route";
import { GET as tablesGET } from "@/app/api/tables/route";
import { GET as kdsQueueGET } from "@/app/api/kds/queue/route";
import { GET as orderGET } from "@/app/api/orders/[id]/route";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  hashToken,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
} from "@/lib/auth";

const createdTokens: string[] = [];
const createdPromotionIds: string[] = [];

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
  for (const id of createdPromotionIds) {
    await prisma.promotion.deleteMany({ where: { id } }).catch(() => {});
  }
  for (const token of createdTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("security: session lifecycle", () => {
  it("login sets session+csrf cookies and returns role", async () => {
    const res = await loginPOST(
      req("/auth/login", {
        method: "POST",
        body: { email: "admin@olivera.demo", password: "Demo123!" },
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user.role).toBe("ADMIN");
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(SESSION_COOKIE_NAME);
    expect(setCookie).toContain(CSRF_COOKIE_NAME);
  });

  it("login rejects wrong password", async () => {
    const res = await loginPOST(
      req("/auth/login", {
        method: "POST",
        body: { email: "admin@olivera.demo", password: "wrong" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("logout revokes session and requires CSRF", async () => {
    const { token, csrfToken } = await makeSession("ADMIN");
    // missing CSRF
    const bad = await logoutPOST(
      req("/auth/logout", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      }),
    );
    expect(bad.status).toBe(403);

    const ok = await logoutPOST(
      req("/auth/logout", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
        headers: { "x-csrf-token": csrfToken },
      }),
    );
    expect(ok.status).toBe(200);

    // revoked session should not authenticate
    const me = await meGET(
      req("/auth/me", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(me.status).toBe(401);
  });

  it("expired session is rejected", async () => {
    const { token } = await makeSession("ADMIN");
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(token) },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const me = await meGET(
      req("/auth/me", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(me.status).toBe(401);
  });

  it("invalid session token is rejected", async () => {
    const me = await meGET(
      req("/auth/me", { cookie: `${SESSION_COOKIE_NAME}=totally-invalid` }),
    );
    expect(me.status).toBe(401);
  });
});

describe("security: role boundaries and 401/403", () => {
  it("unauthenticated admin request returns 401", async () => {
    const res = await adminDashboardGET(req("/admin/dashboard"));
    expect(res.status).toBe(401);
  });

  it("authenticated wrong role returns 403", async () => {
    const { token } = await makeSession("CASHIER");
    const res = await adminDashboardGET(
      req("/admin/dashboard", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(403);
  });

  it("kitchen cannot access admin orders", async () => {
    const { token } = await makeSession("KITCHEN");
    const res = await adminOrdersGET(
      req("/admin/orders", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(403);
  });

  it("customer cannot access kds queue", async () => {
    const { token } = await makeSession("CUSTOMER");
    const res = await kdsQueueGET(
      req("/kds/queue", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(403);
  });

  it("cashier can access tables (POS role)", async () => {
    const { token } = await makeSession("CASHIER");
    const res = await tablesGET(
      req("/tables", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(200);
  });

  it("admin can access all protected areas", async () => {
    const { token } = await makeSession("ADMIN");
    const cookie = `${SESSION_COOKIE_NAME}=${token}`;
    expect(
      (await adminDashboardGET(req("/admin/dashboard", { cookie }))).status,
    ).toBe(200);
    expect((await kdsQueueGET(req("/kds/queue", { cookie }))).status).toBe(200);
    expect((await tablesGET(req("/tables", { cookie }))).status).toBe(200);
  });
});

describe("security: CSRF", () => {
  it("state-changing admin mutation rejects missing CSRF with session", async () => {
    const { token } = await makeSession("ADMIN");
    const res = await promotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: { name: "X", type: "PERCENTAGE", value: 10 },
      }),
    );
    expect(res.status).toBe(403);
  });

  it("state-changing admin mutation rejects invalid CSRF", async () => {
    const { token, csrfToken } = await makeSession("ADMIN");
    const res = await promotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
        headers: { "x-csrf-token": "bad-token" },
        body: { name: "X", type: "PERCENTAGE", value: 10 },
      }),
    );
    expect(res.status).toBe(403);
  });

  it("state-changing admin mutation accepts valid CSRF", async () => {
    const { token, csrfToken } = await makeSession("ADMIN");
    const res = await promotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
        headers: { "x-csrf-token": csrfToken },
        body: {
          title: "SecTestPromo",
          type: "PERCENT",
          value: 10,
          minOrderValue: 0,
          isActive: true,
          startsAt: "2026-01-01T00:00:00.000Z",
          endsAt: "2027-01-01T00:00:00.000Z",
        },
      }),
    );
    expect([200, 201]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      const json = await res.json().catch(() => ({}));
      if (json?.promotion?.id) createdPromotionIds.push(json.promotion.id);
    }
  });
});

describe("security: IDOR / privilege escalation", () => {
  it("customer cannot access another order without valid token", async () => {
    const order = await prisma.order.findFirst({ select: { id: true } });
    if (!order) return;
    const res = await orderGET(req(`/orders/${order.id}?token=wrong-token`), {
      params: Promise.resolve({ id: order.id }),
    });
    expect([401, 404]).toContain(res.status);
  });

  it("customer cannot access admin promotions endpoint", async () => {
    const { token } = await makeSession("CUSTOMER");
    const res = await promotionsGET(
      req("/admin/promotions", { cookie: `${SESSION_COOKIE_NAME}=${token}` }),
    );
    expect(res.status).toBe(403);
  });

  it("staff cannot escalate to admin settings mutation without CSRF/role", async () => {
    const { token } = await makeSession("CASHIER");
    const res = await promotionsPOST(
      req("/admin/promotions", {
        method: "POST",
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
        body: { name: "Escalation", type: "PERCENTAGE", value: 10 },
      }),
    );
    // should be 403 (CSRF or role) - never 200/201
    expect([401, 403]).toContain(res.status);
  });
});
