import { describe, it, expect } from "vitest";
import { parseDateRange } from "./date-range";
import { toCsv } from "./csv";

describe("date ranges", () => {
  it("today returns same-day UTC range", () => {
    const { start, end } = parseDateRange("today");
    expect(end.getTime() - start.getTime()).toBe(86400000);
  });
  it("last7 spans 7 days", () => {
    const { start, end } = parseDateRange("last7");
    expect(end.getTime() - start.getTime()).toBe(7 * 86400000);
  });
  it("custom uses provided dates", () => {
    const { start, end } = parseDateRange("custom", "2026-01-01", "2026-01-03");
    expect(start.toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(end.toISOString().slice(0, 10)).toBe("2026-01-04");
  });
});

describe("csv", () => {
  it("escapes commas and quotes", () => {
    const csv = toCsv(["a", "b"], [["hello,world", 'he said "hi"']]);
    expect(csv).toBe('a,b\n"hello,world","he said ""hi"""');
  });
  it("handles empty", () => {
    expect(toCsv(["x"], [])).toBe("x");
  });
});
