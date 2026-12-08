import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/roles";
import { getReport, REPORT_NAMES } from "@/lib/reports";
import { toCsv } from "@/lib/csv";
import PDFDocument from "pdfkit";
import type { DateRangeKey } from "@/lib/date-range";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["ADMIN"]);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const name = url.searchParams.get("name") ?? "sales-summary";
  if (!REPORT_NAMES.includes(name))
    return NextResponse.json({ error: "Unknown report" }, { status: 400 });

  const range = (url.searchParams.get("range") ?? "last7") as DateRangeKey;
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;
  const format = url.searchParams.get("format") ?? "json";
  const tz =
    url.searchParams.get("tz") ??
    process.env.REPORTING_TIMEZONE ??
    "Asia/Kolkata";

  const report = await getReport(name, range, from, to, tz);

  if (format === "csv") {
    const csv = toCsv(report.columns, report.rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}-${range}.csv"`,
      },
    });
  }

  if (format === "pdf") {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c as Buffer));
    const done = new Promise<Buffer>((resolve) =>
      doc.on("end", () => resolve(Buffer.concat(chunks))),
    );
    doc.fontSize(18).text("OLIVÉRA — Report (Demo)", { align: "left" });
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Report: ${report.title}`);
    doc.text(`Range: ${range} (${tz})`);
    doc.text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown();
    // table header
    doc.fontSize(10).fillColor("#18181B");
    const colWidth = 500 / Math.max(1, report.columns.length);
    let y = doc.y;
    report.columns.forEach((c, i) => {
      doc.text(c, 40 + i * colWidth, y, { width: colWidth, continued: false });
    });
    y += 16;
    doc.moveTo(40, y).lineTo(540, y).stroke("#D4D4D8");
    y += 6;
    for (const row of report.rows.slice(0, 60)) {
      if (y > 760) {
        doc.addPage();
        y = 40;
      }
      report.columns.forEach((_, i) => {
        const v = row[i];
        const text =
          v == null ? "" : typeof v === "number" ? String(v) : String(v);
        doc.text(text, 40 + i * colWidth, y, {
          width: colWidth - 4,
          height: 14,
          ellipsis: true,
        });
      });
      y += 16;
    }
    doc.end();
    const buf = await done;
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}-${range}.pdf"`,
      },
    });
  }

  return NextResponse.json({ range, ...report });
}
