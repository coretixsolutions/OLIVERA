import { describe, it, expect, afterAll } from "vitest";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import {
  requireCsrf,
  getSessionFromRequest,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken } from "@/lib/auth";

const createdSessionTokens: string[] = [];

function makeRequest(
  method: string,
  url: string,
  headers: Record<string, string> = {},
  body?: unknown,
) {
  return new Request(`http://localhost/api${url}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

afterAll(async () => {
  for (const token of createdSessionTokens) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  await prisma.$disconnect();
});

describe("auth: login", () => {
  it("rejects invalid credentials", async () => {
    const res = await loginPOST(
      makeRequest(
        "POST",
        "/auth/login",
        {},
        { email: "nope@olivera.demo", password: "wrong" },
      ),
    );
    expect(res.status).toBe(401);
  });

  it("rejects missing fields", async () => {
    const res = await loginPOST(
      makeRequest("POST", "/auth/login", {}, { email: "" }),
    );
    expect(res.status).toBe(400);
  });

  it("accepts admin credentials and sets session + csrf cookies", async () => {
    const res = await loginPOST(
      makeRequest(
        "POST",
        "/auth/login",
        {},
        { email: "admin@olivera.demo", password: "Demo123!" },
      ),
    );
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain(`${CSRF_COOKIE_NAME}=`);
  });
});

describe("auth: session", () => {
  it("returns null from getSessionFromRequest without session cookie", async () => {
    const res = await getSessionFromRequest(makeRequest("GET", "/auth/me", {}));
    expect(res).toBeNull();
  });
});

describe("auth: logout CSRF", () => {
  it("requireCsrf returns 403 when session cookie present but CSRF missing", async () => {
    const { token } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const res = await requireCsrf(
      makeRequest("POST", "/auth/logout", {
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      }),
    );
    expect(res).not.toBeNull();
    expect(res!.status).toBe(403);
  });

  it("requireCsrf returns null when no session cookie (exempt)", async () => {
    const res = await requireCsrf(makeRequest("POST", "/auth/logout", {}));
    expect(res).toBeNull();
  });

  it("requireCsrf returns null with valid CSRF token", async () => {
    const { token, csrfToken } = await createSession({
      role: "ADMIN",
      staffId: "staff_admin",
    });
    createdSessionTokens.push(token);
    const res = await requireCsrf(
      makeRequest("POST", "/auth/logout", {
        cookie: `${SESSION_COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
      }),
    );
    expect(res).toBeNull();
  });
});
