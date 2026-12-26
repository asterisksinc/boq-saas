import {
  buildPresentationPages,
  formatPageBadge,
  formatRomanLabel,
  normalizeMoodBoard,
  type PresentationPage,
} from "./presentation";
import type {
  MoodBoard,
  MoodBoardImage,
  MoodBoardPresentationData,
} from "./types";

export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function imgPositionStyle(img?: MoodBoardImage | null): string {
  const x = img?.cropSettings?.x ?? 50;
  const y = img?.cropSettings?.y ?? 50;
  const zoom = img?.cropSettings?.zoom ?? 1;
  const transform = zoom && zoom !== 1 ? `transform:scale(${zoom.toFixed(2)});transform-origin:${x}% ${y}%;` : "";
  return `object-fit:cover;object-position:${x}% ${y}%;${transform}`;
}

export function getPresentationBaseCss(embeddedFontsCss?: string): string {
  const defaultFonts = embeddedFontsCss
    ? embeddedFontsCss
    : `
@font-face {
  font-family: 'Aldrich';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('/fonts/moodboard/aldrich-latin-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('/fonts/moodboard/inter-latin-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url('/fonts/moodboard/inter-latin-400-italic.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url('/fonts/moodboard/inter-latin-500-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url('/fonts/moodboard/inter-latin-600-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('/fonts/moodboard/inter-latin-700-normal.woff2') format('woff2');
}`;

  return `
${defaultFonts}

@page {
  size: 297mm 210mm;
  margin: 0;
}

* {
  box-sizing: border-box;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

html, body {
  margin: 0;
  padding: 0;
  background: #1C1C1C;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.mb-pres-sheet {
  width: 297mm;
  height: 210mm;
  position: relative;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
  background: #F4F3EF;
  color: #1B1B1B;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.mb-pres-sheet:last-child {
  page-break-after: auto;
  break-after: auto;
}

.mb-pres-sheet.is-dark {
  background: #1C1C1C;
  color: #FFFFFF;
}

.mb-pres-sheet.preset-modern-sans .mb-display-font {
  font-family: 'Inter', sans-serif !important;
  font-weight: 600 !important;
  letter-spacing: -0.02em !important;
}

.mb-pres-sheet.preset-editorial-serif .mb-display-font {
  font-family: Georgia, 'Times New Roman', serif !important;
  font-weight: 400 !important;
  letter-spacing: 0.01em !important;
}

.mb-display-font {
  font-family: 'Aldrich', 'Inter', sans-serif;
  font-weight: 400;
}

/* Header */
.mb-pres-header {
  position: relative;
  z-index: 5;
  height: 16mm;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 9.5mm;
  border-bottom: 0.6pt solid rgba(27, 27, 27, 0.42);
}

.mb-pres-sheet.is-dark .mb-pres-header,
.mb-pres-sheet.is-cover .mb-pres-header {
  border-bottom-color: rgba(255, 255, 255, 0.45);
  color: #FFFFFF;
}

.mb-pres-header-left {
  display: flex;
  align-items: center;
  gap: 3mm;
  min-width: 0;
  max-width: 110mm;
}

.mb-pres-header-logo {
  height: 6.5mm;
  width: auto;
  max-width: 24mm;
  object-fit: contain;
}

.mb-pres-header-company {
  font-size: 11pt;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mb-pres-header-right {
  display: flex;
  align-items: center;
  gap: 14mm;
  margin-left: auto;
}

.mb-pres-header-title {
  font-size: 10.5pt;
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 72mm;
}

.mb-pres-header-page {
  font-size: 10.5pt;
  font-weight: 400;
  white-space: nowrap;
  min-width: 18mm;
}

.mb-pres-header-mark {
  display: flex;
  flex-direction: column;
  gap: 3.5px;
  width: 13px;
  flex-shrink: 0;
}

.mb-pres-header-mark span {
  display: block;
  height: 1.1px;
  width: 100%;
  background: currentColor;
  opacity: 0.85;
}

/* Optional Footer */
.mb-pres-footer {
  position: absolute;
  left: 9.5mm;
  right: 9.5mm;
  bottom: 4.5mm;
  z-index: 5;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 9pt;
  opacity: 0.65;
  border-top: 0.5pt solid currentColor;
  padding-top: 2mm;
}

/* PAGE 1: Cover */
.mb-pres-cover-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: linear-gradient(135deg, #161616 0%, #272727 55%, #171717 100%);
}

.mb-pres-cover-bg img {
  width: 100%;
  height: 100%;
  display: block;
}

.mb-pres-cover-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    115deg,
    rgba(10, 10, 10, 0.72) 0%,
    rgba(10, 10, 10, 0.42) 52%,
    rgba(10, 10, 10, 0.52) 100%
  );
}

.mb-pres-cover-body {
  position: relative;
  z-index: 3;
  height: calc(210mm - 16mm);
  width: 100%;
}

.mb-pres-cover-title {
  position: absolute;
  left: 16mm;
  top: 72mm;
  max-width: 158mm;
  margin: 0;
  font-size: 38pt;
  line-height: 1.07;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #FFFFFF;
}

.mb-pres-cover-title.is-long {
  font-size: 30pt;
}

.mb-pres-cover-tagline {
  position: absolute;
  right: 16mm;
  top: 76mm;
  max-width: 82mm;
  margin: 0;
  text-align: right;
  font-size: 13.5pt;
  line-height: 1.32;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #F4F3EF;
}

.mb-pres-cover-bottom {
  position: absolute;
  left: 16mm;
  right: 16mm;
  bottom: 16mm;
  display: flex;
  flex-direction: column;
  gap: 2.5mm;
}

.mb-pres-cover-subtitle {
  margin: 0;
  font-size: 13pt;
  font-weight: 400;
  line-height: 1.35;
  color: #F2F1EC;
  max-width: 175mm;
}

.mb-pres-cover-meta {
  margin: 0;
  font-size: 8.8pt;
  color: rgba(255, 255, 255, 0.74);
  letter-spacing: 0.02em;
}

/* PAGE 2: About Studio */
.mb-pres-studio-wrap {
  position: relative;
  height: calc(210mm - 16mm);
  padding: 11.5mm 15.5mm 15mm 15.5mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.mb-pres-studio-top {
  display: grid;
  grid-template-columns: 100mm 1fr;
  gap: 14mm;
  align-items: start;
}

.mb-pres-studio-heading {
  margin: 0;
  font-size: 29pt;
  line-height: 1.07;
  letter-spacing: 0.01em;
  text-transform: uppercase;
}

.mb-pres-studio-paragraphs {
  display: flex;
  flex-direction: column;
  gap: 5.5mm;
  padding-top: 1mm;
}

.mb-pres-studio-p {
  margin: 0;
  font-size: 11pt;
  line-height: 1.48;
  opacity: 0.9;
}

.mb-pres-studio-bottom {
  display: grid;
  grid-template-columns: 96mm 1fr 68mm;
  gap: 14mm;
  align-items: end;
}

.mb-pres-studio-subhead {
  margin: 0 0 3.8mm 0;
  font-size: 10.5pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.mb-pres-studio-approach-text {
  margin: 0;
  font-size: 11pt;
  line-height: 1.48;
  opacity: 0.85;
  max-width: 78mm;
}

.mb-pres-studio-focus-list {
  margin: 0;
  padding-left: 4.5mm;
  font-size: 11pt;
  line-height: 1.56;
  opacity: 0.88;
}

.mb-pres-studio-img-box {
  width: 68mm;
  height: 70mm;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.14);
}

.mb-pres-studio-img-box img {
  width: 100%;
  height: 100%;
  display: block;
}

/* PAGES 3, 4, 5: Room Pages */
.mb-pres-room-wrap {
  height: calc(210mm - 16mm);
  padding: 6.5mm 15mm 9mm 9.5mm;
  display: flex;
  flex-direction: column;
}

.mb-pres-room-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8mm;
  margin-bottom: 4.5mm;
  min-height: 9mm;
}

.mb-pres-room-title {
  margin: 0;
  font-size: 20pt;
  font-weight: 400;
  line-height: 1.15;
}

.mb-pres-room-desc {
  margin: 0;
  font-size: 8.8pt;
  opacity: 0.72;
  max-width: 140mm;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mb-pres-room-grid-a {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.38fr 1.12fr 0.88fr;
  gap: 3.2mm;
}

.mb-pres-room-grid-a.count-3 {
  grid-template-columns: 1.38fr 1.12fr;
}

.mb-pres-room-grid-a.count-2 {
  grid-template-columns: 1.4fr 1fr;
}

.mb-pres-room-grid-a.count-1 {
  grid-template-columns: 1fr;
}

.mb-pres-room-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.mb-pres-room-stack {
  display: flex;
  flex-direction: column;
  gap: 3mm;
  min-height: 0;
  height: 100%;
}

.mb-pres-room-slot {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.mb-pres-room-img-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.12);
}

.mb-pres-room-img-wrap img {
  width: 100%;
  height: 100%;
  display: block;
}

.mb-pres-room-caption {
  height: 5.5mm;
  padding-top: 1.5mm;
  font-size: 10pt;
  font-weight: 400;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.88;
}

.mb-pres-room-grid-b {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4.5mm;
}

.mb-pres-room-grid-b.count-1 {
  grid-template-columns: 1fr;
}

.mb-pres-room-grid-4x4 {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 1fr;
  gap: 3.5mm;
}

.mb-pres-room-grid-split {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: 1fr;
  gap: 4mm;
}

/* PAGE 6: Materials */
.mb-pres-materials-wrap {
  height: calc(210mm - 16mm);
  padding: 6.5mm 14mm 10mm 9.5mm;
  display: flex;
  flex-direction: column;
}

.mb-pres-materials-heading {
  margin: 0 0 5.5mm 0;
  font-size: 20.5pt;
  font-weight: 400;
  line-height: 1.15;
}

.mb-pres-materials-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4.8mm 4.8mm;
  align-content: start;
}

.mb-pres-material-card {
  display: flex;
  flex-direction: column;
}

.mb-pres-material-img-wrap {
  width: 100%;
  height: 41.5mm;
  overflow: hidden;
  background: #2A2A2A;
}

.mb-pres-materials-grid.with-details .mb-pres-material-img-wrap {
  height: 35.5mm;
}

.mb-pres-material-img-wrap img {
  width: 100%;
  height: 100%;
  display: block;
}

.mb-pres-material-label {
  margin-top: 1.8mm;
  text-align: center;
  font-size: 10pt;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.92;
}

.mb-pres-material-sub {
  margin-top: 0.5mm;
  text-align: center;
  font-size: 9pt;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.65;
}

/* PAGE 7: Services split begins below the shared header */
.mb-pres-services-sheet {
  position: relative;
}

.mb-pres-services-bg-split {
  position: absolute;
  top: 16mm;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.78fr 1fr;
}

.mb-pres-services-left-pane {
  padding: 20mm 14mm 16mm 16mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.mb-pres-services-heading {
  margin: 0 0 10.5mm 0;
  font-size: 29pt;
  line-height: 1.06;
  text-transform: uppercase;
}

.mb-pres-services-sub {
  margin: 0 0 5.5mm 0;
  font-size: 10pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.mb-pres-services-rows {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.mb-pres-services-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 10mm;
  padding: 4mm 0;
  border-bottom: 0.6pt solid rgba(27, 27, 27, 0.24);
}

.mb-pres-sheet.is-dark .mb-pres-services-pair {
  border-bottom-color: rgba(255, 255, 255, 0.24);
}

.mb-pres-service-item {
  display: flex;
  align-items: baseline;
  gap: 6.5mm;
  min-width: 0;
}

.mb-pres-service-num {
  font-size: 10pt;
  font-weight: 400;
  opacity: 0.8;
  flex-shrink: 0;
  width: 6.5mm;
}

.mb-pres-service-text {
  min-width: 0;
}

.mb-pres-service-name {
  font-size: 10pt;
  font-weight: 400;
  line-height: 1.3;
  word-break: break-word;
}

.mb-pres-service-desc {
  margin-top: 0.8mm;
  font-size: 7.8pt;
  line-height: 1.3;
  opacity: 0.68;
}

.mb-pres-services-right-pane {
  position: relative;
  height: 100%;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.1);
}

.mb-pres-services-right-pane img {
  width: 100%;
  height: 100%;
  display: block;
}

.mb-pres-services-statement {
  position: absolute;
  top: 15mm;
  right: 12mm;
  max-width: 64mm;
  margin: 0;
  text-align: right;
  font-size: 10.5pt;
  font-weight: 700;
  line-height: 1.32;
  text-transform: uppercase;
  color: #1B1B1B;
  text-shadow: 0 1px 12px rgba(244, 243, 239, 0.85);
}

/* PAGE 8: Design Process */
.mb-pres-process-wrap {
  position: relative;
  height: calc(210mm - 16mm);
  padding: 13mm 17mm 0 17mm;
}

.mb-pres-process-heading {
  margin: 0 0 14mm 0;
  text-align: center;
  font-size: 29pt;
  line-height: 1.06;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.mb-pres-process-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8mm;
}

.mb-pres-process-step-head {
  display: flex;
  align-items: baseline;
  gap: 5.5mm;
  margin-bottom: 4.5mm;
}

.mb-pres-process-num {
  font-size: 10.5pt;
  font-weight: 400;
  opacity: 0.88;
}

.mb-pres-process-title {
  margin: 0;
  font-size: 10.5pt;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.mb-pres-process-desc {
  margin: 0;
  padding-left: 10.5mm;
  font-size: 8.6pt;
  line-height: 1.48;
  opacity: 0.78;
}

.mb-pres-process-gallery {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 67mm;
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-rows: 100%;
  align-items: stretch;
  gap: 2.5mm;
}

.mb-pres-process-gallery.count-2 {
  grid-template-columns: 1fr 1fr;
}

.mb-pres-process-gallery.count-1 {
  grid-template-columns: 1fr;
}

.mb-pres-process-gal-item {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: #2B2B2B;
}

.mb-pres-process-gal-item img {
  width: 100%;
  height: 100%;
  display: block;
}

/* PAGE 9: Contact / Closing */
.mb-pres-contact-wrap {
  height: calc(210mm - 16mm);
  padding: 13mm 16mm 14mm 16mm;
  display: grid;
  grid-template-columns: 1.28fr 0.92fr;
  gap: 22mm;
}

.mb-pres-contact-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
}

.mb-pres-contact-heading {
  margin: 0 0 5.5mm 0;
  font-size: 27pt;
  line-height: 1.08;
  text-transform: uppercase;
}

.mb-pres-contact-desc {
  margin: 0;
  font-size: 9.4pt;
  line-height: 1.5;
  opacity: 0.85;
  max-width: 105mm;
}

.mb-pres-contact-images {
  display: grid;
  grid-template-columns: 0.56fr 1fr;
  gap: 2.5mm;
  height: 68mm;
}

.mb-pres-contact-images.count-1 {
  grid-template-columns: 1fr;
}

.mb-pres-contact-img-box {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.14);
}

.mb-pres-contact-img-box img {
  width: 100%;
  height: 100%;
  display: block;
}

.mb-pres-contact-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: 2mm;
}

.mb-pres-contact-label-title {
  margin: 0 0 5mm 0;
  font-size: 15pt;
  font-weight: 600;
  text-transform: uppercase;
}

.mb-pres-contact-table {
  display: flex;
  flex-direction: column;
}

.mb-pres-contact-row {
  display: grid;
  grid-template-columns: 23mm 1fr;
  gap: 4mm;
  align-items: baseline;
  padding: 4.5mm 0;
  border-bottom: 0.6pt solid rgba(27, 27, 27, 0.28);
}

.mb-pres-sheet.is-dark .mb-pres-contact-row {
  border-bottom-color: rgba(255, 255, 255, 0.28);
}

.mb-pres-contact-key {
  font-size: 8.8pt;
  opacity: 0.72;
}

.mb-pres-contact-val {
  font-size: 11.5pt;
  font-weight: 400;
  word-break: break-word;
}

.mb-pres-contact-signoff {
  padding-bottom: 2mm;
}

.mb-pres-contact-company {
  margin: 0 0 1.8mm 0;
  font-size: 15.5pt;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.mb-pres-contact-tagline {
  margin: 0;
  font-size: 10pt;
  font-style: italic;
  opacity: 0.85;
}

.mb-pres-empty-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  border: 1px dashed rgba(128, 128, 128, 0.35);
  font-size: 10pt;
  opacity: 0.6;
  text-align: center;
  padding: 8mm;
}
`;
}

function renderHeaderHtml(
  p: MoodBoardPresentationData,
  boardTitle: string,
  page: PresentationPage,
  isCover: boolean
): string {
  if (p.pdfSettings.showHeader === false) return "";
  const company = escapeHtml(p.general.companyName || boardTitle || "Architecture Studio");
  const title = escapeHtml(boardTitle || "Moodboard Presentation");
  const logoHtml =
    p.general.companyLogo && !isCover
      ? `<img src="${escapeHtml(p.general.companyLogo)}" alt="" class="mb-pres-header-logo" />`
      : p.general.companyLogo && isCover
      ? `<img src="${escapeHtml(p.general.companyLogo)}" alt="" class="mb-pres-header-logo" />`
      : "";

  const pageBadge =
    !isCover && p.pdfSettings.showPageNumbers !== false
      ? `<span class="mb-pres-header-page">${escapeHtml(formatPageBadge(page.pageNumber))}</span>`
      : "";

  return `
    <header class="mb-pres-header">
      <div class="mb-pres-header-left">
        ${logoHtml}
        <span class="mb-pres-header-company">${company}</span>
      </div>
      <div class="mb-pres-header-right">
        <span class="mb-pres-header-title">${title}</span>
        ${pageBadge}
        <div class="mb-pres-header-mark" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
      </div>
    </header>
  `;
}

function renderFooterHtml(p: MoodBoardPresentationData, page: PresentationPage): string {
  if (!p.pdfSettings.showFooter) return "";
  const leftText = escapeHtml(
    p.pdfSettings.footerText?.trim() ||
      [p.general.companyName, p.general.referenceNumber].filter(Boolean).join("  |  ")
  );
  const rightText =
    p.pdfSettings.showPageNumbers !== false
      ? `Page ${page.pageNumber} of ${page.totalPages}`
      : "";
  return `
    <footer class="mb-pres-footer">
      <span>${leftText}</span>
      <span>${escapeHtml(rightText)}</span>
    </footer>
  `;
}

function renderCoverPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const coverSrc = board.coverImage || board.images?.[0]?.previewUrl || "";
  const pos = p.general.coverImagePosition || { x: 50, y: 50, zoom: 1 };
  const zoomStyle =
    pos.zoom && pos.zoom !== 1
      ? `transform:scale(${pos.zoom.toFixed(2)});transform-origin:${pos.x}% ${pos.y}%;`
      : "";
  const titleText = board.name || "Moodboard Presentation";
  const isLongTitle = titleText.length > 34;
  const tagline = p.general.subtitle || "";
  const subtitle = p.general.coverSubtitle || board.description || "";
  const metaParts = [
    board.projectName && board.projectName !== "Untitled Project" ? board.projectName : "",
    board.clientName && board.clientName !== "General Client" ? board.clientName : "",
    p.general.projectLocation || "",
    p.general.projectType || "",
    p.general.creationDate || "",
  ].filter(Boolean);

  return `
    <section class="mb-pres-sheet is-dark is-cover preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      <div class="mb-pres-cover-bg">
        ${
          coverSrc
            ? `<img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(titleText)}" style="object-fit:cover;object-position:${pos.x}% ${pos.y}%;${zoomStyle}" />`
            : ""
        }
      </div>
      <div class="mb-pres-cover-scrim"></div>
      ${renderHeaderHtml(p, titleText, page, true)}
      <div class="mb-pres-cover-body">
        <h1 class="mb-pres-cover-title mb-display-font ${isLongTitle ? "is-long" : ""}">${escapeHtml(titleText)}</h1>
        ${
          tagline
            ? `<p class="mb-pres-cover-tagline mb-display-font">${escapeHtml(tagline)}</p>`
            : ""
        }
        <div class="mb-pres-cover-bottom">
          ${subtitle ? `<p class="mb-pres-cover-subtitle">${escapeHtml(subtitle)}</p>` : ""}
          ${metaParts.length > 0 ? `<p class="mb-pres-cover-meta">${escapeHtml(metaParts.join("  ·  "))}</p>` : ""}
        </div>
      </div>
    </section>
  `;
}

function renderAboutStudioPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const studio = p.aboutStudio;
  const darkClass = page.dark ? "is-dark" : "";
  const focusItems = (studio.focusItems || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
  const featImg = studio.featuredImage;

  return `
    <section class="mb-pres-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-studio-wrap">
        <div class="mb-pres-studio-top">
          <h2 class="mb-pres-studio-heading mb-display-font">${escapeHtml(studio.heading || "ABOUT THE STUDIO")}</h2>
          <div class="mb-pres-studio-paragraphs">
            ${studio.paragraph1 ? `<p class="mb-pres-studio-p">${escapeHtml(studio.paragraph1)}</p>` : ""}
            ${studio.paragraph2 ? `<p class="mb-pres-studio-p">${escapeHtml(studio.paragraph2)}</p>` : ""}
          </div>
        </div>

        <div class="mb-pres-studio-bottom">
          <div>
            ${studio.approachDescription ? `<h3 class="mb-pres-studio-subhead">${escapeHtml(studio.approachHeading || "OUR APPROACH")}</h3><p class="mb-pres-studio-approach-text">${escapeHtml(studio.approachDescription)}</p>` : ""}
          </div>
          <div>
            ${
              focusItems.length > 0
                ? `<h3 class="mb-pres-studio-subhead">${escapeHtml(studio.focusHeading || "DESIGN FOCUS")}</h3>
                   <ul class="mb-pres-studio-focus-list">${focusItems.map((it) => `<li>${escapeHtml(it.label)}</li>`).join("")}</ul>`
                : ""
            }
          </div>
          <div>
            ${
              featImg?.previewUrl
                ? `<div class="mb-pres-studio-img-box"><img src="${escapeHtml(featImg.previewUrl)}" alt="${escapeHtml(featImg.title || featImg.name)}" style="${imgPositionStyle(featImg)}" /></div>`
                : ""
            }
          </div>
        </div>
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

function imageCaption(img: MoodBoardImage, globalIndex: number): string {
  const roman = formatRomanLabel(globalIndex + 1);
  if (img.label?.trim()) return img.label.trim();
  const text = [img.title?.trim(), img.caption?.trim()].filter(Boolean).join(" · ");
  return text ? `${roman} ${text}` : roman;
}

function renderRoomSlot(img: MoodBoardImage, globalIndex: number): string {
  return `
    <div class="mb-pres-room-slot">
      <div class="mb-pres-room-img-wrap">
        <img src="${escapeHtml(img.previewUrl)}" alt="${escapeHtml(img.title || img.name)}" style="${imgPositionStyle(img)}" />
      </div>
      <div class="mb-pres-room-caption">${escapeHtml(imageCaption(img, globalIndex))}</div>
    </div>
  `;
}

function renderRoomPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const darkClass = page.dark ? "is-dark" : "";
  const room = page.room!;
  const imgs = page.roomImages || [];
  const start = page.roomStartIndex || 0;
  const layout = page.roomLayout || "layout-a";

  let gridHtml = "";
  if (imgs.length === 0) {
    gridHtml = `<div class="mb-pres-empty-hint">${escapeHtml(room.designNotes || room.description || "Upload images to populate this room layout.")}</div>`;
  } else if (layout === "layout-a") {
    const countClass = `count-${Math.min(4, imgs.length)}`;
    if (imgs.length === 1) {
      gridHtml = `<div class="mb-pres-room-grid-a count-1"><div class="mb-pres-room-col">${renderRoomSlot(imgs[0], start)}</div></div>`;
    } else if (imgs.length === 2) {
      gridHtml = `
        <div class="mb-pres-room-grid-a count-2">
          <div class="mb-pres-room-col">${renderRoomSlot(imgs[0], start)}</div>
          <div class="mb-pres-room-col">${renderRoomSlot(imgs[1], start + 1)}</div>
        </div>
      `;
    } else if (imgs.length === 3) {
      gridHtml = `
        <div class="mb-pres-room-grid-a count-3">
          <div class="mb-pres-room-col">${renderRoomSlot(imgs[0], start)}</div>
          <div class="mb-pres-room-stack">
            ${renderRoomSlot(imgs[1], start + 1)}
            ${renderRoomSlot(imgs[2], start + 2)}
          </div>
        </div>
      `;
    } else {
      gridHtml = `
        <div class="mb-pres-room-grid-a ${countClass}">
          <div class="mb-pres-room-col">${renderRoomSlot(imgs[0], start)}</div>
          <div class="mb-pres-room-stack">
            ${renderRoomSlot(imgs[1], start + 1)}
            ${renderRoomSlot(imgs[2], start + 2)}
          </div>
          <div class="mb-pres-room-col">${renderRoomSlot(imgs[3], start + 3)}</div>
        </div>
      `;
    }
  } else if (layout === "layout-b") {
    gridHtml = `
      <div class="mb-pres-room-grid-b ${imgs.length === 1 ? "count-1" : ""}">
        ${imgs.map((img, i) => `<div class="mb-pres-room-col">${renderRoomSlot(img, start + i)}</div>`).join("")}
      </div>
    `;
  } else if (layout === "split") {
    gridHtml = `
      <div class="mb-pres-room-grid-split">
        ${imgs.map((img, i) => `<div class="mb-pres-room-col">${renderRoomSlot(img, start + i)}</div>`).join("")}
      </div>
    `;
  } else {
    gridHtml = `
      <div class="mb-pres-room-grid-4x4">
        ${imgs.map((img, i) => `<div class="mb-pres-room-col">${renderRoomSlot(img, start + i)}</div>`).join("")}
      </div>
    `;
  }

  const roomDesc = room.description?.trim() || room.designNotes?.trim() || "";
  const titleSuffix =
    page.roomTotalParts && page.roomTotalParts > 1 && (page.roomPagePart || 1) > 1
      ? ` (${page.roomPagePart}/${page.roomTotalParts})`
      : "";

  return `
    <section class="mb-pres-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-room-wrap">
        <div class="mb-pres-room-head">
          <h2 class="mb-pres-room-title">${escapeHtml((room.name || "Room") + titleSuffix)}</h2>
          ${roomDesc ? `<p class="mb-pres-room-desc">${escapeHtml(roomDesc)}</p>` : ""}
        </div>
        ${gridHtml}
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

function renderMaterialsPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const darkClass = page.dark ? "is-dark" : "";
  const items = page.materials || [];
  const start = page.materialStartIndex || 0;
  const showDetails = Boolean(p.materials.showDetails);

  return `
    <section class="mb-pres-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-materials-wrap">
        <h2 class="mb-pres-materials-heading">${escapeHtml(p.materials.title || "Materials")}</h2>
        ${
          items.length === 0
            ? `<div class="mb-pres-empty-hint">Add material textures and swatches to render the 4-column material board.</div>`
            : `<div class="mb-pres-materials-grid ${showDetails ? "with-details" : ""}">
                ${items
                  .map((mat, idx) => {
                    const roman = formatRomanLabel(start + idx + 1);
                    const primaryLabel = mat.label?.trim() || (mat.name ? `${roman} ${mat.name}` : roman);
                    const metaLine = [mat.category, mat.finish, mat.texture, mat.color]
                      .filter(Boolean)
                      .join(" · ");
                    return `
                      <div class="mb-pres-material-card">
                        <div class="mb-pres-material-img-wrap">
                          ${
                            mat.image?.previewUrl
                              ? `<img src="${escapeHtml(mat.image.previewUrl)}" alt="${escapeHtml(mat.name || primaryLabel)}" style="${imgPositionStyle(mat.image)}" />`
                              : ""
                          }
                        </div>
                        <div class="mb-pres-material-label">${escapeHtml(primaryLabel)}</div>
                        ${showDetails && metaLine ? `<div class="mb-pres-material-sub">${escapeHtml(metaLine)}</div>` : ""}
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

function renderServicesPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const darkClass = page.dark ? "is-dark" : "";
  const items = page.services || [];
  // Arrange column-major into pairs (01 & 04, 02 & 05, 03 & 06) matching reference page 7!
  const half = Math.ceil(items.length / 2);
  const rows: Array<[typeof items[0] | null, typeof items[0] | null]> = [];
  for (let i = 0; i < half; i++) {
    rows.push([items[i] || null, items[i + half] || null]);
  }
  const feat = p.services.featuredImage;

  return `
    <section class="mb-pres-sheet mb-pres-services-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-services-bg-split">
        <div class="mb-pres-services-left-pane">
          <h2 class="mb-pres-services-heading mb-display-font">${escapeHtml(p.services.heading || "OUR SERVICES")}</h2>
          <p class="mb-pres-services-sub">${escapeHtml(p.services.subtitle || "WHAT WE OFFER:")}</p>
          <div class="mb-pres-services-rows">
            ${rows
              .map(
                ([left, right]) => `
                <div class="mb-pres-services-pair">
                  ${
                    left
                      ? `<div class="mb-pres-service-item">
                           <span class="mb-pres-service-num">${escapeHtml(left.number)}</span>
                           <div class="mb-pres-service-text">
                             <div class="mb-pres-service-name">${escapeHtml(left.name)}</div>
                             ${left.description ? `<div class="mb-pres-service-desc">${escapeHtml(left.description)}</div>` : ""}
                           </div>
                         </div>`
                      : `<div></div>`
                  }
                  ${
                    right
                      ? `<div class="mb-pres-service-item">
                           <span class="mb-pres-service-num">${escapeHtml(right.number)}</span>
                           <div class="mb-pres-service-text">
                             <div class="mb-pres-service-name">${escapeHtml(right.name)}</div>
                             ${right.description ? `<div class="mb-pres-service-desc">${escapeHtml(right.description)}</div>` : ""}
                           </div>
                         </div>`
                      : `<div></div>`
                  }
                </div>
              `
              )
              .join("")}
          </div>
        </div>
        <div class="mb-pres-services-right-pane">
          ${
            feat?.previewUrl
              ? `<img src="${escapeHtml(feat.previewUrl)}" alt="Services" style="${imgPositionStyle(feat)}" />`
              : ""
          }
          ${
            p.services.description
              ? `<p class="mb-pres-services-statement">${escapeHtml(p.services.description)}</p>`
              : ""
          }
        </div>
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

function renderDesignProcessPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const darkClass = page.dark ? "is-dark" : "";
  const steps = page.processSteps || [];
  const gallery = (page.processGallery || []).slice(0, 3);
  const galleryCountClass =
    gallery.length === 1 ? "count-1" : gallery.length === 2 ? "count-2" : "";

  return `
    <section class="mb-pres-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-process-wrap">
        <h2 class="mb-pres-process-heading mb-display-font">${escapeHtml(p.designProcess.heading || "DESIGN PROCESS")}</h2>
        <div class="mb-pres-process-grid">
          ${steps
            .map(
              (step) => `
              <div>
                <div class="mb-pres-process-step-head">
                  <span class="mb-pres-process-num">${escapeHtml(step.number)}</span>
                  <h3 class="mb-pres-process-title">${escapeHtml(step.title)}</h3>
                </div>
                ${step.description ? `<p class="mb-pres-process-desc">${escapeHtml(step.description)}</p>` : ""}
              </div>
            `
            )
            .join("")}
        </div>
        ${
          gallery.length > 0
            ? `<div class="mb-pres-process-gallery ${galleryCountClass}">
                ${gallery
                  .map(
                    (img) => `
                    <div class="mb-pres-process-gal-item">
                      <img src="${escapeHtml(img.previewUrl)}" alt="${escapeHtml(img.title || img.name)}" style="${imgPositionStyle(img)}" />
                    </div>
                  `
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

function renderContactPage(
  board: MoodBoard,
  p: MoodBoardPresentationData,
  page: PresentationPage
): string {
  const darkClass = page.dark ? "is-dark" : "";
  const c = p.contact;
  const imgs = (c.images || []).slice(0, 2);
  const contactRows = [
    { label: "Phone", value: c.phone },
    { label: "Website", value: c.website },
    { label: "Email", value: c.email },
    { label: "Address", value: c.address },
  ].filter((r) => Boolean(r.value && r.value.trim()));

  return `
    <section class="mb-pres-sheet ${darkClass} preset-${escapeHtml(p.pdfSettings.typographyPreset)}">
      ${renderHeaderHtml(p, board.name, page, false)}
      <div class="mb-pres-contact-wrap">
        <div class="mb-pres-contact-left">
          <div>
            <h2 class="mb-pres-contact-heading mb-display-font">${escapeHtml(c.heading || "LET'S CREATE SPACES THAT MATTER.")}</h2>
            ${c.description ? `<p class="mb-pres-contact-desc">${escapeHtml(c.description)}</p>` : ""}
          </div>
          ${
            imgs.length > 0
              ? `<div class="mb-pres-contact-images ${imgs.length === 1 ? "count-1" : ""}">
                  ${imgs
                    .map(
                      (img) => `
                      <div class="mb-pres-contact-img-box">
                        <img src="${escapeHtml(img.previewUrl)}" alt="${escapeHtml(img.title || img.name)}" style="${imgPositionStyle(img)}" />
                      </div>
                    `
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>

        <div class="mb-pres-contact-right">
          <div>
            <h3 class="mb-pres-contact-label-title">CONTACT</h3>
            <div class="mb-pres-contact-table">
              ${contactRows
                .map(
                  (row) => `
                  <div class="mb-pres-contact-row">
                    <span class="mb-pres-contact-key">${escapeHtml(row.label)}</span>
                    <span class="mb-pres-contact-val">${escapeHtml(row.value)}</span>
                  </div>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="mb-pres-contact-signoff">
            ${c.companyName ? `<h4 class="mb-pres-contact-company">${escapeHtml(c.companyName)}</h4>` : ""}
            ${c.tagline ? `<p class="mb-pres-contact-tagline">${escapeHtml(c.tagline)}</p>` : ""}
          </div>
        </div>
      </div>
      ${renderFooterHtml(p, page)}
    </section>
  `;
}

export function renderPresentationPageHtml(
  board: MoodBoard,
  page: PresentationPage
): string {
  const p = board.presentation!;
  switch (page.kind) {
    case "cover":
      return renderCoverPage(board, p, page);
    case "about-studio":
      return renderAboutStudioPage(board, p, page);
    case "room":
      return renderRoomPage(board, p, page);
    case "materials":
      return renderMaterialsPage(board, p, page);
    case "services":
      return renderServicesPage(board, p, page);
    case "design-process":
      return renderDesignProcessPage(board, p, page);
    case "contact":
      return renderContactPage(board, p, page);
    default:
      return "";
  }
}

export function buildMoodBoardPresentationHtml(
  rawBoard: MoodBoard,
  options: { embeddedFontsCss?: string; mode?: "preview" | "pdf" } = {}
): { html: string; pageCount: number; pages: PresentationPage[] } {
  const board = normalizeMoodBoard(rawBoard);
  const pages = buildPresentationPages(board, { mode: options.mode || "pdf" });
  const pagesHtml = pages.map((pg) => renderPresentationPageHtml(board, pg)).join("\n");
  const css = getPresentationBaseCss(options.embeddedFontsCss);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(board.name || "Moodboard")} — Architectural Presentation</title>
  <style>${css}</style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

  return { html, pageCount: pages.length, pages };
}
