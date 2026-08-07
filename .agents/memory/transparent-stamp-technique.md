---
name: Transparent stamp technique
description: How borderless/background-free official margin stamps are rendered in pdf-stamp.ts across PDF, image, and Word/Excel formats.
---

# Transparent Official Margin Stamp Technique

## The rule
Never draw background rectangles, border rectangles, or coloured header strips as part of the official margin (هامش) overlay. The stamp must be a **pure text/image floating overlay** with zero solid background.

**Why:** The user explicitly requires that stamps look natively printed — no boxes, no borders, no backgrounds — on PDFs, images, and Word/Excel cover pages. Adding a solid background box defeats this.

## How to apply

### PDF stamps (`drawOfficialMarginBox` in `pdf-stamp.ts`)
- **White halo technique**: draw the same text 6× at ±0.6pt offsets in white at 0.72 opacity, then draw the main coloured text on top. This makes text legible on any document background without any background rectangle.
- Section dividers use `thickness: 0.3`, `opacity: 0.4` (hairline, not a box border).
- QR codes use `generateQrPng(text, size, true)` — the third argument enables transparent background (`#00000000` as the light colour).

### Image stamps (`stampImageFile` in `pdf-stamp.ts`)
- SVG overlay with **no background/border/shadow rectangles**.
- Uses SVG filter `feMorphology (dilate) → feFlood (white 88%) → feComposite → feMerge` to create a white halo around each text element.
- Font is **embedded as base64** in the SVG `<style>` block using `getArabicFontBytes(true)` so librsvg uses NotoNaskhArabic for correct Kurdish Sorani glyph shaping (not Arial/Helvetica which breaks Arabic).
- Signature image resized with `background: { r:0, g:0, b:0, alpha:0 }` to preserve PNG transparency.

### Word/Excel stamp cover (`createStampCoverPdf`)
- Creates a standalone A4 PDF certificate page — a green header bar is kept (it's the page title), but there is **no body background rectangle**.

### QR everywhere
- Always call `generateQrPng(text, size, true)` when embedding into existing documents/images. The `true` flag sets `color.light = "#00000000"` for a transparent PNG background.
- Only use `generateQrPng(text, size, false)` (or default) when a white background is intentional (standalone QR cards, etc.).

## Frontend drag preview (`DocumentSign.tsx`)
The drag overlay box body uses CSS `textShadow: "0 0 4px #fff, 0 0 4px #fff, 0 0 4px #fff"` to mirror the white-halo technique, and section dividers use `borderTop: "0.5px solid rgba(10,120,30,0.25)"` (hairline rule). No coloured `bg-*` classes on section divs.
