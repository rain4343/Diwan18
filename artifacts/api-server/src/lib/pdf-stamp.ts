/**
 * pdf-stamp.ts — Official PDF margin, signature, and date stamping utilities
 *
 * Handles:
 *  - Kurdish date formatting (ڕێکەوت: DD/MM/YYYY with Arabic-Indic numerals)
 *  - Official government margin box (هامش) with border, signer info, QR
 *  - RTL-aware right-aligned text placement
 *  - QR code embedding
 *  - Image (sharp) composite stamping
 */

import path from "path";
import fs from "fs";
import { PDFDocument, rgb, type PDFPage, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import sharp from "sharp";
import QRCode from "qrcode";

// ── Font paths & cache ─────────────────────────────────────────────────────
const FONT_PATH_REGULAR = path.join(process.cwd(), "fonts", "NotoNaskhArabic-Regular.ttf");
const FONT_PATH_BOLD    = path.join(process.cwd(), "fonts", "NotoNaskhArabic-Bold.ttf");
let _cachedRegular: Buffer | null = null;
let _cachedBold: Buffer | null = null;

export async function getArabicFontBytes(bold = false): Promise<Buffer> {
  if (bold) {
    if (!_cachedBold) _cachedBold = await fs.promises.readFile(FONT_PATH_BOLD);
    return _cachedBold;
  }
  if (!_cachedRegular) _cachedRegular = await fs.promises.readFile(FONT_PATH_REGULAR);
  return _cachedRegular;
}

// ── Kurdish numeral & date helpers ────────────────────────────────────────
/** Replace western digits 0-9 with Kurdish/Arabic-Indic numerals ٠-٩ */
export function toKurdishNumerals(s: string): string {
  return s.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

/**
 * Formats a Date as an official Kurdish administrative date string.
 * Output: "٢٥/٠٧/٢٠٢٦"  (no label prefix — label was removed per design decision)
 */
export function toKurdishDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  return toKurdishNumerals(`${dd}/${mm}/${yyyy}`);
}

/**
 * Formats a Date as a short Kurdish date+time for audit purposes.
 * Output: "٢٠٢٦/٠٧/٢٥  ١٤:٣٠"
 */
export function toKurdishDateTime(date: Date): string {
  const dd   = String(date.getDate()).padStart(2, "0");
  const mm   = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  const hh   = String(date.getHours()).padStart(2, "0");
  const min  = String(date.getMinutes()).padStart(2, "0");
  return toKurdishNumerals(`${yyyy}/${mm}/${dd}  ${hh}:${min}`);
}

// ── QR helpers ────────────────────────────────────────────────────────────
export async function generateQrPng(text: string, size = 140, transparentBg = false): Promise<Buffer> {
  const dataUrl = await QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    errorCorrectionLevel: "M",
    color: {
      dark:  "#0a3a12",
      light: transparentBg ? "#00000000" : "#ffffff",
    },
  });
  return Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ""), "base64");
}

export async function embedQrOnPdfPage(
  pdfDoc: PDFDocument,
  page: PDFPage,
  qrText: string,
  size = 64,
): Promise<void> {
  if (!qrText) return;
  const qrBuf  = await generateQrPng(qrText, size * 2, true);   // transparent background
  const qrImg  = await pdfDoc.embedPng(qrBuf);
  const { width: pageW } = page.getSize();
  page.drawImage(qrImg, { x: pageW - size - 10, y: 10, width: size, height: size });
}

// ── RTL text helpers ──────────────────────────────────────────────────────
/**
 * Draw right-aligned text.
 * x = the RIGHT edge where the text should end (visually the start for RTL readers).
 */
export function drawRtlText(
  page: PDFPage,
  text: string,
  opts: { rightEdge: number; y: number; font: PDFFont; size: number; color: ReturnType<typeof rgb> },
) {
  const w = opts.font.widthOfTextAtSize(text, opts.size);
  page.drawText(text, {
    x: opts.rightEdge - w,
    y: opts.y,
    font: opts.font,
    size: opts.size,
    color: opts.color,
  });
}

/**
 * Wrap a RTL text string into lines whose rendered width fits within maxWidth.
 * Returns at most maxLines lines.
 */
export function wrapRtlText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  maxLines = 8,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  outer: for (const word of words) {
    // Truncate any single word that exceeds maxWidth
    let safe = word;
    while (font.widthOfTextAtSize(safe, fontSize) > maxWidth && safe.length > 1) {
      safe = safe.slice(0, -1);
    }
    if (safe !== word) safe += "…";

    const candidate = current ? `${current} ${safe}` : safe;
    if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) break outer;
      }
      current = safe;
    } else {
      current = candidate;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

// ── Official margin box ────────────────────────────────────────────────────
export interface OfficialMarginOpts {
  /** Absolute path to the signer's signature PNG/JPG file, or null */
  sigAbsPath: string | null;
  /** Signer's full name */
  signerName: string;
  /** Signer's position/title (e.g. "بەڕێوەبەر") — shown below name */
  signerPosition?: string | null;
  /** Signer's department name — shown below position */
  signerDept?: string | null;
  /** هامش text; omit or null to skip */
  notesText?: string | null;
  /** Whether to show the date line */
  includeDate?: boolean;
  /** The signing date */
  date: Date;
  /** Verification string to encode in the QR; omit to skip QR */
  qrText?: string;
  /** Whether to embed a QR code in the box */
  includeQr?: boolean;
  /** Box top-left x in PDF points */
  boxX: number;
  /** Box top-left y in PDF points (pdf-lib Y is from bottom, so this is HIGHER value) */
  boxTopY: number;
  /** Width of the box in PDF points */
  boxW: number;
  pdfDoc: PDFDocument;
  page: PDFPage;
  boldFont: PDFFont;
}

/**
 * Draws a fully structured official government margin stamp box on a PDF page.
 *
 * Layout (RTL):
 *   ╔═══════════════════════════╗
 *   ║  ██ ئیمزای فەرمی ██      ║  ← green header
 *   ╠═══════════════════════════╣
 *   ║  [signature image]        ║
 *   ║  واژووکەر: {signerName}   ║
 *   ║  پۆست: {position}         ║
 *   ║  هۆبە: {dept}             ║
 *   ╠═══════════════════════════╣  (if notes)
 *   ║  هامش:                    ║
 *   ║  {notes lines}            ║
 *   ╠═══════════════════════════╣
 *   ║  ڕێکەوت: DD/MM/YYYY       ║
 *   ║  [QR code]                ║
 *   ╚═══════════════════════════╝
 *
 * Returns the total height of the drawn box (in PDF points).
 */
export async function drawOfficialMarginBox(opts: OfficialMarginOpts): Promise<number> {
  const {
    sigAbsPath, signerName, signerPosition, signerDept,
    notesText, includeDate = true, date, qrText, includeQr = true,
    boxX, boxTopY, boxW,
    pdfDoc, page, boldFont,
  } = opts;

  const GREEN      = rgb(0.02, 0.48, 0.12);
  const GREEN_DARK = rgb(0.01, 0.35, 0.09);
  const DARK       = rgb(0.08, 0.08, 0.08);
  const WHITE      = rgb(1, 1, 1);

  const PAD        = 6;           // internal padding (pts)
  const FS_LABEL   = 9;           // label font size
  const FS_VALUE   = 10;          // value font size
  const FS_HEADER  = 10;          // header font size
  const LINE_H     = 15;          // line height
  const HEADER_H   = 18;          // green header strip height
  const INNER_W    = boxW - PAD * 2;
  const rightEdge  = boxX + boxW - PAD;

  // ── Measure signature image ────────────────────────────────────────────
  let sigImg: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
  let sigDrawW = 0;
  let sigDrawH = 0;
  if (sigAbsPath && fs.existsSync(sigAbsPath)) {
    try {
      const sigBytes = await fs.promises.readFile(sigAbsPath);
      const ext = path.extname(sigAbsPath).toLowerCase();
      sigImg  = ext === ".png" ? await pdfDoc.embedPng(sigBytes) : await pdfDoc.embedJpg(sigBytes);
      const { width: iw, height: ih } = sigImg.size();
      const maxSigW = INNER_W;
      const maxSigH = 55;
      const scale   = Math.min(maxSigW / iw, maxSigH / ih, 1);
      sigDrawW = iw * scale;
      sigDrawH = ih * scale;
    } catch { /* skip unreadable signature */ }
  }

  // ── Notes lines ────────────────────────────────────────────────────────
  const noteLines = notesText?.trim()
    ? wrapRtlText(notesText.trim(), boldFont, FS_VALUE, INNER_W, 6)
    : [];

  // ── QR ─────────────────────────────────────────────────────────────────
  const QR_SIZE = includeQr && qrText ? Math.min(50, boxW - PAD * 2) : 0;

  // ── Calculate total box height ─────────────────────────────────────────
  let contentH = 0;

  // Signature section
  if (sigImg) contentH += sigDrawH + PAD;

  // Signer info lines: name, optional position, optional dept
  const infoLines: { label: string; value: string }[] = [
    { label: "واژووکەر:", value: signerName },
  ];
  if (signerPosition?.trim()) infoLines.push({ label: "پۆست:", value: signerPosition.trim() });
  if (signerDept?.trim())     infoLines.push({ label: "هۆبە:", value: signerDept.trim() });
  contentH += infoLines.length * LINE_H + PAD;

  // Divider + notes
  if (noteLines.length > 0) {
    contentH += 2 + PAD;                             // divider
    contentH += noteLines.length * LINE_H + PAD;
  }

  // Divider + date
  if (includeDate) {
    contentH += 2 + PAD;
    contentH += LINE_H + PAD;
  }

  // QR
  if (QR_SIZE > 0) contentH += QR_SIZE + PAD;

  const totalH = HEADER_H + contentH + PAD;

  // ── Transparent borderless overlay — no background, no border ─────────
  //
  // Every text element gets a white "halo" (±0.6 pt offsets at 0.72 opacity)
  // so the stamp remains crisp and legible on any document background colour,
  // with NO solid background rectangle, NO border, and NO box of any kind.

  /** Draw text with a white readability halo then the main colour on top. */
  function halo(
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color: ReturnType<typeof rgb>,
    opacity = 1.0,
  ): void {
    const d = 0.6;
    for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, d]]) {
      page.drawText(text, { x: x + dx, y: y + dy, font: boldFont, size: fontSize, color: WHITE, opacity: 0.72 });
    }
    page.drawText(text, { x, y, font: boldFont, size: fontSize, color, opacity });
  }

  /** Right-edge-aligned text with white halo. */
  function haloRtl(
    text: string,
    rightEdgeX: number,
    y: number,
    fontSize: number,
    color: ReturnType<typeof rgb>,
  ): void {
    const w = boldFont.widthOfTextAtSize(text, fontSize);
    halo(text, rightEdgeX - w, y, fontSize, color);
  }

  // ── Content cursor (starts just below header gap) ─────────────────────
  let curY = boxTopY - HEADER_H - PAD;

  // ── Signature image (PNG alpha channel renders transparently in PDF) ───
  if (sigImg && sigDrawW > 0) {
    const sigX = boxX + (boxW - sigDrawW) / 2;
    page.drawImage(sigImg, { x: sigX, y: curY - sigDrawH, width: sigDrawW, height: sigDrawH });
    curY -= sigDrawH + PAD;
  }

  // ── Signer info lines — value only, no label prefix ───────────────────
  for (const { value } of infoLines) {
    let displayVal = value;
    while (boldFont.widthOfTextAtSize(displayVal, FS_LABEL) > INNER_W && displayVal.length > 2) {
      displayVal = displayVal.slice(0, -1);
    }
    if (displayVal !== value) displayVal += "…";
    haloRtl(displayVal, rightEdge, curY - FS_LABEL, FS_LABEL, DARK);
    curY -= LINE_H;
  }
  curY -= PAD;

  // ── Notes section ──────────────────────────────────────────────────────
  if (noteLines.length > 0) {
    // Hairline rule — thin and semi-transparent, not a box border
    page.drawLine({
      start: { x: boxX + PAD, y: curY },
      end:   { x: boxX + boxW - PAD, y: curY },
      thickness: 0.3,
      color: GREEN,
      opacity: 0.4,
    });
    curY -= 2 + PAD;

    for (const line of noteLines) {
      haloRtl(line, rightEdge, curY - FS_VALUE, FS_VALUE, DARK);
      curY -= LINE_H;
    }
    curY -= PAD;
  }

  // ── Date section ───────────────────────────────────────────────────────
  if (includeDate) {
    page.drawLine({
      start: { x: boxX + PAD, y: curY },
      end:   { x: boxX + boxW - PAD, y: curY },
      thickness: 0.3,
      color: GREEN,
      opacity: 0.4,
    });
    curY -= 2 + PAD;

    const dateStr = toKurdishDate(date);
    haloRtl(dateStr, rightEdge, curY - FS_VALUE, FS_VALUE, GREEN);
    curY -= LINE_H + PAD;
  }

  // ── QR code (transparent background) ──────────────────────────────────
  if (QR_SIZE > 0 && qrText) {
    const qrBuf = await generateQrPng(qrText, QR_SIZE * 2, true);
    const qrImg = await pdfDoc.embedPng(qrBuf);
    const qrX   = boxX + (boxW - QR_SIZE) / 2;
    page.drawImage(qrImg, { x: qrX, y: curY - QR_SIZE, width: QR_SIZE, height: QR_SIZE });
  }

  return totalH;
}

// ── Image stamp (sharp) ────────────────────────────────────────────────────
export interface StampImageOpts {
  imgAbsPath: string;
  sigAbsPath: string | null;
  signerName?: string;
  signerPosition?: string | null;
  notes: string | null;
  date: Date;
  qrText: string;
  includeQr: boolean;
}

/**
 * Composites an official margin stamp onto a JPG/PNG image using sharp.
 *
 * Design: completely transparent overlay — NO background box, NO border,
 * NO shadow rectangle. Text is rendered with an SVG white-halo filter
 * (feMorphology + feFlood) so it remains legible on any image background.
 * The embedded NotoNaskhArabic font ensures correct Kurdish Sorani shaping.
 *
 * Returns the stamped image as a JPEG Buffer.
 */
export async function stampImageFile(opts: StampImageOpts): Promise<Buffer> {
  const { imgAbsPath, sigAbsPath, signerName, signerPosition, notes, date, qrText, includeQr } = opts;

  const imgSharp = sharp(imgAbsPath);
  const meta     = await imgSharp.metadata();
  const W        = meta.width  ?? 800;
  const H        = meta.height ?? 1000;

  const MARGIN  = Math.max(10, Math.round(W * 0.018));
  const STAMP_W = Math.round(W * 0.38);
  const QR_SIZE = Math.round(STAMP_W * 0.28);
  const FS      = Math.max(12, Math.round(W / 70));
  const LINE_H  = Math.round(FS * 1.6);
  const LABEL_H = Math.round(LINE_H * 1.3); // "ئیمزای فەرمی" header line

  const dateStr = toKurdishDate(date);

  // Embed font as base64 so librsvg uses the correct Arabic/Kurdish glyphs
  const fontBytes  = await getArabicFontBytes(true);
  const fontB64    = fontBytes.toString("base64");

  interface TextLine { text: string; bold?: boolean; isDate?: boolean }
  const textLines: TextLine[] = [];
  if (signerName)     textLines.push({ text: signerName, bold: true });
  if (signerPosition) textLines.push({ text: signerPosition });
  if (notes?.trim()) {
    const words = notes.trim().split(/\s+/);
    let cur = "";
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (cand.length > 28) { if (cur) textLines.push({ text: cur }); cur = w; }
      else cur = cand;
      if (textLines.length >= 8) break;
    }
    if (cur && textLines.length < 9) textLines.push({ text: cur });
  }
  textLines.push({ text: dateStr, bold: true, isDate: true });

  const sigExists  = !!(sigAbsPath && fs.existsSync(sigAbsPath));
  const sigDrawH   = sigExists ? Math.round(STAMP_W * 0.28) : 0;
  const textBlockH = textLines.length * LINE_H + MARGIN;
  const qrBlockH   = includeQr ? QR_SIZE + MARGIN : 0;
  const stampH     = MARGIN + LABEL_H + sigDrawH + textBlockH + qrBlockH;

  // Traditional stamp position: bottom-left margin of the document
  const stampX = MARGIN;
  const stampY = H - MARGIN - stampH;

  const svgEsc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const textRightX = stampX + STAMP_W - MARGIN;

  // Build text elements — RTL, right-anchored, with white-halo filter
  const svgTextEls = textLines.map((line, i) => {
    const y      = stampY + MARGIN + LABEL_H + sigDrawH + (i + 1) * LINE_H;
    const weight = line.bold ? "bold" : "normal";
    const fill   = line.isDate ? "#0a5a18" : line.bold ? "#0a3a12" : "#111111";
    return (
      `<text x="${textRightX}" y="${y}" ` +
      `font-size="${FS}" fill="${fill}" font-weight="${weight}" ` +
      `font-family="NotoKurdish,serif" ` +
      `direction="rtl" unicode-bidi="embed" text-anchor="end" ` +
      `filter="url(#halo)">${svgEsc(line.text)}</text>`
    );
  }).join("\n    ");

  // Thin separator above date line (last text item)
  const sepLineCount = textLines.length - 1;
  const sepY = stampY + MARGIN + LABEL_H + sigDrawH + sepLineCount * LINE_H + Math.round(LINE_H * 0.15);

  // Header "ئیمزای فەرمی" — bold, centred, no background strip
  const headerY = stampY + MARGIN + Math.round(LABEL_H * 0.78);

  const svgOverlay = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <style>
        @font-face {
          font-family: 'NotoKurdish';
          src: url('data:font/truetype;base64,${fontB64}') format('truetype');
        }
      </style>
      <!--
        White halo filter: dilate the text alpha mask, fill it white at 88% opacity,
        then composite the original coloured text on top.
        Result: clean coloured text readable on any background — zero background box.
      -->
      <filter id="halo" x="-10%" y="-20%" width="120%" height="140%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="thicken"/>
        <feFlood flood-color="white" flood-opacity="0.88" result="white"/>
        <feComposite in="white" in2="thicken" operator="in" result="outline"/>
        <feMerge>
          <feMergeNode in="outline"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- "ئیمزای فەرمی" header — plain bold text, centred, NO background strip -->
    <text x="${stampX + STAMP_W / 2}" y="${headerY}"
      font-size="${Math.round(FS * 1.1)}" fill="#0a4a14" font-weight="bold"
      font-family="NotoKurdish,serif"
      direction="rtl" unicode-bidi="embed" text-anchor="middle"
      filter="url(#halo)">ئیمزای فەرمی</text>

    <!-- Hairline rule above date — subtle, not a box border -->
    <line x1="${stampX + MARGIN}" y1="${sepY}"
          x2="${stampX + STAMP_W - MARGIN}" y2="${sepY}"
      stroke="#0a7a1e" stroke-width="0.8" stroke-opacity="0.4"/>

    <!-- Signer info + notes + date — RTL text with white halo -->
    ${svgTextEls}
  </svg>`;

  const composites: sharp.OverlayOptions[] = [
    { input: Buffer.from(svgOverlay), top: 0, left: 0, blend: "over" },
  ];

  // Signature image: resize preserving alpha so it composites transparently
  if (sigExists) {
    const sigBuf     = await fs.promises.readFile(sigAbsPath!);
    const sigResized = await sharp(sigBuf)
      .resize(STAMP_W, sigDrawH, { fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    composites.push({
      input: sigResized,
      top:   stampY + MARGIN + LABEL_H,
      left:  stampX,
      blend: "over",
    });
  }

  // QR code — transparent background (#00000000 light color)
  if (includeQr) {
    const qrBuf     = await generateQrPng(qrText, QR_SIZE * 2, true);
    const qrResized = await sharp(qrBuf).resize(QR_SIZE, QR_SIZE).png().toBuffer();
    composites.push({
      input: qrResized,
      top:   stampY + MARGIN + LABEL_H + sigDrawH + textBlockH,
      left:  stampX + Math.round((STAMP_W - QR_SIZE) / 2),
      blend: "over",
    });
  }

  return imgSharp
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .composite(composites)
    .jpeg({ quality: 92 })
    .toBuffer();
}

// ── Stamp cover PDF (for Word/Excel) ──────────────────────────────────────
export interface StampCoverOpts {
  docNumber: string;
  subject: string;
  signerName: string;
  signerPosition?: string | null;
  signerDept?: string | null;
  sigAbsPath: string | null;
  notes: string | null;
  date: Date;
  qrText: string;
  includeQr: boolean;
}

/**
 * Creates an A4 PDF stamp-certificate page for non-editable formats (Word, Excel).
 * Returns the PDF as Uint8Array.
 */
export async function createStampCoverPdf(opts: StampCoverOpts): Promise<Uint8Array> {
  const { docNumber, subject, signerName, signerPosition, signerDept,
          sigAbsPath, notes, date, qrText, includeQr } = opts;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  let boldFont: PDFFont;
  try { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(true)); }
  catch { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(false)); }

  const page   = pdfDoc.addPage([595, 842]); // A4
  const { width: W, height: H } = page.getSize();

  const GREEN      = rgb(0.02, 0.48, 0.12);
  const GREEN_DARK = rgb(0.01, 0.30, 0.08);
  const DARK       = rgb(0.08, 0.08, 0.08);
  const WHITE      = rgb(1, 1, 1);

  const FS     = 12;
  const LINE_H = 22;
  const RIGHT  = W - 40;   // right margin for RTL text

  // ── Full-width green header bar ────────────────────────────────────────
  page.drawRectangle({ x: 0, y: H - 62, width: W, height: 62, color: GREEN });
  const headerText  = "مۆهر و ئیمزای فەرمی";
  const headerTextW = boldFont.widthOfTextAtSize(headerText, 16);
  page.drawText(headerText, {
    x: W - 40 - headerTextW, y: H - 44,
    font: boldFont, size: 16, color: WHITE,
  });

  // Official sub-header (org name placeholder)
  const subHeader  = "بەڕێوەبەرایەتی پەروەردەی شارباژێر";
  const subHeaderW = boldFont.widthOfTextAtSize(subHeader, 10);
  page.drawText(subHeader, {
    x: W - 40 - subHeaderW, y: H - 58,
    font: boldFont, size: 10, color: rgb(0.85, 1, 0.85),
  });

  // No solid body background — keep the page clean and transparent

  let y = H - 84;

  // ── Document info table ────────────────────────────────────────────────
  const infoRows: [string, string][] = [
    ["ژمارەی نوسراو:", docNumber],
    ["بابەت:", subject.slice(0, 55)],
    ["واژووکەر:", signerName],
  ];
  if (signerPosition?.trim()) infoRows.push(["پۆست:", signerPosition.trim()]);
  if (signerDept?.trim())     infoRows.push(["هۆبە:", signerDept.trim()]);

  for (const [label, value] of infoRows) {
    const labelW = boldFont.widthOfTextAtSize(label, FS);
    page.drawText(label, { x: RIGHT - labelW, y, font: boldFont, size: FS, color: GREEN });
    const valW = boldFont.widthOfTextAtSize(value, FS);
    page.drawText(value, { x: RIGHT - labelW - 10 - valW, y, font: boldFont, size: FS, color: DARK });
    y -= LINE_H;
  }

  y -= 4;
  page.drawLine({ start: { x: 40, y }, end: { x: W - 40, y }, thickness: 0.8, color: rgb(0.7, 0.88, 0.7) });
  y -= LINE_H;

  // ── Notes block ────────────────────────────────────────────────────────
  if (notes?.trim()) {
    const labelW = boldFont.widthOfTextAtSize("هامش:", FS);
    page.drawText("هامش:", { x: RIGHT - labelW, y, font: boldFont, size: FS, color: GREEN });
    y -= LINE_H;

    const noteLines = wrapRtlText(notes.trim(), boldFont, FS, W - 80, 8);
    for (const line of noteLines) {
      const lineW = boldFont.widthOfTextAtSize(line, FS);
      page.drawText(line, { x: RIGHT - lineW, y, font: boldFont, size: FS, color: DARK });
      y -= LINE_H;
    }
    y -= 8;
    page.drawLine({ start: { x: 40, y }, end: { x: W - 40, y }, thickness: 0.8, color: rgb(0.7, 0.88, 0.7) });
    y -= LINE_H;
  }

  // ── Kurdish date ───────────────────────────────────────────────────────
  const dateStr  = toKurdishDate(date);
  const dateStrW = boldFont.widthOfTextAtSize(dateStr, FS);
  page.drawText(dateStr, { x: RIGHT - dateStrW, y, font: boldFont, size: FS, color: GREEN });
  y -= LINE_H + 8;

  // ── Signature image ────────────────────────────────────────────────────
  if (sigAbsPath && fs.existsSync(sigAbsPath)) {
    try {
      const sigBuf = await fs.promises.readFile(sigAbsPath);
      const ext    = path.extname(sigAbsPath).toLowerCase();
      const sigImg = ext === ".png"
        ? await pdfDoc.embedPng(sigBuf)
        : await pdfDoc.embedJpg(sigBuf);
      const { width: iw, height: ih } = sigImg.size();
      const scale  = Math.min(200 / iw, 95 / ih);
      const sw     = iw * scale;
      const sh     = ih * scale;
      page.drawImage(sigImg, { x: RIGHT - sw, y: y - sh, width: sw, height: sh });
      y -= sh + 16;
    } catch { /* skip unreadable sig */ }
  }

  // Official stamp box outline (right side)
  page.drawRectangle({
    x: RIGHT - 190, y: y - 4, width: 190, height: 4,
    color: GREEN_DARK,
  });
  const stampLabelW = boldFont.widthOfTextAtSize("مۆهری فەرمی", 9);
  page.drawText("مۆهری فەرمی", {
    x: RIGHT - stampLabelW, y: y - 16,
    font: boldFont, size: 9, color: GREEN,
  });

  // ── QR code (bottom-left, transparent background) ─────────────────────
  if (includeQr && qrText) {
    const qrBuf = await generateQrPng(qrText, 200, true);
    const qrImg = await pdfDoc.embedPng(qrBuf);
    const QR    = 85;
    page.drawImage(qrImg, { x: 45, y: 50, width: QR, height: QR });

    const qrLabel  = "رمزی تحقق";
    const qrLabelW = boldFont.widthOfTextAtSize(qrLabel, 8);
    page.drawText(qrLabel, { x: 45 + (QR - qrLabelW) / 2, y: 42, font: boldFont, size: 8, color: GREEN });
  }

  // ── Footer line ────────────────────────────────────────────────────────
  page.drawLine({ start: { x: 40, y: 40 }, end: { x: W - 40, y: 40 }, thickness: 0.8, color: GREEN, opacity: 0.4 });
  const footerText  = toKurdishDate(date);
  const footerTextW = boldFont.widthOfTextAtSize(footerText, 8);
  page.drawText(footerText, { x: W - 40 - footerTextW, y: 28, font: boldFont, size: 8, color: GREEN, opacity: 0.6 });

  return pdfDoc.save();
}

// ── embedSignElements ──────────────────────────────────────────────────────
const PREVIEW_W = 800;
const PREVIEW_H = 1131;

export interface SignElementOpts {
  pdfAbsPath: string;
  sigAbsPath: string | null;
  signerName: string;
  signerPosition?: string | null;
  signerDept?: string | null;
  /** pixel coords in the PREVIEW_W × PREVIEW_H canvas; undefined = default bottom-right */
  sigPx?: { x: number; y: number };
  notesText?: string | null;
  notesPx?: { x: number; y: number };
  includeDate?: boolean;
  datePx?: { x: number; y: number };
  date: Date;
  qrText?: string;
  includeQr?: boolean;
}

/**
 * Embeds the official margin box (signature + signer info + notes + Kurdish date + QR)
 * onto page 1 of a PDF at the user-specified position.
 */
export async function embedSignElements(opts: SignElementOpts): Promise<Uint8Array> {
  const {
    pdfAbsPath, sigAbsPath, signerName, signerPosition, signerDept,
    sigPx, notesText, includeDate = true, date, qrText, includeQr = true,
  } = opts;

  const pdfBytes = await fs.promises.readFile(pdfAbsPath);
  const pdfDoc   = await PDFDocument.load(pdfBytes);
  pdfDoc.registerFontkit(fontkit);

  let boldFont: PDFFont;
  try { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(true)); }
  catch { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(false)); }

  const pages  = pdfDoc.getPages();
  const page   = pages[0]; // sign page 1
  const { width: pageW, height: pageH } = page.getSize();

  /** Convert preview-pixel coords → PDF points (bottom-left origin) */
  function toPageCoords(px: number, py: number) {
    return {
      x: (px / PREVIEW_W) * pageW,
      // py is screen-top → convert to PDF bottom-left
      y: pageH - (py / PREVIEW_H) * pageH,
    };
  }

  // Determine where the top-left of the box lands in PDF space
  let boxX: number;
  let boxTopY: number;       // TOP of box in PDF coords (higher value)
  const BOX_W_FRAC = 200 / PREVIEW_W;
  const boxW       = BOX_W_FRAC * pageW;

  if (sigPx) {
    const c   = toPageCoords(sigPx.x, sigPx.y);
    boxX      = c.x;
    boxTopY   = c.y; // sigPx.y is screen-top of drag box → PDF Y (inverted)
  } else {
    // Default: bottom-right corner
    boxX    = pageW - boxW - 30;
    boxTopY = 300; // 300 pts from bottom ≈ one-third up the page
  }

  // Clamp box to page bounds
  boxX    = Math.max(0, Math.min(pageW - boxW, boxX));
  boxTopY = Math.min(pageH - 10, Math.max(50, boxTopY));

  await drawOfficialMarginBox({
    sigAbsPath, signerName, signerPosition, signerDept,
    notesText, includeDate, date,
    qrText: includeQr ? (qrText ?? "") : "",
    includeQr,
    boxX, boxTopY, boxW,
    pdfDoc, page, boldFont,
  });

  // Full-page QR at bottom-right corner (small, for verification)
  if (includeQr && qrText) {
    await embedQrOnPdfPage(pdfDoc, page, qrText, 56);
  }

  return pdfDoc.save();
}

// ── embedForwardStamp ──────────────────────────────────────────────────────
export interface ForwardStampOpts {
  pdfAbsPath: string;
  notes: string | null;
  sigAbsPath: string | null;
  signerName?: string;
  signerPosition?: string | null;
  signerDept?: string | null;
  date: Date;
  stampXFrac?: number;
  stampYFrac?: number;
  qrText?: string;
}

/**
 * Embeds a forwarding stamp (official margin box) onto the last page of a PDF.
 * When stampXFrac/stampYFrac are supplied the box is placed there on the last
 * existing page; otherwise a fresh blank page is appended.
 */
export async function embedForwardStamp(opts: ForwardStampOpts): Promise<Uint8Array> {
  const { pdfAbsPath, notes, sigAbsPath, signerName = "", signerPosition, signerDept,
          date, stampXFrac, stampYFrac, qrText } = opts;

  const placeOnExistingPage = stampXFrac !== undefined && stampYFrac !== undefined;

  const pdfBytes = await fs.promises.readFile(pdfAbsPath);
  const pdfDoc   = await PDFDocument.load(pdfBytes);
  pdfDoc.registerFontkit(fontkit);

  let boldFont: PDFFont;
  try { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(true)); }
  catch { boldFont = await pdfDoc.embedFont(await getArabicFontBytes(false)); }

  const srcPages   = pdfDoc.getPages();
  const { width: pageW, height: pageH } = srcPages[srcPages.length - 1].getSize();

  const stampPage  = placeOnExistingPage
    ? srcPages[srcPages.length - 1]
    : pdfDoc.addPage([pageW, pageH]);

  // Estimate box width as 35% of page width
  const boxW = pageW * 0.35;

  let boxX: number;
  let boxTopY: number;

  if (placeOnExistingPage) {
    boxX    = stampXFrac! * pageW;
    boxTopY = pageH - stampYFrac! * pageH;
  } else {
    // Centered on new page, starting near top
    boxX    = (pageW - boxW) / 2;
    boxTopY = pageH - 60;
  }

  await drawOfficialMarginBox({
    sigAbsPath, signerName, signerPosition, signerDept,
    notesText: notes, includeDate: true, date,
    qrText: qrText ?? "", includeQr: !!qrText,
    boxX, boxTopY, boxW,
    pdfDoc, page: stampPage, boldFont,
  });

  if (qrText) {
    await embedQrOnPdfPage(pdfDoc, stampPage, qrText);
  }

  return pdfDoc.save();
}
