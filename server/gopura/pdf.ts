/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import { chromium } from "@playwright/test";

type StatementRow = {
  tool_name: string;
  calls: number | string;
  units: number | string;
};
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ] ?? char
  );

export async function renderStatementPdf(
  rows: StatementRow[],
  workspace: string
): Promise<Buffer> {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const tableRows = rows
      .map(
        row =>
          `<tr><td>${escapeHtml(row.tool_name)}</td><td>${escapeHtml(row.calls)}</td><td>${escapeHtml(row.units)}</td></tr>`
      )
      .join("");
    await page.setContent(
      `<!doctype html><html><head><meta charset="utf-8"><style>
      @page { size: A4; margin: 22mm; } body { font-family: Arial, sans-serif; color: #17231f; font-size: 11pt; }
      h1 { font-size: 20pt; margin: 0 0 6pt; } p { margin: 0 0 18pt; color: #53615b; }
      table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 8pt; border-bottom: 1px solid #d7ded9; } th { background: #edf2ee; }
      footer { margin-top: 28pt; font-size: 9pt; color: #69776f; }
    </style></head><body><h1>Gopura usage statement</h1><p>Workspace: ${escapeHtml(workspace)}<br>Usage statement: no payment collected</p><table><thead><tr><th>Tool</th><th>Calls</th><th>Units</th></tr></thead><tbody>${tableRows}</tbody></table><footer>Design &amp; developed by mydesignnexus — https://www.mydesignnexus.in/</footer></body></html>`,
      { waitUntil: "load" }
    );
    return await page.pdf({ format: "A4", printBackground: true });
  } finally {
    await browser.close();
  }
}
