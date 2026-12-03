import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

export type QuotationPdfRow = {
  name: string;
  qty: number;
  price: number;
  amount: number;
};

const PDF_ROOT_ID = "quotation-pdf-root";
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const PDF_SCALE = 2;
const MAX_ROWS_PER_PAGE = 12;
const LOGO_PATH = "/logo.png";

/** Formats an amount the way the quotation PDF expects (no currency symbol). */
function amountText(value: number) {
  const rounded = Math.round((value || 0) * 100) / 100;
  const fractionDigits = Number.isInteger(rounded) ? 0 : 2;

  return rounded.toLocaleString("en-LK", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  });
}

function money(value: number) {
  return `Rs. ${amountText(value)}`;
}

function percentText(value: number) {
  const rounded = Math.round((value || 0) * 10) / 10;

  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

/** Builds the quotation A4 report markup and its scoped CSS. */
function buildQuotationHtml(params: {
  quotationId: string;
  quotationDateTime: string;
  customerName: string;
  customerContact: string;
  hasContact: boolean;
  rows: QuotationPdfRow[];
  subTotal: number;
  discountPercent: number;
  discount: number;
  taxRate: number;
  tax: number;
  total: number;
  footerCompany: string;
  logoUrl: string;
}) {
  const rowChunks: { row: QuotationPdfRow; index: number }[][] = [];

  for (let start = 0; start < params.rows.length; start += MAX_ROWS_PER_PAGE) {
    rowChunks.push(
      params.rows
        .slice(start, start + MAX_ROWS_PER_PAGE)
        .map((row, offset) => ({ row, index: start + offset })),
    );
  }

  if (rowChunks.length === 0) rowChunks.push([]);

  const totalPages = rowChunks.length;
  const itemLabel = `${params.rows.length} item${params.rows.length === 1 ? "" : "s"}`;
  const taxLabel =
    params.taxRate > 0 ? `Tax (${percentText(params.taxRate)}%)` : "Tax";

  const buildRowsHtml = (entries: { row: QuotationPdfRow; index: number }[]) =>
    entries.length
      ? entries
          .map(
            ({ row, index }) => `
        <tr>
            <td class="index">${String(index + 1).padStart(2, "0")}</td>
            <td class="description">${escapeHtml(row.name)}</td>
            <td class="text-right qty">${row.qty}</td>
            <td class="text-right rate">${money(row.price)}</td>
            <td class="text-right amount">${money(row.amount)}</td>
        </tr>`,
          )
          .join("")
      : `
        <tr>
            <td class="empty-message" colspan="5">No items added yet.</td>
        </tr>`;

  const css = `
    #${PDF_ROOT_ID} {
      width: ${A4_WIDTH_PX}px;
      min-height: ${A4_HEIGHT_PX}px;
      background: #ffffff;
      color: #1f2937;
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.5px;
      line-height: 1.45;
    }

    #${PDF_ROOT_ID} *,
    #${PDF_ROOT_ID} *::before,
    #${PDF_ROOT_ID} *::after { box-sizing: border-box; }

    #${PDF_ROOT_ID} .report-container {
      display: flex;
      flex-direction: column;
      width: ${A4_WIDTH_PX}px;
      min-height: ${A4_HEIGHT_PX}px;
      padding: 46px 48px 36px;
      background: #ffffff;
      border-top: 6px solid #2f8a33;
    }

    #${PDF_ROOT_ID} .report-main { flex: 1; }

    #${PDF_ROOT_ID} .report-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
      padding-bottom: 18px;
      border-bottom: 1px solid #e4ede1;
    }

    #${PDF_ROOT_ID} .brand {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 7px;
    }

    #${PDF_ROOT_ID} .brand-logo {
      display: block;
      width: auto;
      height: 54px;
      max-width: 220px;
      object-fit: contain;
    }

    #${PDF_ROOT_ID} .company-tagline {
      color: #7a8677;
      font-size: 8.5px;
      letter-spacing: 1.2px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .doc-badge { text-align: right; }

    #${PDF_ROOT_ID} .doc-title {
      color: #2f8a33;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 1.8px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .doc-number {
      margin-top: 3px;
      color: #111827;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.2;
    }

    #${PDF_ROOT_ID} .doc-date {
      margin-top: 3px;
      color: #7a8677;
      font-size: 9px;
    }

    #${PDF_ROOT_ID} .meta-grid {
      display: flex;
      align-items: stretch;
      gap: 14px;
      margin-top: 20px;
    }

    #${PDF_ROOT_ID} .info-card {
      flex: 1;
      padding: 14px 16px;
      background: #f7faf6;
      border: 1px solid #e4ede1;
      border-radius: 12px;
    }

    #${PDF_ROOT_ID} .details-card { flex: 0 0 282px; }

    #${PDF_ROOT_ID} .card-eyebrow {
      margin-bottom: 7px;
      color: #2f8a33;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 1.3px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .customer-name {
      color: #111827;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
      word-break: break-word;
    }

    #${PDF_ROOT_ID} .customer-contact {
      margin-top: 4px;
      color: #6b7280;
      font-size: 10px;
    }

    #${PDF_ROOT_ID} .meta-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 5px 0;
      border-bottom: 1px dashed #dfe9dc;
      font-size: 9.5px;
    }

    #${PDF_ROOT_ID} .meta-row:last-child { border-bottom: 0; padding-bottom: 0; }
    #${PDF_ROOT_ID} .meta-row span { color: #7a8677; white-space: nowrap; }
    #${PDF_ROOT_ID} .meta-row strong {
      color: #1f2937;
      font-weight: 600;
      text-align: right;
      word-break: break-word;
    }

    #${PDF_ROOT_ID} .continuation-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-top: 18px;
      padding: 10px 14px;
      background: #f7faf6;
      border: 1px solid #e4ede1;
      border-radius: 10px;
      font-size: 9px;
    }

    #${PDF_ROOT_ID} .continuation-bar span {
      color: #2f8a33;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 1.2px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .continuation-bar strong {
      color: #374151;
      font-weight: 600;
      text-align: right;
      word-break: break-word;
    }

    #${PDF_ROOT_ID} .items-section { margin-top: 22px; }

    #${PDF_ROOT_ID} .section-heading {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 10px;
    }

    #${PDF_ROOT_ID} .section-title {
      color: #2f8a33;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 1.4px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .section-count { color: #7a8677; font-size: 9px; }

    #${PDF_ROOT_ID} .table-wrap {
      overflow: hidden;
      border: 1px solid #e4ede1;
      border-radius: 12px;
    }

    #${PDF_ROOT_ID} .data-table {
      width: 100%;
      border-collapse: collapse;
    }

    #${PDF_ROOT_ID} .data-table th {
      padding: 11px 12px;
      background: #1f5f2a;
      color: #ffffff;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-align: left;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .data-table th:first-child { width: 42px; text-align: center; }
    #${PDF_ROOT_ID} .data-table th.text-right { text-align: right; }

    #${PDF_ROOT_ID} .data-table td {
      padding: 10px 12px;
      color: #1f2937;
      font-size: 10px;
      vertical-align: top;
      border-bottom: 1px solid #eef3ec;
    }

    #${PDF_ROOT_ID} .data-table tbody tr:nth-child(even) { background: #f9fcf8; }
    #${PDF_ROOT_ID} .data-table tbody tr:last-child td { border-bottom: 0; }
    #${PDF_ROOT_ID} .data-table .index { color: #7a8677; font-size: 9px; text-align: center; }
    #${PDF_ROOT_ID} .data-table .description { word-break: break-word; }
    #${PDF_ROOT_ID} .data-table .rate { color: #6b7280; }
    #${PDF_ROOT_ID} .data-table .amount { color: #183d1d; font-weight: 700; }
    #${PDF_ROOT_ID} .text-right { text-align: right; white-space: nowrap; }

    #${PDF_ROOT_ID} .empty-message {
      padding: 30px 12px !important;
      color: #7a8677 !important;
      font-size: 10px !important;
      text-align: center !important;
    }

    #${PDF_ROOT_ID} .summary-layout {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      margin-top: 20px;
    }

    #${PDF_ROOT_ID} .note-card {
      flex: 1;
      padding: 14px 16px;
      background: #f7faf6;
      border: 1px solid #e4ede1;
      border-radius: 12px;
    }

    #${PDF_ROOT_ID} .note-title {
      margin-bottom: 6px;
      color: #2f8a33;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 1.3px;
      text-transform: uppercase;
    }

    #${PDF_ROOT_ID} .note-line { margin-top: 4px; color: #4b5563; font-size: 9.5px; }

    #${PDF_ROOT_ID} .totals-card {
      flex: 0 0 270px;
      padding: 14px 16px;
      background: #ffffff;
      border: 1px solid #e4ede1;
      border-radius: 12px;
    }

    #${PDF_ROOT_ID} .total-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 5px 0;
      color: #6b7280;
      font-size: 10px;
    }

    #${PDF_ROOT_ID} .total-row strong { color: #1f2937; font-weight: 600; white-space: nowrap; }
    #${PDF_ROOT_ID} .total-row .discount-value { color: #b45309; }

    #${PDF_ROOT_ID} .grand-total {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #1f5f2a;
      color: #ffffff;
    }

    #${PDF_ROOT_ID} .grand-label {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1.1px;
      text-transform: uppercase;
      opacity: 0.8;
    }

    #${PDF_ROOT_ID} .grand-value { font-size: 17px; font-weight: 700; white-space: nowrap; }

    #${PDF_ROOT_ID} .report-footer {
      margin-top: 26px;
      padding-top: 16px;
      border-top: 1px solid #e4ede1;
      text-align: center;
    }

    #${PDF_ROOT_ID} .footer-conditions {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 6px 16px;
    }

    #${PDF_ROOT_ID} .footer-condition {
      display: inline-flex;
      align-items: center;
      color: #4b5563;
      font-size: 9.5px;
      font-weight: 600;
    }

    #${PDF_ROOT_ID} .footer-dot {
      display: inline-block;
      width: 5px;
      height: 5px;
      margin-right: 6px;
      border-radius: 999px;
      background: #2f8a33;
    }

    #${PDF_ROOT_ID} .footer-thanks {
      margin-top: 9px;
      color: #1f5f2a;
      font-size: 10.5px;
      font-weight: 700;
    }

    #${PDF_ROOT_ID} .footer-credit {
      margin-top: 3px;
      color: #9ca3af;
      font-size: 8.5px;
    }

    #${PDF_ROOT_ID} .footer-credit strong { color: #6b7280; font-weight: 600; }

    #${PDF_ROOT_ID} .footer-meta {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed #e8f0e5;
      color: #a3ada1;
      font-size: 8px;
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
  `;

  const metaGrid = `
            <section class="meta-grid">
                <div class="info-card">
                    <div class="card-eyebrow">Prepared for</div>
                    <div class="customer-name">${escapeHtml(params.customerName || "Customer")}</div>
                    <div class="customer-contact">${
                      params.hasContact
                        ? escapeHtml(params.customerContact)
                        : "Contact not provided"
                    }</div>
                </div>
                <div class="info-card details-card">
                    <div class="meta-row">
                        <span>Quotation no.</span>
                        <strong>${escapeHtml(params.quotationId)}</strong>
                    </div>
                    <div class="meta-row">
                        <span>Issue date</span>
                        <strong>${escapeHtml(params.quotationDateTime)}</strong>
                    </div>
                    <div class="meta-row">
                        <span>Validity</span>
                        <strong>24 hours</strong>
                    </div>
                </div>
            </section>`;

  const summaryHtml = `
            <section class="summary-layout">
                <div class="note-card">
                    <div class="note-title">Notes</div>
                    <div class="note-line">This document is a quotation, not an invoice.</div>
                    <div class="note-line">Prices are valid only for the date shown above.</div>
                </div>
                <div class="totals-card">
                    <div class="total-row">
                        <span>Subtotal</span>
                        <strong>${money(params.subTotal)}</strong>
                    </div>
                    <div class="total-row">
                        <span>Discount (${percentText(params.discountPercent)}%)</span>
                        <strong class="discount-value">- ${money(params.discount)}</strong>
                    </div>
                    <div class="total-row">
                        <span>${taxLabel}</span>
                        <strong>${money(params.tax)}</strong>
                    </div>
                    <div class="grand-total">
                        <span class="grand-label">Total</span>
                        <strong class="grand-value">${money(params.total)}</strong>
                    </div>
                </div>
            </section>`;

  const pages = rowChunks.map((entries, pageIndex) => {
    const isFirstPage = pageIndex === 0;
    const isLastPage = pageIndex === totalPages - 1;
    const sectionCount = isFirstPage
      ? itemLabel
      : `Page ${pageIndex + 1} of ${totalPages}`;

    return `
    <div class="report-container">
        <div class="report-main">
            <header class="report-header">
                <div class="brand">
                    <img class="brand-logo" src="${escapeHtml(params.logoUrl)}" alt="${escapeHtml(params.footerCompany)}" />
                    <div class="company-tagline">Pure coconut oil · Sri Lanka</div>
                </div>
                <div class="doc-badge">
                    <div class="doc-title">Quotation</div>
                    <div class="doc-number">${escapeHtml(params.quotationId)}</div>
                    <div class="doc-date">${escapeHtml(params.quotationDateTime)}</div>
                </div>
            </header>

            ${
              isFirstPage
                ? metaGrid
                : `<div class="continuation-bar">
                    <span>Quotation continued</span>
                    <strong>${escapeHtml(params.quotationId)} · ${escapeHtml(params.customerName || "Customer")}</strong>
                </div>`
            }

            <section class="items-section">
                <div class="section-heading">
                    <div class="section-title">${isFirstPage ? "Quotation items" : "Quotation items (continued)"}</div>
                    <div class="section-count">${sectionCount}</div>
                </div>
                <div class="table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Description</th>
                                <th class="text-right">Qty</th>
                                <th class="text-right">Rate</th>
                                <th class="text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${buildRowsHtml(entries)}
                        </tbody>
                    </table>
                </div>
            </section>

            ${isLastPage ? summaryHtml : ""}
        </div>

        <footer class="report-footer">
            <div class="footer-conditions">
                <span class="footer-condition"><span class="footer-dot"></span>Conditions applied</span>
                <span class="footer-condition"><span class="footer-dot"></span>Valid only for 24 hours</span>
            </div>
            <div class="footer-thanks">Thank you for your business.</div>
            <div class="footer-credit">Developed by <strong>Dev09Solutions.com</strong></div>
            <div class="footer-meta">
                Page ${pageIndex + 1} of ${totalPages} · Computer-generated quotation
            </div>
        </footer>
    </div>`;
  });

  return { css, pages };
}

/** Resolves once every image inside the capture root has finished loading. */
async function waitForImages(root: HTMLElement) {
  const pending = Array.from(root.querySelectorAll("img"))
    .filter((image) => !image.complete)
    .map(
      (image) =>
        new Promise<void>((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        }),
    );

  await Promise.all(pending);
}

/** Generates the quotation as a modern A4 PDF: HTML is captured, then paginated. */
export async function generateQuotationPdf(
  params: {
    quotationId: string;
    quotationDateTime: string;
    customerName: string;
    customerContact: string;
    hasContact: boolean;
    rows: QuotationPdfRow[];
    subTotal: number;
    discountPercent: number;
    discount: number;
    taxRate: number;
    tax: number;
    total: number;
    footerCompany: string;
  },
): Promise<jsPDF> {
  const logoUrl = new URL(LOGO_PATH, window.location.href).href;
  const { css, pages } = buildQuotationHtml({ ...params, logoUrl });

  const container = document.createElement("div");
  container.id = PDF_ROOT_ID;
  container.setAttribute("aria-hidden", "true");
  container.style.position = "absolute";
  container.style.top = "0";
  container.style.left = "-10000px";
  container.style.width = `${A4_WIDTH_PX}px`;
  container.style.minHeight = `${A4_HEIGHT_PX}px`;
  container.style.backgroundColor = "#ffffff";

  const style = document.createElement("style");
  style.textContent = css;

  document.head.appendChild(style);
  document.body.appendChild(container);

  try {
    await document.fonts?.ready;

    const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
    const pageHeight = Math.round(A4_HEIGHT_PX * PDF_SCALE);
    let hasPdfPage = false;

    for (const pageBody of pages) {
      container.innerHTML = pageBody;
      await waitForImages(container);

      const canvas = await html2canvas(container, {
        backgroundColor: "#ffffff",
        logging: false,
        scale: PDF_SCALE,
        useCORS: true,
        width: A4_WIDTH_PX,
        windowWidth: A4_WIDTH_PX,
      });

      const sliceCount = Math.max(1, Math.ceil(canvas.height / pageHeight));

      for (let sliceIndex = 0; sliceIndex < sliceCount; sliceIndex += 1) {
        if (hasPdfPage) pdf.addPage();
        hasPdfPage = true;

        const sourceY = sliceIndex * pageHeight;
        const sourceHeight = Math.min(pageHeight, canvas.height - sourceY);
        const pageCanvas = document.createElement("canvas");

        pageCanvas.width = canvas.width;
        pageCanvas.height = pageHeight;

        const context = pageCanvas.getContext("2d");

        if (!context) {
          throw new Error("Could not prepare the quotation page.");
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        context.drawImage(
          canvas,
          0,
          sourceY,
          canvas.width,
          sourceHeight,
          0,
          0,
          canvas.width,
          sourceHeight,
        );

        pdf.addImage(
          pageCanvas.toDataURL("image/jpeg", 0.95),
          "JPEG",
          0,
          0,
          595.28,
          841.89,
        );
      }
    }

    return pdf;
  } finally {
    container.remove();
    style.remove();
  }
}
