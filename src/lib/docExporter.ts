import { jsPDF } from "jspdf";
import { SavedDocument } from "../types";

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
}

/**
 * Downloads formatted text content as a clean PDF document.
 */
export function exportPDF(title: string, content: string) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxLineWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(11, 37, 77); // Deep Navy #0B254D
  doc.rect(0, 0, pageWidth, 25, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("ZION DIGITAL ACADEMIC LEDGER", margin, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Official Course Publication - Verified Tutor Document", margin, 18);

  // Document Title
  let currentY = 35;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);

  const titleLines = doc.splitTextToSize(title || "Untitled Document", maxLineWidth);
  doc.text(titleLines, margin, currentY);
  currentY += titleLines.length * 8 + 4;

  // Divider
  doc.setDrawColor(21, 94, 239);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 8;

  // Document Content
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);

  const paragraphs = (content || "No text provided.").split("\n");

  paragraphs.forEach((paragraph) => {
    if (!paragraph.trim()) {
      currentY += 4;
      return;
    }

    const lines = doc.splitTextToSize(paragraph, maxLineWidth);

    if (currentY + lines.length * 6 > pageHeight - margin) {
      doc.addPage();
      currentY = margin + 10;

      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`${title} - Continued`, margin, margin);
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
    }

    doc.text(lines, margin, currentY);
    currentY += lines.length * 6 + 3;
  });

  const pageCount = doc.internal.pages.length - 1;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${i} of ${pageCount} - Zion Digital School`, pageWidth / 2, pageHeight - 8, { align: "center" });
  }

  const safeFilename = (title || "document").toLowerCase().replace(/[^a-z0-9]/g, "_") + ".pdf";
  doc.save(safeFilename);
}

/**
 * Downloads formatted text as a Word document (.docx) compatible file.
 */
export function exportWordDoc(title: string, content: string) {
  const safeTitle = escapeHtml(title || "Zion_Document");
  const formattedText = (content || "No text provided.")
    .split("\n")
    .map((line) => `<p style="font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #1e293b; margin-bottom: 8pt;">${escapeHtml(line) || "&nbsp;"}</p>`)
    .join("");

  const wordDocumentHTML = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${safeTitle}</title>
      <style>
        body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; margin: 1in; padding: 0; }
        h1 { color: #0b254d; font-size: 22pt; margin-bottom: 12pt; border-bottom: 2px solid #155eef; padding-bottom: 6pt; }
        .header-meta { font-size: 9pt; color: #64748b; margin-bottom: 18pt; text-transform: uppercase; font-weight: bold; }
        .footer { margin-top: 30pt; font-size: 9pt; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 8pt; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header-meta">ZION DIGITAL SCHOOL - OFFICIAL COURSE NOTES</div>
      <h1>${safeTitle}</h1>
      <div class="content">${formattedText}</div>
      <div class="footer">Published via Zion Digital Tutor Publisher</div>
    </body>
    </html>
  `;

  const blob = new Blob(["\ufeff" + wordDocumentHTML], {
    type: "application/msword;charset=utf-8",
  });

  const safeFilename = (title || "document").toLowerCase().replace(/[^a-z0-9]/g, "_") + ".docx";
  triggerBlobDownload(blob, safeFilename);
}

/**
 * Downloads formatted text as a self-contained multi-slide HTML presentation deck (.html).
 */
export function exportSlidesDeck(title: string, content: string) {
  const safeTitle = title || "Course Presentation";
  const rawLines = (content || "").split("\n");
  const slides: { heading: string; bullets: string[] }[] = [];

  let currentSlide: { heading: string; bullets: string[] } = {
    heading: safeTitle,
    bullets: [],
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const isHeading = /^#{1,4}\s+/.test(trimmed) || (/^[A-Z0-9\s:-]{6,60}$/.test(trimmed) && !trimmed.includes("."));
    if (isHeading) {
      if (currentSlide.bullets.length > 0 || slides.length === 0) {
        if (currentSlide.bullets.length > 0) slides.push(currentSlide);
      }
      currentSlide = {
        heading: trimmed.replace(/^#{1,4}\s+/, ""),
        bullets: [],
      };
    } else {
      const cleaned = trimmed.replace(/^[-*•]\s+/, "");
      currentSlide.bullets.push(cleaned);
      if (currentSlide.bullets.length >= 6) {
        slides.push(currentSlide);
        currentSlide = {
          heading: `${currentSlide.heading} (Continued)`,
          bullets: [],
        };
      }
    }
  }
  if (currentSlide.bullets.length > 0 || slides.length === 0) {
    slides.push(currentSlide);
  }

  const slidesHtml = slides
    .map(
      (s, idx) => `
      <section class="slide ${idx === 0 ? "active" : ""}" data-index="${idx}">
        <div class="slide-header">
          <span class="badge">Slide ${idx + 1} of ${slides.length}</span>
          <span class="brand">Zion Digital School</span>
        </div>
        <h2>${escapeHtml(s.heading)}</h2>
        <ul>
          ${
            s.bullets.length > 0
              ? s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")
              : `<li>Key study summary for ${escapeHtml(safeTitle)}</li>`
          }
        </ul>
      </section>`
    )
    .join("\n");

  const deckHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(safeTitle)} - Slides</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0b254d; color: #0f172a; display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .slide { display: none; width: 100%; max-width: 920px; min-height: 480px; background: #ffffff; border-radius: 20px; padding: 40px; box-shadow: 0 24px 60px rgba(0,0,0,0.35); border-top: 8px solid #f5b82e; }
    .slide.active { display: flex; flex-direction: column; justify-content: flex-start; }
    .slide-header { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #155eef; margin-bottom: 20px; }
    .brand { color: #64748b; }
    h2 { margin: 0 0 24px 0; font-size: 28px; color: #0b254d; line-height: 1.25; }
    ul { margin: 0; padding-left: 22px; display: grid; gap: 14px; font-size: 18px; line-height: 1.5; color: #334155; }
    footer { padding: 16px 24px; display: flex; justify-content: center; gap: 12px; background: rgba(0,0,0,0.2); }
    button { background: #f5b82e; color: #0b254d; border: 0; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 14px; }
    button:hover { background: #e5a91e; }
    @media print {
      body { background: #fff; }
      footer { display: none; }
      .slide { display: flex !important; page-break-after: always; box-shadow: none; border: 1px solid #cbd5e1; margin-bottom: 20px; }
    }
  </style>
</head>
<body>
  <main>${slidesHtml}</main>
  <footer>
    <button type="button" onclick="step(-1)">Previous Slide</button>
    <button type="button" onclick="step(1)">Next Slide</button>
    <button type="button" onclick="window.print()">Print / Save PDF</button>
  </footer>
  <script>
    let cur = 0;
    const slides = Array.from(document.querySelectorAll('.slide'));
    function show(i) {
      cur = Math.max(0, Math.min(slides.length - 1, i));
      slides.forEach((s, idx) => s.classList.toggle('active', idx === cur));
    }
    function step(d) { show(cur + d); }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([deckHtml], { type: "text/html;charset=utf-8" });
  const safeFilename = safeTitle.toLowerCase().replace(/[^a-z0-9]/g, "_") + "_slides.html";
  triggerBlobDownload(blob, safeFilename);
}

/**
 * Downloads structured lecture notes or tabular rows as a UTF-8 CSV spreadsheet (.csv)
 * compatible with Excel, LibreOffice Calc, and Google Sheets.
 */
export function exportSheetCsv(title: string, content: string) {
  const safeTitle = title || "Course_Sheet";
  const csvEscape = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;

  const rows: string[][] = [["Section", "Topic / Point", "Details"]];
  let currentSection = safeTitle;

  const lines = (content || "").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Parse markdown table row if present
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      if (cells.every((c) => /^[-:]+$/.test(c))) continue;
      rows.push([
        currentSection,
        cells[0] || "",
        cells.slice(1).join(" | "),
      ]);
      continue;
    }

    if (/^#{1,4}\s+/.test(line)) {
      currentSection = line.replace(/^#{1,4}\s+/, "");
      continue;
    }

    const cleaned = line.replace(/^[-*•\d+.)]+\s*/, "");
    const colonIdx = cleaned.indexOf(":");
    if (colonIdx > 1 && colonIdx < 60) {
      rows.push([
        currentSection,
        cleaned.slice(0, colonIdx).trim(),
        cleaned.slice(colonIdx + 1).trim(),
      ]);
    } else {
      rows.push([currentSection, "Note", cleaned]);
    }
  }

  const csvBody = rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff" + csvBody], { type: "text/csv;charset=utf-8" });
  const safeFilename = safeTitle.toLowerCase().replace(/[^a-z0-9]/g, "_") + "_sheet.csv";
  triggerBlobDownload(blob, safeFilename);
}

/**
 * Normalizes text for jsPDF standard fonts by replacing common Unicode punctuation
 * and stripping emojis/non-WinAnsi symbols so PDF rendering stays crisp.
 */
function sanitizePdfText(raw: string): string {
  return String(raw || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF\u25AA]/g, "-")
    .replace(/\r\n/g, "\n")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .trim();
}

export interface ExportVaultSummariesOptions {
  title?: string;
  subtitle?: string;
  exportedBy?: string;
  filename?: string;
}

/**
 * Exports one or more SavedDocument records from the document vault into a clean,
 * structured, downloadable PDF file using jsPDF.
 */
export function exportVaultSummariesPDF(
  documents: SavedDocument[],
  options: ExportVaultSummariesOptions = {}
): { success: boolean; exportedCount: number; filename: string } {
  if (!Array.isArray(documents) || documents.length === 0) {
    return { success: false, exportedCount: 0, filename: "" };
  }

  const isBatch = documents.length > 1;
  const reportTitle = sanitizePdfText(
    options.title ||
      (isBatch ? "Document Vault - Saved Summaries" : documents[0].title || "Saved Summary")
  );
  const reportSubtitle = sanitizePdfText(
    options.subtitle ||
      (isBatch
        ? `Compiled Summary Collection (${documents.length} Saved Documents)`
        : `Folder: ${documents[0].folder || "General"} | Date: ${documents[0].date || "N/A"}`)
  );
  const exportedBy = sanitizePdfText(options.exportedBy || "Zion Digital Studio Member");
  const exportDateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const maxLineWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 20;

  doc.setProperties({
    title: reportTitle,
    subject: "Zion Digital Document Studio - Saved Summaries Export",
    author: exportedBy,
  });

  const drawRunningHeader = (isFirstPage: boolean) => {
    if (isFirstPage) {
      // Clean navy institutional top banner
      doc.setFillColor(11, 37, 77);
      doc.rect(0, 0, pageWidth, 28, "F");

      // Subtle gold accent line under banner
      doc.setFillColor(245, 184, 46);
      doc.rect(0, 28, pageWidth, 1.2, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("ZION DIGITAL DOCUMENT STUDIO", margin, 13);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(226, 232, 240);
      doc.text("SAVED SUMMARIES & DOCUMENT VAULT EXPORT", margin, 20);
      doc.text(`Exported: ${exportDateStr}`, pageWidth - margin, 20, { align: "right" });
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("ZION DIGITAL DOCUMENT STUDIO - SAVED SUMMARIES", margin, 12);
      doc.text(reportTitle.slice(0, 48), pageWidth - margin, 12, { align: "right" });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, 14.5, pageWidth - margin, 14.5);
    }
  };

  drawRunningHeader(true);
  let currentY = 39;

  const ensureSpace = (neededMm: number) => {
    if (currentY + neededMm > bottomLimit) {
      doc.addPage();
      drawRunningHeader(false);
      currentY = 22;
    }
  };

  // Title block
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(reportTitle, maxLineWidth);
  doc.text(titleLines, margin, currentY);
  currentY += titleLines.length * 7.5 + 2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const subtitleLines = doc.splitTextToSize(reportSubtitle, maxLineWidth);
  doc.text(subtitleLines, margin, currentY);
  currentY += subtitleLines.length * 5 + 2;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Prepared for: ${exportedBy}  |  Generated on: ${exportDateStr}`, margin, currentY);
  currentY += 5;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 8;

  // Table of Contents for batch exports
  if (isBatch) {
    ensureSpace(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(11, 37, 77);
    doc.text("INCLUDED SUMMARIES", margin, currentY);
    currentY += 6;

    documents.forEach((item, index) => {
      ensureSpace(7);
      const itemTitle = sanitizePdfText(item.title || `Untitled Summary ${index + 1}`);
      const itemMeta = sanitizePdfText(
        `[${item.folder || "General"}] ${item.date || ""}`
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      const tocLine = doc.splitTextToSize(`${index + 1}. ${itemTitle}  -  ${itemMeta}`, maxLineWidth);
      doc.text(tocLine, margin + 2, currentY);
      currentY += tocLine.length * 4.8 + 1;
    });

    currentY += 4;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 9;
  }

  // Render each saved document/summary
  documents.forEach((item, idx) => {
    const cleanTitle = sanitizePdfText(item.title || `Untitled Document ${idx + 1}`);
    const cleanFolder = sanitizePdfText(item.folder || "General");
    const cleanDate = sanitizePdfText(item.date || "N/A");
    const cleanType = sanitizePdfText((item.type || "doc").toUpperCase());
    const cleanSize = sanitizePdfText(item.fileSize || "N/A");

    ensureSpace(24);

    // Section card header bar for each summary
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, currentY - 4, maxLineWidth, 14, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(11, 37, 77);
    const headerPrefix = isBatch ? `${idx + 1}. ` : "";
    const wrappedSectionTitle = doc.splitTextToSize(`${headerPrefix}${cleanTitle}`, maxLineWidth - 6);
    doc.text(wrappedSectionTitle[0], margin + 3, currentY + 1.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Folder: ${cleanFolder}  |  Type: ${cleanType}  |  Date: ${cleanDate}  |  Size: ${cleanSize}`,
      margin + 3,
      currentY + 6.8
    );

    currentY += 15;

    // Resolve readable body text
    const rawContent = String(item.content || "");
    const resolvedBody = rawContent.startsWith("data:")
      ? `Attached ${cleanType} file stored in vault (${cleanSize}). Preview binary omitted from text summary export.`
      : sanitizePdfText(rawContent) || "No text content recorded for this summary.";

    const lines = resolvedBody.split("\n");
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        currentY += 3.2;
        continue;
      }

      const isH1 = /^#\s+/.test(trimmed);
      const isH2 = /^##\s+/.test(trimmed);
      const isH3 = /^###\s+/.test(trimmed) || /^(CHAPTER|TOPIC|MODULE|SECTION)\b/i.test(trimmed);
      const isBullet = /^[-*]\s+/.test(trimmed);

      if (isH1 || isH2 || isH3) {
        const headingText = trimmed.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, "");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(isH1 ? 12 : isH2 ? 11 : 10.5);
        doc.setTextColor(isH1 ? 153 : 11, isH1 ? 27 : 37, isH1 ? 27 : 77);
        const wrapped = doc.splitTextToSize(headingText, maxLineWidth);
        ensureSpace(wrapped.length * 5.2 + 3);
        doc.text(wrapped, margin, currentY);
        currentY += wrapped.length * 5.2 + 2;
      } else if (isBullet) {
        const bulletText = trimmed.replace(/^[-*]\s+/, "").replace(/\*\*(.*?)\*\*/g, "$1");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(51, 65, 85);
        const wrapped = doc.splitTextToSize(`- ${bulletText}`, maxLineWidth - 4);
        ensureSpace(wrapped.length * 4.8 + 1.5);
        doc.text(wrapped, margin + 3, currentY);
        currentY += wrapped.length * 4.8 + 1.5;
      } else {
        const cleanParagraph = trimmed.replace(/\*\*(.*?)\*\*/g, "$1");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(51, 65, 85);
        const wrapped = doc.splitTextToSize(cleanParagraph, maxLineWidth);
        ensureSpace(wrapped.length * 4.8 + 2);
        doc.text(wrapped, margin, currentY);
        currentY += wrapped.length * 4.8 + 2;
      }
    }

    // Highlight tags if present
    if (Array.isArray(item.highlights) && item.highlights.length > 0) {
      ensureSpace(12);
      currentY += 2;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text("KEY HIGHLIGHTS:", margin, currentY);
      currentY += 4.5;

      item.highlights.forEach((hl) => {
        const hlText = sanitizePdfText(hl.text);
        if (!hlText) return;
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const wrapped = doc.splitTextToSize(`- "${hlText}"`, maxLineWidth - 4);
        ensureSpace(wrapped.length * 4.5 + 1.5);
        doc.text(wrapped, margin + 3, currentY);
        currentY += wrapped.length * 4.5 + 1.5;
      });
    }

    if (idx < documents.length - 1) {
      currentY += 5;
      ensureSpace(8);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.line(margin, currentY, pageWidth - margin, currentY);
      currentY += 8;
    }
  });

  // Running footer with page numbers on every page
  const totalPages = doc.internal.pages.length - 1;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Zion Digital Document Studio - Vault Summary Export", margin, pageHeight - 9);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 9, {
      align: "right",
    });
  }

  const baseName =
    options.filename ||
    (isBatch
      ? `zion_saved_summaries_${new Date().toISOString().split("T")[0]}.pdf`
      : `${(documents[0].title || "saved_summary")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "") || "saved_summary"}.pdf`);

  const finalFilename = baseName.endsWith(".pdf") ? baseName : `${baseName}.pdf`;
  doc.save(finalFilename);

  return { success: true, exportedCount: documents.length, filename: finalFilename };
}

export interface ExportDraftSummaryOptions {
  title: string;
  content: string;
  folder?: string;
  authorName?: string;
  typography?: "serif" | "sans" | "mono";
  marginPreset?: "compact" | "normal" | "wide";
  highlights?: { id: string; text: string; color: string }[];
}

/**
 * Exports the active DocStudio editor draft or summary into a formatted,
 * paginated A4 PDF file using jsPDF.
 */
export function exportDraftSummaryPDF(
  options: ExportDraftSummaryOptions
): { success: boolean; filename: string } {
  const rawBody = String(options.content || "").trim();
  if (!rawBody) {
    return { success: false, filename: "" };
  }

  const cleanTitle = sanitizePdfText(options.title || "Untitled Document") || "Untitled Document";
  const cleanFolder = sanitizePdfText(options.folder || "General");
  const cleanAuthor = sanitizePdfText(options.authorName || "Zion Digital Studio Member");
  const cleanBody = sanitizePdfText(rawBody);
  const wordCount = cleanBody.split(/\s+/).filter(Boolean).length;
  const exportDateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const fontFamily =
    options.typography === "serif"
      ? "times"
      : options.typography === "mono"
      ? "courier"
      : "helvetica";

  const margin =
    options.marginPreset === "compact" ? 14 : options.marginPreset === "wide" ? 26 : 19;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxLineWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 20;

  doc.setProperties({
    title: cleanTitle,
    subject: "Zion Digital Document Studio Summary",
    author: cleanAuthor,
  });

  const drawHeader = (isFirstPage: boolean) => {
    if (isFirstPage) {
      doc.setFillColor(11, 37, 77);
      doc.rect(0, 0, pageWidth, 27, "F");

      doc.setFillColor(245, 184, 46);
      doc.rect(0, 27, pageWidth, 1.2, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12.5);
      doc.text("ZION DIGITAL DOCUMENT STUDIO", margin, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(226, 232, 240);
      doc.text("FORMATTED DRAFT & SUMMARY EXPORT", margin, 19);
      doc.text(exportDateStr, pageWidth - margin, 19, { align: "right" });
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("ZION DIGITAL DOCUMENT STUDIO", margin, 12);
      doc.text(cleanTitle.slice(0, 50), pageWidth - margin, 12, { align: "right" });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, 14.5, pageWidth - margin, 14.5);
    }
  };

  drawHeader(true);
  let currentY = 38;

  const ensureSpace = (neededMm: number) => {
    if (currentY + neededMm > bottomLimit) {
      doc.addPage();
      drawHeader(false);
      currentY = 22;
    }
  };

  // Title block
  doc.setFont(fontFamily, "bold");
  doc.setFontSize(19);
  doc.setTextColor(11, 37, 77);
  const titleLines = doc.splitTextToSize(cleanTitle, maxLineWidth);
  doc.text(titleLines, margin, currentY);
  currentY += titleLines.length * 7.5 + 2;

  // Metadata strip
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, currentY, maxLineWidth, 10, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Author: ${cleanAuthor}  |  Folder: ${cleanFolder}  |  Words: ${wordCount}  |  Date: ${exportDateStr}`,
    margin + 3,
    currentY + 6.3
  );
  currentY += 16;

  // Structured body content
  const lines = cleanBody.split("\n");
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      currentY += 3.5;
      continue;
    }

    const isH1 = /^#\s+/.test(trimmed);
    const isH2 = /^##\s+/.test(trimmed);
    const isH3 =
      /^###\s+/.test(trimmed) ||
      /^(CHAPTER|TOPIC|MODULE|SECTION|SUMMARY|CONCLUSION)\b/i.test(trimmed);
    const isBullet = /^[-*]\s+/.test(trimmed);

    if (isH1 || isH2 || isH3) {
      const headingText = trimmed.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, "");
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(isH1 ? 13 : isH2 ? 11.5 : 10.5);
      doc.setTextColor(isH1 ? 153 : 11, isH1 ? 27 : 37, isH1 ? 27 : 77);
      const wrapped = doc.splitTextToSize(headingText, maxLineWidth);
      ensureSpace(wrapped.length * 5.5 + 4);
      doc.text(wrapped, margin, currentY);
      currentY += wrapped.length * 5.5 + 2.5;
    } else if (isBullet) {
      const bulletText = trimmed.replace(/^[-*]\s+/, "").replace(/\*\*(.*?)\*\*/g, "$1");
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const wrapped = doc.splitTextToSize(`- ${bulletText}`, maxLineWidth - 4);
      ensureSpace(wrapped.length * 5 + 2);
      doc.text(wrapped, margin + 3, currentY);
      currentY += wrapped.length * 5 + 1.8;
    } else {
      const paragraphText = trimmed.replace(/\*\*(.*?)\*\*/g, "$1");
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const wrapped = doc.splitTextToSize(paragraphText, maxLineWidth);
      ensureSpace(wrapped.length * 5 + 2.5);
      doc.text(wrapped, margin, currentY);
      currentY += wrapped.length * 5 + 2.5;
    }
  }

  // Highlight tags section if present
  if (Array.isArray(options.highlights) && options.highlights.length > 0) {
    ensureSpace(16);
    currentY += 4;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(11, 37, 77);
    doc.text("KEY HIGHLIGHTS", margin, currentY);
    currentY += 5;

    options.highlights.forEach((hl) => {
      const hlText = sanitizePdfText(hl.text);
      if (!hlText) return;
      doc.setFont(fontFamily, "italic");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      const wrapped = doc.splitTextToSize(`- "${hlText}"`, maxLineWidth - 4);
      ensureSpace(wrapped.length * 4.8 + 1.5);
      doc.text(wrapped, margin + 3, currentY);
      currentY += wrapped.length * 4.8 + 1.5;
    });
  }

  const totalPages = doc.internal.pages.length - 1;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Zion Digital Publishers - Bungoma, Kenya", margin, pageHeight - 9);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 9, {
      align: "right",
    });
  }

  const safeBase =
    cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "document_summary";
  const finalFilename = `${safeBase}.pdf`;
  doc.save(finalFilename);

  return { success: true, filename: finalFilename };
}


