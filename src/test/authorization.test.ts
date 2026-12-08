import { describe, it, expect, afterAll } from "vitest";
import { GET as adminDashboardGET } from "@/app/api/admin/dashboard/route";
import { GET as analyticsGET } from "@/app/api/admin/analytics/route";
import { GET as reportsGET } from "@/app/api/admin/reports/route";
import { GET as kdsQueueGET } from "@/app/api/kds/queue/route";
import { GET as tablesGET } from "@/app/api/tables/route";
import { GET as adminOrdersGET } from "@/app/api/admin/orders/route";
import { GET as auditGET } from "@/app/api/admin/audit/route";
import { createSession, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type TestRole = "GUEST" | "CUSTOMER" | "STAFF" | "KITCHEN" | "ADMIN";

const createdTokens: string[] = [];

async function sessionCookie(role: TestRole): Promise<string> {
  if (role === "GUEST") return "";
  const sessionRole =
    role === "STAFF" ? "CASHIER" : (role as "CUSTOMER" | "KITCHEN" | "ADMIN");
  const { token } = await createSession({
    role: sessionRole,
    staffId: ["CASHIER", "KITCHEN", "ADMIN"].includes(sessionRole)
      ? undefined
      : undefined,
  });
  createdTokens.push(token);
  return `${SESSION_COOKIE_NAME}=${token}`;
}

async function req(role: TestRole, url = "http://localhost/api/x") {
  const cookie = await sessionCookie(role);
  return new Request(url, {
    headers: cookie ? { cookie } : {},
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

describe("authorization: admin endpoints", () => {
  it("allows ADMIN to dashboard", async () => {
    const res = await adminDashboardGET(await req("ADMIN"));
    expect(res.status).toBe(200);
  });
  it("denies STAFF from dashboard", async () => {
    const res = await adminDashboardGET(await req("STAFF"));
    expect(res.status).toBe(403);
  });
  it("denies GUEST from dashboard (unauthenticated)", async () => {
    const res = await adminDashboardGET(await req("GUEST"));
    expect(res.status).toBe(401);
  });
  it("allows ADMIN to analytics", async () => {
    const res = await analyticsGET(await req("ADMIN"));
    expect(res.status).toBe(200);
  });
  it("denies KITCHEN from analytics", async () => {
    const res = await analyticsGET(await req("KITCHEN"));
    expect(res.status).toBe(403);
  });
  it("allows ADMIN to reports", async () => {
    const res = await reportsGET(await req("ADMIN"));
    expect(res.status).toBe(200);
  });
  it("denies STAFF from reports", async () => {
    const res = await reportsGET(await req("STAFF"));
    expect(res.status).toBe(403);
  });
  it("allows ADMIN to audit", async () => {
    const res = await auditGET(await req("ADMIN"));
    expect(res.status).toBe(200);
  });
  it("denies STAFF from audit", async () => {
    const res = await auditGET(await req("STAFF"));
    expect(res.status).toBe(403);
  });
  it("allows ADMIN to admin orders", async () => {
    const res = await adminOrdersGET(await req("ADMIN"));
    expect(res.status).toBe(200);
  });
  it("denies KITCHEN from admin orders", async () => {
    const res = await adminOrdersGET(await req("KITCHEN"));
    expect(res.status).toBe(403);
  });
});

describe("authorization: pos/kds endpoints", () => {
  it("allows STAFF to tables", async () => {
    const res = await tablesGET(await req("STAFF"));
    expect(res.status).toBe(200);
  });
  it("denies GUEST from tables (unauthenticated)", async () => {
    const res = await tablesGET(await req("GUEST"));
    expect(res.status).toBe(401);
  });
  it("allows KITCHEN to kds queue", async () => {
    const res = await kdsQueueGET(await req("KITCHEN"));
    expect(res.status).toBe(200);
  });
  it("denies GUEST from kds queue (unauthenticated)", async () => {
    const res = await kdsQueueGET(await req("GUEST"));
    expect(res.status).toBe(401);
  });
  it("denies CUSTOMER from kds queue", async () => {
    const res = await kdsQueueGET(await req("CUSTOMER"));
    expect(res.status).toBe(403);
  });
});

describe("authorization: customer order access", () => {
  it("requires token for order detail", async () => {
    const { GET } = await import("@/app/api/orders/[id]/route");
    const res = await GET(
      await req("GUEST", "http://localhost/api/orders/abc"),
      {
        params: Promise.resolve({ id: "abc" }),
      },
    );
    expect(res.status).toBe(401);
  });
});
