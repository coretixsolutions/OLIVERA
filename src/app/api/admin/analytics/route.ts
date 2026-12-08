import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/roles";
import { getDashboardAnalytics } from "@/lib/analytics";
import type { DateRangeKey } from "@/lib/date-range";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const range = (url.searchParams.get("range") ?? "last7") as DateRangeKey;
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;
  const tz =
    url.searchParams.get("tz") ??
    process.env.REPORTING_TIMEZONE ??
    "Asia/Kolkata";

  const data = await getDashboardAnalytics(range, from, to, tz);
  return NextResponse.json({ range, ...data });
}
