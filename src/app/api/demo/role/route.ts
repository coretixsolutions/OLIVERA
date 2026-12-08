import { NextResponse } from "next/server";

/**
 * Demo-role cookie endpoint disabled. Protected runtime paths require
 * server-side session authentication. Kept as an explicit, isolated stub
 * to avoid accidental reintroduction of insecure demo-role authorization.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Demo role cookie is disabled. Use /api/auth/login for session authentication.",
    },
    { status: 410 },
  );
}
