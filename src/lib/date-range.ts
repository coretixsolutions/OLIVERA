export type DateRangeKey =
  | "today"
  | "yesterday"
  | "last7"
  | "last30"
  | "thisMonth"
  | "prevMonth"
  | "custom";

function tzOffsetMs(timeZone: string, date: Date): number {
  const utcStr = date.toLocaleString("en-US", { timeZone: "UTC" });
  const tzStr = date.toLocaleString("en-US", { timeZone });
  return new Date(tzStr).getTime() - new Date(utcStr).getTime();
}

function startOfDayInTimeZone(d: Date, timeZone: string): Date {
  // get calendar date parts in the target zone
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const y = Number(get("year"));
  const m = Number(get("month")) - 1;
  const day = Number(get("day"));
  // midnight in target zone expressed as UTC
  const midnightLocal = new Date(Date.UTC(y, m, day, 0, 0, 0, 0));
  // subtract offset to convert local midnight -> UTC
  const offset = tzOffsetMs(timeZone, midnightLocal);
  return new Date(midnightLocal.getTime() - offset);
}

export function formatDateInTimeZone(
  date: Date,
  timeZone: string = "UTC",
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function parseDateRange(
  key: DateRangeKey,
  from?: string,
  to?: string,
  timeZone: string = "UTC",
) {
  const now = new Date();
  const startOfDay = (d: Date) => startOfDayInTimeZone(d, timeZone);
  let start: Date;
  let end: Date;
  switch (key) {
    case "today": {
      start = startOfDay(now);
      end = new Date(start.getTime() + 86400000);
      break;
    }
    case "yesterday": {
      const y = new Date(now.getTime() - 86400000);
      start = startOfDay(y);
      end = new Date(start.getTime() + 86400000);
      break;
    }
    case "last7": {
      start = startOfDay(new Date(now.getTime() - 6 * 86400000));
      end = startOfDay(now);
      end = new Date(end.getTime() + 86400000);
      break;
    }
    case "last30": {
      start = startOfDay(new Date(now.getTime() - 29 * 86400000));
      end = startOfDay(now);
      end = new Date(end.getTime() + 86400000);
      break;
    }
    case "thisMonth": {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
      }).formatToParts(now);
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
      const y = Number(get("year"));
      const m = Number(get("month")) - 1;
      start = startOfDay(new Date(Date.UTC(y, m, 1)));
      // adjust: startOfDay already tz; but constructed date midnight UTC may not be tz midnight; recompute via date parts
      const firstDay = new Date(Date.UTC(y, m, 1, 0, 0, 0));
      start = startOfDay(firstDay);
      const lastDay = new Date(Date.UTC(y, m + 1, 1, 0, 0, 0));
      end = startOfDay(lastDay);
      break;
    }
    case "prevMonth": {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
      }).formatToParts(now);
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
      const y = Number(get("year"));
      const m = Number(get("month")) - 1;
      const firstPrev = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
      const firstCur = new Date(Date.UTC(y, m, 1, 0, 0, 0));
      start = startOfDay(firstPrev);
      end = startOfDay(firstCur);
      break;
    }
    case "custom": {
      start = from ? new Date(from) : startOfDay(now);
      // if date-only string, treat as tz day start
      if (from && !from.includes("T")) {
        start = startOfDay(new Date(from + "T00:00:00Z"));
      }
      end = to ? new Date(to) : new Date(start.getTime() + 86400000);
      if (to && !to.includes("T")) {
        const d = startOfDay(new Date(to + "T00:00:00Z"));
        end = new Date(d.getTime() + 86400000);
      }
      break;
    }
    default: {
      start = startOfDay(now);
      end = new Date(start.getTime() + 86400000);
    }
  }
  return { start, end };
}

export function dayKey(d: Date, timeZone: string = "UTC") {
  return formatDateInTimeZone(d, timeZone);
}
