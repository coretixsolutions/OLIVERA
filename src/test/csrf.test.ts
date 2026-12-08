import { describe, it, expect, afterAll } from "vitest";
import { POST as promotionsPOST } from "@/app/api/admin/promotions/route";
import { GET as tablesGET } from "@/app/api/tables/route";
import { GET as analyticsGET } from "@/app/api/admin/analytics/route";
import { requireCsrf, SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken } from "@/lib/auth";

const createdSessionTokens: string[] = [];

function makeRequest(method: string, url: string, cookie?: string) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (cookie) headers.cookie = cookie;
  return new Request(`http://localhost/api${url}`, { method, headers });
}

afterAll(async () => {
  for (const token of createdSessionTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("csrf: requireCsrf middleware", () => {
  it("returns 403 when session cookie present but no CSRF token", async () => {
    const { token } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const res = await requireCsrf(
      makeRequest("POST", "/orders", `${SESSION_COOKIE_NAME}=${token}`),
    );
    expect(res).not.toBeNull();
    expect(res!.status).toBe(403);
  });

  it("returns 403 when CSRF token does not match session", async () => {
    const { token } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const res = await requireCsrf(
      makeRequest(
        "POST",
        "/orders",
        `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=wrongtoken`,
      ),
    );
    expect(res).not.toBeNull();
    expect(res!.status).toBe(403);
  });

  it("returns null when no session cookie (CSRF exempt public flow)", async () => {
    const res = await requireCsrf(makeRequest("POST", "/orders"));
    expect(res).toBeNull();
  });

  it("returns null with valid CSRF header matching session", async () => {
    const { token, csrfToken } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const req = new Request(`http://localhost/api/orders`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
        "x-csrf-token": csrfToken,
      },
    });
    const res = await requireCsrf(req);
    expect(res).toBeNull();
  });
});

describe("csrf: state-changing cookie-authenticated routes", () => {
  it("promotions POST requires CSRF when session cookie present", async () => {
    const { token } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    // CSRF is checked before body parsing → 403 even with invalid body
    const res = await promotionsPOST(
      makeRequest(
        "POST",
        "/admin/promotions",
        `${SESSION_COOKIE_NAME}=${token}`,
      ),
    );
    expect(res.status).toBe(403);
  });

  it("promotions POST passes CSRF with valid x-csrf-token header", async () => {
    const { token, csrfToken } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const req = new Request(`http://localhost/api/admin/promotions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
        "x-csrf-token": csrfToken,
      },
    });
    // Invalid body will be 400 (validation), not 403 — proves CSRF passed
    const res = await promotionsPOST(req);
    expect(res.status).not.toBe(403);
  });
});

describe("csrf: idempotent GET routes exempt", () => {
  it("tables GET works without CSRF even with session cookie", async () => {
    const { token } = await createSession({ role: "ADMIN" });
    createdSessionTokens.push(token);
    const req = makeRequest(
      "GET",
      "/tables",
      `${SESSION_COOKIE_NAME}=${token}`,
    );
    const res = await tablesGET(req);
    expect(res.status).toBe(200);
  });

  it("analytics GET works without CSRF", async () => {
    const { token } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const req = makeRequest(
      "GET",
      "/admin/analytics",
      `${SESSION_COOKIE_NAME}=${token}`,
    );
    const res = await analyticsGET(req);
    expect(res.status).toBe(200);
  });
});
