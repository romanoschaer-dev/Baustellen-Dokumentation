import { jsPDF } from 'jspdf';
import {
  Baustelle,
  Protocol,
  SpuelbohrProtocol,
  SpuelbohrTotals,
  Tagesrapport,
} from '../types/protocol';
import {
  buildGroundSegments,
  computeProtocolTotals,
  computeSpuelbohrTotals,
  computeSpuelbohrTotalsFromBlocks,
  computeTagesrapportePositionSummary,
  computeTagesrapportTotals,
  formatDateDE,
  formatNeigung,
  formatNumber,
  groupSpuelbohrByAnkertyp,
  isRowFilled,
  parseDecimal,
  stripDegree,
  TagesrapportPositionRow,
} from './calculations';

function sanitizeFilename(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function formatCellNum(val: string): string {
  if (!val.trim()) return '';
  return formatNumber(parseDecimal(val));
}

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const GHELMA_LOGO_PATH = `${BASE_URL}assets/aistudio/image_15b2b63c.png`;
let cachedGhelmaLogoDataUrl: string | null = null;
let logoLoadPromise: Promise<string | null> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image blob'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function ensureGhelmaLogoLoaded(): Promise<string | null> {
  if (cachedGhelmaLogoDataUrl) return Promise.resolve(cachedGhelmaLogoDataUrl);
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(null);
  }
  if (!logoLoadPromise) {
    logoLoadPromise = fetch(GHELMA_LOGO_PATH)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => blobToDataUrl(blob))
      .then((dataUrl) => {
        cachedGhelmaLogoDataUrl = dataUrl;
        return dataUrl;
      })
      .catch(() => null);
  }
  return logoLoadPromise;
}

if (typeof window !== 'undefined') {
  void ensureGhelmaLogoLoaded();
}

function drawGhelmaLogo(doc: jsPDF, x: number, y: number, size: number): void {
  if (cachedGhelmaLogoDataUrl) {
    try {
      const h = size * (124 / 125);
      doc.addImage(cachedGhelmaLogoDataUrl, 'PNG', x, y, size, h);
      return;
    } catch {
      // Fall back to vector badge if image decoding fails
    }
  }
  doc.setFillColor(234, 88, 12);
  doc.rect(x, y, size, size, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size * 0.56);
  doc.text('GHELMA', x + 1.4, y + size * 0.36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size * 0.27);
  doc.text('SPEZIALTIEFBAU', x + 1.4, y + size * 0.55);
}

function drawDottedLine(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  doc.setLineDashPattern([0.6, 0.7], 0);
  doc.line(x1, y1, x2, y2);
  doc.setLineDashPattern([], 0);
}

// ---------------------------------------------------------------------------
// 1. Protokoll Selbstbohrend (A4 Landscape)
// ---------------------------------------------------------------------------

function renderProtocolPage(
  doc: jsPDF,
  baustelle: Baustelle,
  protocol: Protocol
): void {
  const pageW = 297;
  const marginX = 11;
  const contentW = pageW - marginX * 2; // 275mm
  const totals = computeProtocolTotals(protocol.rows);

  const slate900: [number, number, number] = [15, 23, 42];
  const slate700: [number, number, number] = [51, 65, 85];
  const slate500: [number, number, number] = [100, 116, 139];
  const borderLight: [number, number, number] = [180, 190, 204];
  const borderDark: [number, number, number] = [71, 85, 105];
  const headerFill: [number, number, number] = [241, 245, 249];
  const zebraFill: [number, number, number] = [248, 250, 252];

  // --- Title Row with Ghelma Logo ---
  drawGhelmaLogo(doc, marginX, 7.5, 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...slate900);
  doc.text('Protokoll Selbstbohrend', marginX + 14.5, 14.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...slate700);
  const firmaText =
    protocol.header.firma || baustelle.firma || 'Ghelma AG Spezialtiefbau';
  doc.text(firmaText, marginX + 78, 14.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...slate900);
  doc.text(`Protokoll Nr. ${protocol.nummer}`, pageW - marginX, 14.2, {
    align: 'right',
  });

  // --- 3x3 Header Metadata Box ---
  const metaY = 20.5;
  const metaRowH = 6.0;
  const metaH = metaRowH * 3;
  const colWidthsMeta = [105, 90, 80];

  doc.setDrawColor(...borderDark);
  doc.setLineWidth(0.35);
  doc.rect(marginX, metaY, contentW, metaH);

  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.2);
  doc.line(marginX, metaY + metaRowH, marginX + contentW, metaY + metaRowH);
  doc.line(marginX, metaY + metaRowH * 2, marginX + contentW, metaY + metaRowH * 2);
  doc.line(
    marginX + colWidthsMeta[0],
    metaY,
    marginX + colWidthsMeta[0],
    metaY + metaH
  );
  doc.line(
    marginX + colWidthsMeta[0] + colWidthsMeta[1],
    metaY,
    marginX + colWidthsMeta[0] + colWidthsMeta[1],
    metaY + metaH
  );

  const metaCells: Array<[number, number, string, string]> = [
    [0, 0, 'Projekt:', baustelle.projekt],
    [1, 0, 'KTR:', baustelle.ktr],
    [2, 0, 'Bauteil:', protocol.header.bauteil || protocol.header.bohrzweck],

    [0, 1, 'Bohrgerät:', protocol.header.bohrgeraet],
    [1, 1, 'Injektionspumpe:', protocol.header.injektionspumpe],
    [2, 1, 'Bohrmeister:', protocol.header.bohrmeister],

    [0, 2, 'Bohrkrone Ø:', protocol.header.bohrkroneDurchmesser],
    [1, 2, 'Tragglied:', protocol.header.tragglied],
    [2, 2, 'Bohrzweck:', protocol.header.bohrzweck],
  ];

  const colOffsetsMeta = [
    marginX,
    marginX + colWidthsMeta[0],
    marginX + colWidthsMeta[0] + colWidthsMeta[1],
  ];

  for (const [r, c, label, val] of metaCells) {
    const x = colOffsetsMeta[c] + 2;
    const y = metaY + r * metaRowH + 4.1;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...slate500);
    doc.text(label, x, y);

    const labelOffset = c === 0 ? 18 : c === 1 ? 30 : 24;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...slate900);
    const maxValW = colWidthsMeta[c] - labelOffset - 3;
    const clipped = doc.splitTextToSize(val || '—', maxValW)[0] || '—';
    doc.text(clipped, x + labelOffset, y);
  }

  // --- Main 16-Row Table ---
  const tableY = 41.5;
  const headerH = 11;
  const rowH = 6.1;

  const cols = {
    pos: 7,
    datum: 21,
    nr: 12,
    neigung: 13,
    total: 14,
    frei: 14,
    grid: 160,
    std: 15,
    kuemix: 19,
  };

  const xPos: Record<string, number> = {};
  let cursorX = marginX;
  for (const [key, w] of Object.entries(cols)) {
    xPos[key] = cursorX;
    cursorX += w;
  }

  doc.setFillColor(...headerFill);
  doc.rect(marginX, tableY, contentW, headerH, 'F');

  doc.setDrawColor(...borderDark);
  doc.setLineWidth(0.35);
  doc.rect(marginX, tableY, contentW, headerH + rowH * 16);

  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.2);
  doc.line(xPos.grid, tableY + 5.5, xPos.grid + cols.grid, tableY + 5.5);
  doc.line(marginX, tableY + headerH, marginX + contentW, tableY + headerH);

  for (const key of Object.keys(cols)) {
    const x = xPos[key];
    if (x > marginX) {
      doc.setDrawColor(...borderLight);
      doc.setLineWidth(0.2);
      doc.line(x, tableY, x, tableY + headerH + rowH * 16);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(...slate900);

  const centerText = (text: string, x: number, w: number, y: number) => {
    doc.text(text, x + w / 2, y, { align: 'center' });
  };

  centerText('Pos', xPos.pos, cols.pos, tableY + 6.8);
  centerText('Datum', xPos.datum, cols.datum, tableY + 6.8);
  centerText('Nr.', xPos.nr, cols.nr, tableY + 6.8);
  centerText('Neigung', xPos.neigung, cols.neigung, tableY + 4.8);
  centerText('α', xPos.neigung, cols.neigung, tableY + 8.8);
  centerText('l Tot.', xPos.total, cols.total, tableY + 4.8);
  centerText('(m)', xPos.total, cols.total, tableY + 8.8);
  centerText('lf Frei', xPos.frei, cols.frei, tableY + 4.8);
  centerText('(m)', xPos.frei, cols.frei, tableY + 8.8);

  centerText(
    'Grobe Beschreibung des Baugrunds (0.50 m – 20.00 m) · /// Lockergestein · X Fels · 0 Blöcke · = Beton',
    xPos.grid,
    cols.grid,
    tableY + 3.9
  );

  const cellW = cols.grid / 40;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.2);
  doc.setTextColor(...slate500);
  for (let i = 0; i < 40; i += 1) {
    const cx = xPos.grid + i * cellW;
    if (i > 0) {
      doc.setDrawColor(220, 226, 234);
      doc.setLineWidth(0.12);
      doc.line(cx, tableY + 5.5, cx, tableY + headerH + rowH * 16);
    }
    if (i % 2 === 1) {
      const meterLabel = String((i + 1) / 2);
      doc.text(meterLabel, cx + cellW / 2, tableY + 9.4, { align: 'center' });
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(...slate900);
  centerText('Gr.-Std', xPos.std, cols.std, tableY + 4.8);
  centerText('(h)', xPos.std, cols.std, tableY + 8.8);
  centerText('Kümix', xPos.kuemix, cols.kuemix, tableY + 4.8);
  centerText('(kg)', xPos.kuemix, cols.kuemix, tableY + 8.8);

  // --- 16 Rows ---
  for (let rIdx = 0; rIdx < 16; rIdx += 1) {
    const row = protocol.rows[rIdx];
    const ry = tableY + headerH + rIdx * rowH;

    if (rIdx % 2 === 1) {
      doc.setFillColor(...zebraFill);
      doc.rect(marginX, ry, contentW, rowH, 'F');
    }

    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.2);
    doc.line(marginX, ry + rowH, marginX + contentW, ry + rowH);

    for (const key of Object.keys(cols)) {
      const x = xPos[key];
      if (x > marginX) {
        doc.setDrawColor(...borderLight);
        doc.setLineWidth(0.2);
        doc.line(x, ry, x, ry + rowH);
      }
    }
    for (let i = 1; i < 40; i += 1) {
      const cx = xPos.grid + i * cellW;
      doc.setDrawColor(228, 233, 240);
      doc.setLineWidth(0.1);
      doc.line(cx, ry, cx, ry + rowH);
    }

    const textY = ry + 4.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...slate500);
    centerText(String(row.pos), xPos.pos, cols.pos, textY);

    if (isRowFilled(row)) {
      doc.setTextColor(...slate900);
      centerText(formatDateDE(row.datum), xPos.datum, cols.datum, textY);
      doc.setFont('helvetica', 'bold');
      centerText(row.nr, xPos.nr, cols.nr, textY);
      doc.setFont('helvetica', 'normal');

      const neigungStr = formatNeigung(row.neigung);
      centerText(neigungStr, xPos.neigung, cols.neigung, textY);

      doc.text(formatCellNum(row.totaleLaenge), xPos.total + cols.total - 1.5, textY, {
        align: 'right',
      });
      doc.text(formatCellNum(row.freieLaenge), xPos.frei + cols.frei - 1.5, textY, {
        align: 'right',
      });

      const segs = buildGroundSegments(row);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.0);
      for (let i = 0; i < segs.length; i += 1) {
        const sym = segs[i];
        if (!sym) continue;
        const cx = xPos.grid + i * cellW;
        if (sym === '///') {
          doc.setFillColor(241, 245, 249);
          doc.rect(cx + 0.12, ry + 0.3, cellW - 0.24, rowH - 0.6, 'F');
          doc.setTextColor(71, 85, 105);
        } else if (sym === 'X') {
          doc.setFillColor(226, 232, 240);
          doc.rect(cx + 0.12, ry + 0.3, cellW - 0.24, rowH - 0.6, 'F');
          doc.setTextColor(15, 23, 42);
        } else if (sym === '0') {
          doc.setFillColor(254, 243, 199);
          doc.rect(cx + 0.12, ry + 0.3, cellW - 0.24, rowH - 0.6, 'F');
          doc.setTextColor(146, 64, 14);
        } else {
          doc.setFillColor(219, 234, 254);
          doc.rect(cx + 0.12, ry + 0.3, cellW - 0.24, rowH - 0.6, 'F');
          doc.setTextColor(30, 64, 175);
        }
        doc.text(sym, cx + cellW / 2, ry + 4.05, { align: 'center' });
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...slate900);
      doc.text(formatCellNum(row.gruppenstunden), xPos.std + cols.std - 1.5, textY, {
        align: 'right',
      });
      doc.setFont('helvetica', 'bold');
      doc.text(formatCellNum(row.kuemix), xPos.kuemix + cols.kuemix - 1.5, textY, {
        align: 'right',
      });
    }
  }

  doc.setDrawColor(...borderDark);
  doc.setLineWidth(0.35);
  doc.rect(marginX, tableY, contentW, headerH + rowH * 16);

  // --- Signatures ---
  const sigY = tableY + headerH + rowH * 16 + 10.0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...slate900);
  doc.text('Bauführer:', marginX, sigY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...slate700);
  if (protocol.header.baufuehrer) {
    doc.text(protocol.header.baufuehrer, marginX + 20, sigY);
  }
  doc.setDrawColor(...borderDark);
  doc.setLineWidth(0.25);
  doc.line(marginX + 19, sigY + 1.2, marginX + 85, sigY + 1.2);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...slate900);
  doc.text('Bohrmeister:', marginX + 135, sigY);

  const signatureImg =
    baustelle.bohrmeisterUnterschrift || protocol.header.bohrmeisterUnterschrift;
  if (signatureImg) {
    try {
      doc.addImage(signatureImg, 'PNG', marginX + 158, sigY - 9.0, 42, 10.0);
    } catch {
      if (protocol.header.bohrmeister) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...slate700);
        doc.text(protocol.header.bohrmeister, marginX + 158, sigY);
      }
    }
  } else if (protocol.header.bohrmeister) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...slate700);
    doc.text(protocol.header.bohrmeister, marginX + 158, sigY);
  }
  doc.line(marginX + 157, sigY + 1.2, marginX + 225, sigY + 1.2);

  // --- Summary Totals Box (Protocol Only) ---
  const sumY = sigY + 6.2;
  const sumRowH = 6.6;
  const sumH = sumRowH * 3;
  const sumCols = [65, 70, 75, 65];

  doc.setFillColor(...headerFill);
  doc.rect(marginX, sumY, contentW, sumH, 'F');
  doc.setDrawColor(...borderDark);
  doc.setLineWidth(0.35);
  doc.rect(marginX, sumY, contentW, sumH);

  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.2);
  doc.line(marginX, sumY + sumRowH, marginX + contentW, sumY + sumRowH);
  doc.line(marginX, sumY + sumRowH * 2, marginX + contentW, sumY + sumRowH * 2);

  let scx = marginX;
  for (let i = 0; i < sumCols.length - 1; i += 1) {
    scx += sumCols[i];
    doc.line(scx, sumY, scx, sumY + sumH);
  }

  const sumItems: Array<[number, number, string, string, string]> = [
    [0, 0, 'Anzahl', formatNumber(totals.anzahl, 0), 'St'],
    [1, 0, 'Bohrmeter', formatNumber(totals.bohrmeter), 'm'],
    [2, 0, 'Freie Ankerlänge', formatNumber(totals.freieAnkerlaenge), 'm'],

    [0, 1, '///  Lockergestein', formatNumber(totals.lockergestein), 'm'],
    [1, 1, 'X   Fels', formatNumber(totals.fels), 'm'],

    [0, 2, '0   Blöcke / Findlinge', formatNumber(totals.bloecke), 'm'],
    [1, 2, '=   Beton', formatNumber(totals.beton), 'm'],

    [0, 3, 'Gruppenstunden', formatNumber(totals.gruppenstunden), 'h'],
    [1, 3, 'Injektionsgut (Kümix)', formatNumber(totals.injektionsgut), 'kg'],
  ];

  const sumOffsets = [
    marginX,
    marginX + sumCols[0],
    marginX + sumCols[0] + sumCols[1],
    marginX + sumCols[0] + sumCols[1] + sumCols[2],
  ];

  for (const [r, c, label, value, unit] of sumItems) {
    if (!label && !value) continue;
    const x = sumOffsets[c];
    const w = sumCols[c];
    const y = sumY + r * sumRowH + 4.6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...slate700);
    doc.text(label, x + 2.5, y);

    if (value) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...slate900);
      const displayVal = unit ? `${value} ${unit}` : value;
      doc.text(displayVal, x + w - 2.5, y, { align: 'right' });
    }
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...slate500);
  const nowStr = new Date().toLocaleDateString('de-CH');
  doc.text(
    `Exportiert am ${nowStr} · Projekt ${baustelle.projekt} (KTR ${baustelle.ktr})`,
    marginX,
    sumY + sumH + 4.5
  );
}

// ---------------------------------------------------------------------------
// 2. Tagesrapport (A4 Portrait — Screenshots 2–8, ohne linke Fusszeile)
// ---------------------------------------------------------------------------

function renderTagesrapportPage(
  doc: jsPDF,
  baustelle: Baustelle,
  rapport: Tagesrapport
): void {
  const pageW = 210;
  const marginX = 12;
  const contentW = pageW - marginX * 2; // 186mm
  const totals = computeTagesrapportTotals(rapport);

  const black: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [71, 85, 105];
  const greyHeaderFill: [number, number, number] = [217, 217, 217];
  const titleBandFill: [number, number, number] = [217, 217, 217];
  const sageFill: [number, number, number] = [237, 242, 231];
  const creamFill: [number, number, number] = [254, 249, 226];
  const lineDark: [number, number, number] = [30, 41, 59];
  const lineDot: [number, number, number] = [100, 116, 139];

  // Top Logo & Address
  drawGhelmaLogo(doc, marginX, 10, 17);

  doc.setTextColor(...black);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Ghelma AG Spezialtiefbau', pageW - marginX, 14.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text('Sandstrasse 10', pageW - marginX, 18.5, { align: 'right' });
  doc.text('3860 Meiringen', pageW - marginX, 22.5, { align: 'right' });

  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.25);
  drawDottedLine(doc, marginX, 30, pageW - marginX, 30);

  // Grey Title Band
  doc.setFillColor(...titleBandFill);
  doc.rect(marginX, 32, contentW, 11.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...black);
  doc.text(`Tagesrapport - ${rapport.sparte}`, marginX + 1.5, 37.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Ghelma AG Spezialtiefbau', marginX + 1.5, 41.8);

  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, marginX, 45.5, pageW - marginX, 45.5);

  // Metadata left & right
  const metaTop = 50.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...black);
  doc.text('Sparte', marginX, metaTop);
  doc.setFillColor(...creamFill);
  doc.rect(marginX + 15, metaTop - 3.3, 73, 4.3, 'F');
  doc.setFont('helvetica', 'normal');
  doc.text(rapport.sparte, marginX + 16, metaTop);

  doc.setFont('helvetica', 'bold');
  doc.text('Projekt', marginX, metaTop + 4.8);
  doc.setFont('helvetica', 'normal');
  const projClip = doc.splitTextToSize(
    rapport.projekt || baustelle.projekt || '',
    72
  )[0];
  doc.text(projClip || '', marginX + 16, metaTop + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.text('KTR', marginX, metaTop + 9.6);
  doc.setFont('helvetica', 'normal');
  doc.text(rapport.ktr || baustelle.ktr || '', marginX + 16, metaTop + 9.6);

  // Right metadata
  const rLabelX = marginX + 94;
  const rValX = marginX + 125;
  const rEndX = pageW - marginX;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('Datum:', rLabelX, metaTop);
  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, rValX, metaTop + 0.8, rEndX, metaTop + 0.8);
  if (rapport.datum) {
    doc.text(formatDateDE(rapport.datum), rValX + 2, metaTop);
  }

  const vmY = metaTop + 4.8;
  doc.text('Arbeitszeit Vormittag:', rLabelX, vmY);
  drawDottedLine(doc, rValX, vmY + 0.8, rValX + 26, vmY + 0.8);
  doc.text('bis', rValX + 29, vmY);
  drawDottedLine(doc, rValX + 36, vmY + 0.8, rEndX, vmY + 0.8);
  if (rapport.vormittagVon) doc.text(rapport.vormittagVon, rValX + 2, vmY);
  if (rapport.vormittagBis) doc.text(rapport.vormittagBis, rValX + 38, vmY);

  const nmY = metaTop + 9.6;
  doc.text('Arbeitszeit Nachmittag:', rLabelX, nmY);
  drawDottedLine(doc, rValX, nmY + 0.8, rValX + 26, nmY + 0.8);
  doc.text('bis', rValX + 29, nmY);
  drawDottedLine(doc, rValX + 36, nmY + 0.8, rEndX, nmY + 0.8);
  if (rapport.nachmittagVon) doc.text(rapport.nachmittagVon, rValX + 2, nmY);
  if (rapport.nachmittagBis) doc.text(rapport.nachmittagBis, rValX + 38, nmY);

  const wetY = metaTop + 14.4;
  doc.text('Wetter', rLabelX, wetY);
  drawDottedLine(doc, rValX, wetY + 0.8, rValX + 26, wetY + 0.8);
  doc.text('Temp.', rValX + 28, wetY);
  drawDottedLine(doc, rValX + 38, wetY + 0.8, rEndX, wetY + 0.8);
  if (rapport.wetter) {
    const wClip = doc.splitTextToSize(rapport.wetter, 24)[0] || '';
    doc.text(wClip, rValX + 2, wetY);
  }
  if (rapport.temperatur) {
    doc.text(rapport.temperatur, rValX + 40, wetY);
  }

  doc.setFontSize(6.2);
  doc.setTextColor(...muted);
  doc.text(
    '(Effektive Arbeitszeit auf der Baustelle ohne Fahrzeit)',
    rEndX,
    wetY + 4.2,
    { align: 'right' }
  );

  // Main Grid (Ausgeführte Arbeiten + 7 Personal + 8 Maschinen)
  const gridY = 72.5;
  const labelColW = 66;
  const slotW = 8; // 15 * 8 = 120; 66 + 120 = 186mm
  const topHeaderH = 5.2;
  const namesHeaderH = 26;
  const headerTotalH = topHeaderH + namesHeaderH;

  const arbeitCount = rapport.ausgefuehrteArbeiten.length;
  const regieCount = rapport.regiearbeiten.length;
  const matCount = Math.max(2, rapport.materialeingang.length);

  // Fit vertically within A4 Portrait cleanly even if extra rows are added
  const extraArbeit = Math.max(0, arbeitCount - 14);
  const extraRegie = Math.max(0, regieCount - 4);
  const extraMat = Math.max(0, matCount - 3);
  const totalExtra = extraArbeit + extraRegie + extraMat;
  const rowH = totalExtra > 6 ? 3.9 : totalExtra > 2 ? 4.2 : 4.6;
  const totalRowH = 5.2;

  const arbeitTableH =
    headerTotalH + arbeitCount * rowH + totalRowH;

  // Header fills
  doc.setFillColor(...greyHeaderFill);
  doc.rect(marginX + labelColW, gridY, 7 * slotW, topHeaderH, 'F');
  doc.rect(marginX + labelColW + 7 * slotW, gridY, 8 * slotW, topHeaderH, 'F');

  doc.setFillColor(...sageFill);
  doc.rect(
    marginX + labelColW,
    gridY + topHeaderH,
    15 * slotW,
    namesHeaderH,
    'F'
  );

  // Header labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...black);
  doc.text('Ausgeführte Arbeiten', marginX + labelColW / 2, gridY + 17, {
    align: 'center',
  });

  doc.setFontSize(7.4);
  doc.text(
    'Personal mit Namen bezeichnen',
    marginX + labelColW + (7 * slotW) / 2,
    gridY + 3.7,
    { align: 'center' }
  );
  doc.text(
    'Maschinen mit Typen-Bezeichnung',
    marginX + labelColW + 7 * slotW + (8 * slotW) / 2,
    gridY + 3.7,
    { align: 'center' }
  );

  // Rotated vertical names in Personal (0..6) and Maschinen (7..14)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...black);
  for (let i = 0; i < 15; i += 1) {
    const rawName =
      i < 7 ? rapport.personalNames[i] ?? '' : rapport.maschinenNames[i - 7] ?? '';
    const name = rawName.trim();
    if (!name) continue;
    const cx = marginX + labelColW + i * slotW + slotW * 0.63;
    const cy = gridY + headerTotalH - 1.5;
    const clippedName = doc.splitTextToSize(name, namesHeaderH - 3)[0] || name;
    doc.text(clippedName, cx, cy, { angle: 90 });
  }

  // Work Rows
  const arbeitStartY = gridY + headerTotalH;
  for (let r = 0; r < arbeitCount; r += 1) {
    const row = rapport.ausgefuehrteArbeiten[r];
    const ry = arbeitStartY + r * rowH;

    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.18);
    drawDottedLine(doc, marginX, ry + rowH, marginX + contentW, ry + rowH);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...black);
    if (row.label) {
      const lbl = doc.splitTextToSize(row.label, labelColW - 3)[0] || row.label;
      doc.text(lbl, marginX + 1.5, ry + rowH - 1.3);
    }

    doc.setFontSize(7.1);
    for (let c = 0; c < 15; c += 1) {
      const val = row.hours[c] ?? '';
      if (!val.trim()) continue;
      const cx = marginX + labelColW + c * slotW + slotW / 2;
      doc.text(formatCellNum(val), cx, ry + rowH - 1.3, { align: 'center' });
    }
  }

  // Total Row (Ausgeführte Arbeiten)
  const totalArbeitY = arbeitStartY + arbeitCount * rowH;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.line(marginX, totalArbeitY, marginX + contentW, totalArbeitY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...black);
  doc.text('Total', marginX + labelColW - 2, totalArbeitY + 3.6, { align: 'right' });

  doc.setFontSize(7.2);
  for (let c = 0; c < 15; c += 1) {
    const sum = totals.arbeitCols[c];
    if (sum > 0) {
      const cx = marginX + labelColW + c * slotW + slotW / 2;
      doc.text(formatNumber(sum), cx, totalArbeitY + 3.6, { align: 'center' });
    }
  }

  // Grid lines & outer box for Ausgeführte Arbeiten
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.rect(marginX, gridY, contentW, arbeitTableH);
  doc.line(
    marginX,
    gridY + headerTotalH,
    marginX + contentW,
    gridY + headerTotalH
  );
  doc.line(
    marginX + labelColW,
    gridY + topHeaderH,
    marginX + contentW,
    gridY + topHeaderH
  );
  doc.line(marginX + labelColW, gridY, marginX + labelColW, gridY + arbeitTableH);
  doc.line(
    marginX + labelColW + 7 * slotW,
    gridY,
    marginX + labelColW + 7 * slotW,
    gridY + arbeitTableH
  );

  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.18);
  for (let c = 1; c < 15; c += 1) {
    if (c === 7) continue;
    const x = marginX + labelColW + c * slotW;
    drawDottedLine(doc, x, gridY + topHeaderH, x, gridY + arbeitTableH);
  }

  // Regiearbeiten Section
  const regieY = gridY + arbeitTableH + 3.5;
  const regieHeaderH = 5.2;
  const regieTableH = regieHeaderH + regieCount * rowH + totalRowH;

  doc.setFillColor(...greyHeaderFill);
  doc.rect(marginX, regieY, contentW, regieHeaderH, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...black);
  doc.text(
    'Regiearbeiten',
    marginX + 1.5,
    regieY + 3.7
  );
  doc.setFontSize(6.6);
  doc.text(
    '(bei Regiearbeiten unbedingt Unterschrift des Auftraggebers einholen)',
    marginX + 23.5,
    regieY + 3.7
  );

  const regieRowsY = regieY + regieHeaderH;
  for (let r = 0; r < regieCount; r += 1) {
    const row = rapport.regiearbeiten[r];
    const ry = regieRowsY + r * rowH;

    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.18);
    drawDottedLine(doc, marginX, ry + rowH, marginX + contentW, ry + rowH);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...black);
    if (row.label) {
      const lbl = doc.splitTextToSize(row.label, labelColW - 3)[0] || row.label;
      doc.text(lbl, marginX + 1.5, ry + rowH - 1.3);
    }

    doc.setFontSize(7.1);
    for (let c = 0; c < 15; c += 1) {
      const val = row.hours[c] ?? '';
      if (!val.trim()) continue;
      const cx = marginX + labelColW + c * slotW + slotW / 2;
      doc.text(formatCellNum(val), cx, ry + rowH - 1.3, { align: 'center' });
    }
  }

  const totalRegieY = regieRowsY + regieCount * rowH;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.line(marginX, totalRegieY, marginX + contentW, totalRegieY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...black);
  doc.text('Total Regie', marginX + labelColW - 2, totalRegieY + 3.6, {
    align: 'right',
  });

  doc.setFontSize(7.2);
  for (let c = 0; c < 15; c += 1) {
    const sum = totals.regieCols[c];
    if (sum > 0) {
      const cx = marginX + labelColW + c * slotW + slotW / 2;
      doc.text(formatNumber(sum), cx, totalRegieY + 3.6, { align: 'center' });
    }
  }

  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.rect(marginX, regieY, contentW, regieTableH);
  doc.line(marginX, regieRowsY, marginX + contentW, regieRowsY);
  doc.line(
    marginX + labelColW,
    regieRowsY,
    marginX + labelColW,
    regieY + regieTableH
  );
  doc.line(
    marginX + labelColW + 7 * slotW,
    regieRowsY,
    marginX + labelColW + 7 * slotW,
    regieY + regieTableH
  );
  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.18);
  for (let c = 1; c < 15; c += 1) {
    if (c === 7) continue;
    const x = marginX + labelColW + c * slotW;
    drawDottedLine(doc, x, regieRowsY, x, regieY + regieTableH);
  }

  // Betriebs h line
  const betriebY = regieY + regieTableH + 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...black);
  doc.text('Ende / Anfang Baustelle Betriebs h !', marginX, betriebY);

  const betriebFields: Array<[string, string, number, number]> = [
    ['Bohrgerät:', rapport.betriebsStdBohrgeraet, marginX + 51, 28],
    ['Hydr. Bagger:', rapport.betriebsStdHydrBagger, marginX + 83, 30],
    ['Betonpumpe:', rapport.betriebsStdBetonpumpe, marginX + 117, 32],
    ['Kompressor:', rapport.betriebsStdKompressor, marginX + 153, 33],
  ];

  for (const [lbl, val, fx, fw] of betriebFields) {
    doc.text(lbl, fx, betriebY);
    doc.setDrawColor(...lineDot);
    drawDottedLine(doc, fx, betriebY + 1, fx + fw, betriebY + 1);
    if (val) {
      const labelW = doc.getTextWidth(lbl) + 1.5;
      const clip = doc.splitTextToSize(val, fw - labelW)[0] || '';
      doc.text(clip, fx + labelW, betriebY);
    }
  }

  // Notizen (3 dotted lines)
  const notizenY = betriebY + 5.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text('Notizen:', marginX, notizenY);
  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, marginX, notizenY + 1.1, marginX + contentW, notizenY + 1.1);
  drawDottedLine(doc, marginX, notizenY + 5.6, marginX + contentW, notizenY + 5.6);
  drawDottedLine(doc, marginX, notizenY + 10.1, marginX + contentW, notizenY + 10.1);

  if (rapport.notizen.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    const lines = doc.splitTextToSize(rapport.notizen.trim(), contentW - 16);
    if (lines[0]) doc.text(lines[0], marginX + 14, notizenY);
    if (lines[1]) doc.text(lines[1], marginX + 1, notizenY + 4.5);
    if (lines[2]) doc.text(lines[2], marginX + 1, notizenY + 9.0);
  }

  // Materialeingang Table
  const matY = notizenY + 15.0;
  const matHeaderH = 5.2;
  const matRowH = 4.9;
  const matCols = [34, 24, 15, 16, 26, 26, 45]; // sum = 186mm
  const matHeaders = [
    'Materialeingang',
    'Lieferschein-Nr',
    'Einheit',
    'Menge',
    'Lieferant',
    'Transport durch',
    'Bemerkung',
  ];

  doc.setFillColor(...greyHeaderFill);
  doc.rect(marginX, matY, contentW, matHeaderH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(...black);

  let mx = marginX;
  const matOffsets: number[] = [];
  for (let i = 0; i < matCols.length; i += 1) {
    matOffsets.push(mx);
    doc.text(matHeaders[i], mx + matCols[i] / 2, matY + 3.6, {
      align: 'center',
    });
    mx += matCols[i];
  }

  const matRowsStartY = matY + matHeaderH;
  for (let r = 0; r < matCount; r += 1) {
    const m = rapport.materialeingang[r];
    const ry = matRowsStartY + r * matRowH;

    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.18);
    drawDottedLine(doc, marginX, ry + matRowH, marginX + contentW, ry + matRowH);

    if (m) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...black);
      const vals = [
        m.material,
        m.lieferscheinNr,
        m.einheit,
        m.menge,
        m.lieferant,
        m.transportDurch,
        m.bemerkung,
      ];
      for (let c = 0; c < vals.length; c += 1) {
        if (!vals[c]) continue;
        const clip = doc.splitTextToSize(vals[c], matCols[c] - 2)[0] || '';
        doc.text(clip, matOffsets[c] + 1.2, ry + matRowH - 1.4);
      }
    }
  }

  const matTotalH = matHeaderH + matCount * matRowH;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.line(marginX, matY, marginX + contentW, matY);
  doc.line(marginX, matRowsStartY, marginX + contentW, matRowsStartY);
  doc.line(marginX, matY, marginX, matY + matTotalH);
  doc.line(marginX + contentW, matY, marginX + contentW, matY + matTotalH);
  doc.line(marginX, matY + matTotalH, marginX + contentW, matY + matTotalH);

  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.18);
  for (let i = 1; i < matOffsets.length; i += 1) {
    drawDottedLine(doc, matOffsets[i], matY, matOffsets[i], matY + matTotalH);
  }

  // Bottom signature (Right side only — NO left footer!)
  const footerSigY = Math.max(284, matY + matTotalH + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...black);
  doc.text('Polier / Bohrmeister:', marginX + 112, footerSigY);

  const sigImg = baustelle.bohrmeisterUnterschrift;
  if (sigImg) {
    try {
      doc.addImage(sigImg, 'PNG', marginX + 142, footerSigY - 8.5, 38, 9.0);
    } catch {
      if (rapport.polierBohrmeister || baustelle.bohrmeister) {
        doc.text(
          rapport.polierBohrmeister || baustelle.bohrmeister,
          marginX + 142,
          footerSigY
        );
      }
    }
  } else if (rapport.polierBohrmeister || baustelle.bohrmeister) {
    doc.text(
      rapport.polierBohrmeister || baustelle.bohrmeister,
      marginX + 142,
      footerSigY
    );
  }

  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.25);
  doc.line(marginX + 140, footerSigY + 1.0, marginX + contentW, footerSigY + 1.0);
}

// ---------------------------------------------------------------------------
// 3. Protokoll Spülbohren (A4 Landscape — Screenshot 1)
// ---------------------------------------------------------------------------

function renderSpuelbohrPage(
  doc: jsPDF,
  baustelle: Baustelle,
  protocol: SpuelbohrProtocol
): void {
  const pageW = 297;
  const marginX = 9;
  const contentW = pageW - marginX * 2; // 279mm

  const black: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [71, 85, 105];
  const greyBandFill: [number, number, number] = [217, 217, 217];
  const tableHeaderFill: [number, number, number] = [205, 205, 205];
  const subGrayFill: [number, number, number] = [237, 237, 237];
  const sageFill: [number, number, number] = [235, 241, 222];
  const creamFill: [number, number, number] = [254, 249, 219];
  const lineDark: [number, number, number] = [30, 41, 59];
  const lineDot: [number, number, number] = [100, 116, 139];

  // Top Header
  drawGhelmaLogo(doc, marginX, 6.5, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...black);
  doc.text('Ausführung', pageW - marginX, 12.5, { align: 'right' });
  doc.text('Bauführung', pageW - marginX, 16.5, { align: 'right' });

  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.25);
  drawDottedLine(doc, marginX, 24, pageW - marginX, 24);

  // Title Band
  doc.setFillColor(...greyBandFill);
  doc.rect(marginX, 25.5, contentW, 10.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...black);
  doc.text('Protokoll Spülbohren', marginX + 1.5, 30.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    protocol.header.firma || baustelle.firma || 'Ghelma AG Spezialtiefbau',
    marginX + 1.5,
    34.4
  );

  doc.setFontSize(7.5);
  doc.text('Ausgabe Februar 2024', pageW - marginX - 1.5, 30.2, { align: 'right' });

  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, marginX, 37.5, pageW - marginX, 37.5);

  // 3x3 Metadata Box
  const metaY = 39;
  const metaRowH = 4.6;
  const metaH = metaRowH * 3;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.rect(marginX, metaY, contentW, metaH);

  const mCols = [95, 100, 84];
  const mOff = [marginX, marginX + mCols[0], marginX + mCols[0] + mCols[1]];

  // Highlighted value cells matching Screenshot 1
  doc.setFillColor(...creamFill);
  doc.rect(mOff[0] + 18, metaY + 0.4, mCols[0] - 21, metaRowH - 0.8, 'F');
  doc.setFillColor(...sageFill);
  doc.rect(mOff[0] + 18, metaY + metaRowH * 2 + 0.4, mCols[0] - 21, metaRowH - 0.8, 'F');
  doc.rect(mOff[1] + 28, metaY + 0.4, mCols[1] - 32, metaRowH - 0.8, 'F');
  doc.rect(mOff[1] + 28, metaY + metaRowH + 0.4, mCols[1] - 32, metaRowH - 0.8, 'F');
  doc.rect(mOff[1] + 28, metaY + metaRowH * 2 + 0.4, mCols[1] - 32, metaRowH - 0.8, 'F');
  doc.setFillColor(...creamFill);
  doc.rect(mOff[2] + 22, metaY + 0.4, mCols[2] - 24, metaRowH - 0.8, 'F');
  doc.rect(mOff[2] + 22, metaY + metaRowH * 2 + 0.4, mCols[2] - 24, metaRowH - 0.8, 'F');

  const metaEntries: Array<[number, number, string, string, number]> = [
    [0, 0, 'Projekt', baustelle.projekt, 18],
    [1, 0, 'KTR', baustelle.ktr, 18],
    [2, 0, 'Bauteil', protocol.header.bauteil, 18],

    [0, 1, 'Bohrgerät', protocol.header.bohrgeraet, 28],
    [1, 1, 'Injektionspumpe', protocol.header.injektionspumpe, 28],
    [2, 1, 'Bohrmeister', protocol.header.bohrmeister, 28],

    [0, 2, 'Bohr Ø', protocol.header.bohrDurchmesser, 22],
    [1, 2, '', '', 22], // Middle cell intentionally blank per Screenshot 1
    [2, 2, 'Bohrzweck', protocol.header.bohrzweck, 22],
  ];

  for (const [r, c, lbl, val, offset] of metaEntries) {
    if (!lbl && !val) continue;
    const x = mOff[c] + 1.5;
    const y = metaY + r * metaRowH + 3.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...black);
    doc.text(lbl, x, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const clip = doc.splitTextToSize(val || '', mCols[c] - offset - 4)[0] || '';
    doc.text(clip, x + offset, y);
  }

  // Main Table
  const tableY = 55;
  const h1 = 4.6;
  const h2 = 8.4;
  const headerTotalH = h1 + h2; // 13mm
  const subRowH = 6.1;
  const blockH = subRowH * 5; // 30.5mm per anchor block (4 blocks = 122mm -> ends at y=190)

  // Column widths sum to 279mm
  const wDatum = 16;
  const wNr = 12;
  const wNeig = 15;
  const wVerr = 25;
  const wTiefe = 22;
  const wDesc = 75;
  const wGrB = 20;
  // Bohrung = 185mm
  const wInjDatum = 15;
  const wInjKg = 14;
  const wInjDruck = 12;
  const wInjGr = 13;
  // Injektion = 54mm
  const wEinb = 40; // Einbauten = 40mm -> Total = 279mm

  const xBohrung = marginX;
  const xDatum = xBohrung;
  const xNr = xDatum + wDatum;
  const xNeig = xNr + wNr;
  const xVerr = xNeig + wNeig;
  const xTiefe = xVerr + wVerr;
  const xDesc = xTiefe + wTiefe;
  const xGrB = xDesc + wDesc;
  const xInjektion = xGrB + wGrB;
  const xInjDatum = xInjektion;
  const xInjKg = xInjDatum + wInjDatum;
  const xInjDruck = xInjKg + wInjKg;
  const xInjGr = xInjDruck + wInjDruck;
  const xEinbauten = xInjGr + wInjGr;

  // Group Header Fill
  doc.setFillColor(...tableHeaderFill);
  doc.rect(marginX, tableY, contentW, h1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...black);
  doc.text('Bohrung', xBohrung + 185 / 2, tableY + 3.4, { align: 'center' });
  doc.text('Injektion', xInjektion + 54 / 2, tableY + 3.4, { align: 'center' });
  doc.text('Einbauten', xEinbauten + wEinb / 2, tableY + 3.4, { align: 'center' });

  // Sub-headers
  const hy = tableY + h1;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.1);
  doc.text('Datum', xDatum + wDatum / 2, hy + 4.8, { align: 'center' });
  doc.text('Anker Nr.', xNr + wNr / 2, hy + 4.8, { align: 'center' });
  doc.text('β= Neigung', xNeig + wNeig / 2, hy + 3.3, { align: 'center' });
  doc.text('zum Horizont', xNeig + wNeig / 2, hy + 6.1, { align: 'center' });

  doc.setFontSize(5.5);
  doc.text('Bohrtiefe', xVerr + wVerr / 2, hy + 2.4, { align: 'center' });
  doc.text('verrohrt / unverrohrt', xVerr + wVerr / 2, hy + 4.7, { align: 'center' });
  doc.text('bezeichnen', xVerr + wVerr / 2, hy + 7.0, { align: 'center' });

  doc.setFontSize(6.0);
  doc.text('Bohrtiefe in m', xTiefe + wTiefe / 2, hy + 3.2, { align: 'center' });
  doc.text('von   -   bis', xTiefe + wTiefe / 2, hy + 6.4, { align: 'center' });

  doc.setFontSize(6.1);
  doc.text(
    'Beschreibung des Baugrunds mit Angaben über Bohrhindernisse,',
    xDesc + wDesc / 2,
    hy + 3.4,
    { align: 'center' }
  );
  doc.text(
    'Hohlräume, Grundwasser und Wassereintritte',
    xDesc + wDesc / 2,
    hy + 6.4,
    { align: 'center' }
  );

  doc.setFontSize(6.0);
  doc.text('Gruppen h', xGrB + wGrB / 2, hy + 3.4, { align: 'center' });
  doc.text('Bohrhindernis', xGrB + wGrB / 2, hy + 6.4, { align: 'center' });

  // Injektionsgut header
  doc.setFontSize(6.3);
  doc.text('Injektionsgut:', xInjDatum + 1.2, hy + 3.0);
  if (protocol.header.injektionsgutTyp) {
    doc.setFont('helvetica', 'bold');
    const gutClip =
      doc.splitTextToSize(protocol.header.injektionsgutTyp, 54 - 18)[0] || '';
    doc.text(gutClip, xInjDatum + 17, hy + 3.0);
    doc.setFont('helvetica', 'normal');
  }
  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, xInjektion, hy + 4.2, xEinbauten, hy + 4.2);

  doc.setFontSize(5.7);
  doc.text('Datum', xInjDatum + wInjDatum / 2, hy + 6.9, { align: 'center' });
  doc.text('Menge in kg', xInjKg + wInjKg / 2, hy + 6.9, { align: 'center' });
  doc.text('Druck', xInjDruck + wInjDruck / 2, hy + 6.9, { align: 'center' });
  doc.text('Gruppen h', xInjGr + wInjGr / 2, hy + 6.9, { align: 'center' });

  doc.setFontSize(6.0);
  doc.text('Nachinjektionsschläuche /', xEinbauten + wEinb / 2, hy + 3.4, {
    align: 'center',
  });
  doc.text('Gewebesack', xEinbauten + wEinb / 2, hy + 6.4, { align: 'center' });

  // Header Borders
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.line(marginX, hy, marginX + contentW, hy);
  doc.line(marginX, tableY + headerTotalH, marginX + contentW, tableY + headerTotalH);

  // 4 Blocks
  for (let bIdx = 0; bIdx < 4; bIdx += 1) {
    const block = protocol.blocks[bIdx];
    const by = tableY + headerTotalH + bIdx * blockH;

    // Grey Ankerlänge box spanning Datum + Nr + Neigung in rows 3..4 (subRowH * 2..4)
    const ankerBoxY = by + subRowH * 2;
    const ankerBoxW = wDatum + wNr + wNeig;
    doc.setFillColor(...subGrayFill);
    doc.rect(xBohrung, ankerBoxY, ankerBoxW, subRowH * 2, 'F');

    // Dotted horizontal dividers inside block
    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.18);
    for (let r = 1; r < 5; r += 1) {
      const ry = by + r * subRowH;
      if (r === 1) {
        // Skip Cols 1..4 for row 1 (top half of Datum/Nr/Neigung/verrohrt)
        drawDottedLine(doc, xTiefe, ry, marginX + contentW, ry);
      } else if (r === 2) {
        drawDottedLine(doc, xBohrung, ry, marginX + contentW, ry);
      } else if (r === 3) {
        drawDottedLine(doc, xTiefe, ry, marginX + contentW, ry);
      } else {
        drawDottedLine(doc, xBohrung, ry, marginX + contentW, ry);
      }
    }

    // Cols 1..3 values (Datum, Anker Nr., Neigung)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...black);
    if (block.datum) {
      doc.text(formatDateDE(block.datum), xDatum + wDatum / 2, by + 7.2, {
        align: 'center',
      });
    }
    if (block.ankerNr) {
      doc.setFont('helvetica', 'bold');
      doc.text(block.ankerNr, xNr + wNr / 2, by + 7.2, { align: 'center' });
      doc.setFont('helvetica', 'normal');
    }
    if (stripDegree(block.neigung)) {
      doc.text(formatNeigung(block.neigung), xNeig + wNeig / 2, by + 7.2, {
        align: 'center',
      });
    }

    // Ankerlänge row
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text('Ankerlänge=', xBohrung + 1.5, ankerBoxY + 7.4);
    if (block.ankerlaenge.trim()) {
      doc.text(formatCellNum(block.ankerlaenge), xBohrung + ankerBoxW - 6.5, ankerBoxY + 7.4, {
        align: 'right',
      });
    }
    doc.text('m', xBohrung + ankerBoxW - 2.2, ankerBoxY + 7.4, { align: 'right' });

    // Col 4: verrohrt / unverrohrt
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.1);
    doc.text('verrohrt', xVerr + 1.2, by + 7.4);
    if (block.verrohrtM.trim()) {
      doc.text(formatCellNum(block.verrohrtM), xTiefe - 5.2, by + 7.4, {
        align: 'right',
      });
    }
    doc.text('m', xTiefe - 1.5, by + 7.4, { align: 'right' });

    doc.text('unverrohrt', xVerr + 1.2, ankerBoxY + 7.4);
    if (block.unverrohrtM.trim()) {
      doc.text(formatCellNum(block.unverrohrtM), xTiefe - 5.2, ankerBoxY + 7.4, {
        align: 'right',
      });
    }
    doc.text('m', xTiefe - 1.5, ankerBoxY + 7.4, { align: 'right' });

    // Row 5 (Cols 1..4): Spülmedium
    const spuelY = by + subRowH * 4 + 4.1;
    doc.setFontSize(6.1);
    doc.text('Spülmedium =', xBohrung + 1.5, spuelY);
    const medOptions: Array<{ label: string; key: SpuelbohrProtocol['blocks'][0]['spuelmedium']; cx: number }> = [
      { label: 'Luft', key: 'Luft', cx: xBohrung + 20.5 },
      { label: 'Wasser', key: 'Wasser', cx: xBohrung + 32.5 },
      { label: 'PU - Schaum', key: 'PU - Schaum', cx: xBohrung + 48.0 },
    ];
    medOptions.forEach((opt, mIdx) => {
      doc.setDrawColor(...lineDark);
      doc.setLineWidth(0.25);
      doc.circle(opt.cx, spuelY - 1.0, 1.0, 'S');
      if (block.spuelmedium === opt.key) {
        doc.setFillColor(...black);
        doc.circle(opt.cx, spuelY - 1.0, 0.55, 'F');
      }
      doc.text(opt.label, opt.cx + 1.8, spuelY);
      if (mIdx < 2) {
        doc.text('/', opt.cx + (mIdx === 0 ? 8.2 : 11.5), spuelY);
      }
    });

    // Cols 5..7: 5 Baugrund rows
    for (let r = 0; r < 5; r += 1) {
      const gr = block.bohrRows[r];
      const ry = by + r * subRowH + 4.1;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...black);
      doc.text('-', xTiefe + wTiefe / 2, ry, { align: 'center' });
      if (gr.von.trim()) {
        doc.text(formatCellNum(gr.von), xTiefe + wTiefe / 2 - 2.2, ry, {
          align: 'right',
        });
      }
      if (gr.bis.trim()) {
        doc.text(formatCellNum(gr.bis), xTiefe + wTiefe / 2 + 2.2, ry, {
          align: 'left',
        });
      }
      if (gr.beschreibung.trim()) {
        const descClip = doc.splitTextToSize(gr.beschreibung, wDesc - 3)[0] || '';
        doc.text(descClip, xDesc + 1.4, ry);
      }
      if (gr.gruppenH.trim()) {
        doc.text(formatCellNum(gr.gruppenH), xGrB + wGrB / 2, ry, {
          align: 'center',
        });
      }
    }

    // Injektion: 5 rows (Primär-Injektion, 1, 2, 3, 4)
    for (let r = 0; r < 5; r += 1) {
      const inj = block.injektionRows[r];
      const ry = by + r * subRowH + 4.1;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.7);
      doc.setTextColor(...muted);
      doc.text(inj.label, xInjDatum + 1.0, ry);

      doc.setFontSize(6.0);
      doc.setTextColor(...black);
      if (inj.datum) {
        doc.text(formatDateDE(inj.datum), xInjDatum + wInjDatum - 0.8, ry, {
          align: 'right',
        });
      }
      if (inj.mengeKg.trim()) {
        doc.text(formatCellNum(inj.mengeKg), xInjKg + wInjKg - 1.2, ry, {
          align: 'right',
        });
      }
      if (inj.druck.trim()) {
        const dClip = doc.splitTextToSize(inj.druck, wInjDruck - 2)[0] || '';
        doc.text(dClip, xInjDruck + wInjDruck / 2, ry, { align: 'center' });
      }
      if (inj.gruppenH.trim()) {
        doc.text(formatCellNum(inj.gruppenH), xInjGr + wInjGr / 2, ry, {
          align: 'center',
        });
      }
    }

    // Einbauten: 5 rows
    const drawCheckbox = (cx: number, cy: number, checked: boolean) => {
      doc.setDrawColor(...lineDark);
      doc.setLineWidth(0.25);
      doc.rect(cx, cy - 2.3, 2.6, 2.6);
      if (checked) {
        doc.setLineWidth(0.35);
        doc.line(cx + 0.4, cy - 1.0, cx + 1.1, cy - 0.2);
        doc.line(cx + 1.1, cy - 0.2, cx + 2.2, cy - 2.0);
      }
    };

    const eX = xEinbauten + 1.6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.9);
    doc.setTextColor(...black);

    // Row 1: Primär - Injektionsschlauch
    const e1Y = by + 4.1;
    drawCheckbox(eX, e1Y, block.primaerSchlauch);
    doc.text('Primär - Injektionsschlauch', eX + 4.0, e1Y);

    // Row 2: [Anzahl] x Nachinjektionsschlauch
    const e2Y = by + subRowH + 4.1;
    if (block.nachinjektionsschlauchAnzahl.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.text(block.nachinjektionsschlauchAnzahl.trim(), eX + 3.2, e2Y, {
        align: 'right',
      });
      doc.setFont('helvetica', 'normal');
    }
    doc.text('x Nachinjektionsschlauch', eX + 4.5, e2Y);

    // Row 3: Ringleitung
    const e3Y = by + subRowH * 2 + 4.1;
    drawCheckbox(eX, e3Y, block.ringleitung);
    doc.text('Ringleitung', eX + 4.0, e3Y);

    // Row 4: mit Gewebesack
    const e4Y = by + subRowH * 3 + 4.1;
    drawCheckbox(eX, e4Y, block.mitGewebesack);
    doc.text('mit Gewebesack', eX + 4.0, e4Y);

    // Row 5: Ankertyp=
    const e5Y = by + subRowH * 4 + 4.1;
    doc.setFont('helvetica', 'bold');
    doc.text('Ankertyp=', eX, e5Y);
    if (block.ankertyp.trim()) {
      const typClip = doc.splitTextToSize(block.ankertyp, wEinb - 15)[0] || '';
      doc.text(typClip, eX + 12.5, e5Y);
    }

    // Solid line between blocks
    doc.setDrawColor(...lineDark);
    doc.setLineWidth(0.32);
    doc.line(marginX, by + blockH, marginX + contentW, by + blockH);

    // Dotted vertical lines inside block
    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.18);
    drawDottedLine(doc, xNr, by, xNr, by + subRowH * 2);
    drawDottedLine(doc, xNeig, by, xNeig, by + subRowH * 2);
    drawDottedLine(doc, xVerr, by, xVerr, by + subRowH * 4);
    drawDottedLine(doc, xTiefe, by, xTiefe, by + blockH);
    drawDottedLine(doc, xDesc, by, xDesc, by + blockH);
    drawDottedLine(doc, xGrB, by, xGrB, by + blockH);
    drawDottedLine(doc, xInjKg, by, xInjKg, by + blockH);
    drawDottedLine(doc, xInjDruck, by, xInjDruck, by + blockH);
    drawDottedLine(doc, xInjGr, by, xInjGr, by + blockH);
  }

  // Outer Frame & Major Vertical Dividers
  const tableTotalH = headerTotalH + blockH * 4;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.35);
  doc.rect(marginX, tableY, contentW, tableTotalH);
  doc.line(xInjektion, tableY, xInjektion, tableY + tableTotalH);
  doc.line(xEinbauten, tableY, xEinbauten, tableY + tableTotalH);

  // Header dotted verticals
  doc.setDrawColor(...lineDot);
  doc.setLineWidth(0.18);
  drawDottedLine(doc, xNr, hy, xNr, hy + h2);
  drawDottedLine(doc, xNeig, hy, xNeig, hy + h2);
  drawDottedLine(doc, xVerr, hy, xVerr, hy + h2);
  drawDottedLine(doc, xTiefe, hy, xTiefe, hy + h2);
  drawDottedLine(doc, xDesc, hy, xDesc, hy + h2);
  drawDottedLine(doc, xGrB, hy, xGrB, hy + h2);
  drawDottedLine(doc, xInjKg, hy + 4.2, xInjKg, hy + h2);
  drawDottedLine(doc, xInjDruck, hy + 4.2, xInjDruck, hy + h2);
  drawDottedLine(doc, xInjGr, hy + 4.2, xInjGr, hy + h2);

  // Bottom Bohrmeister Signature (NO summary table below!)
  const sigY = tableY + tableTotalH + 10.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...black);
  doc.text('Bohrmeister:', marginX + 190, sigY);

  const sigImg =
    baustelle.bohrmeisterUnterschrift || protocol.header.bohrmeisterUnterschrift;
  if (sigImg) {
    try {
      doc.addImage(sigImg, 'PNG', marginX + 214, sigY - 8.5, 42, 9.5);
    } catch {
      if (protocol.header.bohrmeister) {
        doc.setFont('helvetica', 'normal');
        doc.text(protocol.header.bohrmeister, marginX + 214, sigY);
      }
    }
  } else if (protocol.header.bohrmeister) {
    doc.setFont('helvetica', 'normal');
    doc.text(protocol.header.bohrmeister, marginX + 214, sigY);
  }
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.25);
  doc.line(marginX + 212, sigY + 1.2, marginX + contentW, sigY + 1.2);
}

// ---------------------------------------------------------------------------
// 4. Separate On-Demand Abrechnungs-Zusammenfassung Spülbohren (A4 Landscape)
// ---------------------------------------------------------------------------

function renderSpuelbohrBillingSummaryPage(
  doc: jsPDF,
  baustelle: Baustelle,
  spuelbohrProtocols: SpuelbohrProtocol[]
): void {
  const pageW = 297;
  const marginX = 11;
  const contentW = pageW - marginX * 2; // 275mm

  const black: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [71, 85, 105];
  const greyBandFill: [number, number, number] = [217, 217, 217];
  const headerFill: [number, number, number] = [241, 245, 249];
  const lineDark: [number, number, number] = [30, 41, 59];
  const lineDot: [number, number, number] = [148, 163, 184];

  drawGhelmaLogo(doc, marginX, 7.5, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...black);
  doc.text('Abrechnung / Bauführung', pageW - marginX, 13.5, { align: 'right' });
  doc.text(`Stand: ${new Date().toLocaleDateString('de-CH')}`, pageW - marginX, 18.0, {
    align: 'right',
  });

  doc.setDrawColor(...lineDot);
  drawDottedLine(doc, marginX, 25, pageW - marginX, 25);

  doc.setFillColor(...greyBandFill);
  doc.rect(marginX, 26.5, contentW, 10.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...black);
  doc.text('Abrechnungs-Zusammenfassung Spülbohren', marginX + 2, 31.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    baustelle.firma || 'Ghelma AG Spezialtiefbau',
    marginX + 2,
    35.4
  );
  doc.setFont('helvetica', 'bold');
  doc.text(
    `${spuelbohrProtocols.length} ${spuelbohrProtocols.length === 1 ? 'Protokoll' : 'Protokolle'}`,
    pageW - marginX - 2,
    31.5,
    { align: 'right' }
  );

  // Site Metadata
  const metaY = 40;
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.3);
  doc.rect(marginX, metaY, contentW, 11);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Projekt:', marginX + 2.5, metaY + 4.3);
  doc.setFont('helvetica', 'normal');
  doc.text(baustelle.projekt || '—', marginX + 18, metaY + 4.3);

  doc.setFont('helvetica', 'bold');
  doc.text('KTR:', marginX + 2.5, metaY + 9.0);
  doc.setFont('helvetica', 'normal');
  doc.text(baustelle.ktr || '—', marginX + 18, metaY + 9.0);

  doc.setFont('helvetica', 'bold');
  doc.text('Bohrgerät / Pumpe:', marginX + 135, metaY + 4.3);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${baustelle.bohrgeraet || '—'} / ${baustelle.injektionspumpe || '—'}`,
    marginX + 170,
    metaY + 4.3
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Bohrmeister:', marginX + 135, metaY + 9.0);
  doc.setFont('helvetica', 'normal');
  doc.text(baustelle.bohrmeister || '—', marginX + 170, metaY + 9.0);

  const groups = groupSpuelbohrByAnkertyp(spuelbohrProtocols);
  const overall = computeSpuelbohrTotals(spuelbohrProtocols);

  // Group Table by Ankertyp
  const tableY = 55;
  const tCols = [52, 18, 24, 24, 24, 22, 24, 24, 22, 41]; // sum = 275mm
  const tHeaders = [
    'Ankertyp',
    'Anzahl',
    'Ankerlänge (m)',
    'Verrohrt (m)',
    'Unverrohrt (m)',
    'Bohrhind. (h)',
    'Primär-Inj. (kg)',
    'Nach-Inj. (kg)',
    'Inj. Total (kg)',
    'Einbauten (P / N / R / G)',
  ];

  doc.setFillColor(...headerFill);
  doc.rect(marginX, tableY, contentW, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...black);

  let tx = marginX;
  const tOffsets: number[] = [];
  for (let i = 0; i < tCols.length; i += 1) {
    tOffsets.push(tx);
    doc.text(tHeaders[i], tx + (i === 0 || i === 9 ? 2 : tCols[i] - 2), tableY + 5.2, {
      align: i === 0 || i === 9 ? 'left' : 'right',
    });
    tx += tCols[i];
  }

  const renderTotalsRow = (
    label: string,
    tot: SpuelbohrTotals,
    ry: number,
    isBold: boolean
  ) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...black);

    const cells = [
      label,
      formatNumber(tot.anzahlAnker, 0),
      formatNumber(tot.ankerlaengeTotal),
      formatNumber(tot.verrohrtTotal),
      formatNumber(tot.unverrohrtTotal),
      formatNumber(tot.bohrhindernisStdTotal),
      formatNumber(tot.primaerInjektionKg),
      formatNumber(tot.nachinjektionKg),
      formatNumber(tot.injektionsgutTotalKg),
      `P:${tot.primaerSchlauchCount} · N:${formatNumber(tot.nachinjektionsschlauchTotal, 0)} · R:${tot.ringleitungCount} · G:${tot.mitGewebesackCount}`,
    ];

    for (let i = 0; i < cells.length; i += 1) {
      const clip = doc.splitTextToSize(cells[i], tCols[i] - 3)[0] || '';
      doc.text(clip, tOffsets[i] + (i === 0 || i === 9 ? 2 : tCols[i] - 2), ry + 4.7, {
        align: i === 0 || i === 9 ? 'left' : 'right',
      });
    }
  };

  let curY = tableY + 8;
  const rowH = 6.8;

  groups.forEach((grp) => {
    doc.setDrawColor(...lineDot);
    doc.setLineWidth(0.2);
    doc.line(marginX, curY + rowH, marginX + contentW, curY + rowH);
    renderTotalsRow(grp.ankertyp, grp.totals, curY, false);
    curY += rowH;
  });

  if (groups.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text('Noch keine erfassten Spülbohr-Anker vorhanden.', marginX + 3, curY + 5);
    curY += rowH;
  }

  // Overall Total Row
  doc.setFillColor(...greyBandFill);
  doc.rect(marginX, curY, contentW, rowH, 'F');
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.35);
  doc.line(marginX, curY, marginX + contentW, curY);
  renderTotalsRow('GESAMTTOTAL SPÜLBOHREN', overall, curY, true);
  curY += rowH;

  doc.rect(marginX, tableY, contentW, curY - tableY);

  // Per-Protocol Breakdown
  const listY = curY + 8;
  if (listY < 165 && spuelbohrProtocols.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...black);
    doc.text('Übersicht nach Protokoll:', marginX, listY);

    let py = listY + 4;
    const sorted = [...spuelbohrProtocols].sort((a, b) => a.nummer - b.nummer);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    for (const p of sorted) {
      if (py > 188) break;
      const pt = computeSpuelbohrTotalsFromBlocks(p.blocks);
      const lineText = `Protokoll Nr. ${p.nummer} (${p.header.bohrzweck || 'Spülbohren'} · ${p.header.bohrDurchmesser || '—'}) — ${pt.anzahlAnker} Anker · ${formatNumber(pt.ankerlaengeTotal)} m Länge (${formatNumber(pt.verrohrtTotal)} m verrohrt / ${formatNumber(pt.unverrohrtTotal)} m unverrohrt) · ${formatNumber(pt.injektionsgutTotalKg)} kg Injektionsgut · ${formatNumber(pt.bohrhindernisStdTotal + pt.injektionGruppenHTotal)} h Gruppenstd.`;
      doc.text(lineText, marginX + 2, py + 3);
      py += 5.2;
    }
  }

  // Signature Footer
  const sigY = 195;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...muted);
  doc.text(
    'Legende Einbauten: P = Primär-Injektionsschlauch · N = Nachinjektionsschläuche · R = Ringleitung · G = mit Gewebesack',
    marginX,
    sigY
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...black);
  doc.text('Bohrmeister / Bauführung:', marginX + 178, sigY);
  if (baustelle.bohrmeisterUnterschrift) {
    try {
      doc.addImage(baustelle.bohrmeisterUnterschrift, 'PNG', marginX + 218, sigY - 8.5, 42, 9.5);
    } catch {
      // ignore
    }
  }
  doc.setDrawColor(...lineDark);
  doc.setLineWidth(0.25);
  doc.line(marginX + 216, sigY + 1.2, marginX + contentW, sigY + 1.2);
}

// ---------------------------------------------------------------------------
// 5. Stunden-Zusammenfassung Tagesrapporte (Positionen x Personen, A4 Landscape)
// ---------------------------------------------------------------------------

function renderTagesrapportSummaryPages(
  doc: jsPDF,
  baustelle: Baustelle,
  rapporte: Tagesrapport[],
  filterLabel: string,
  includeZeroRows: boolean
): void {
  const pageW = 297;
  const pageH = 210;
  const marginX = 11;
  const contentW = pageW - marginX * 2; // 275mm

  const black: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [71, 85, 105];
  const greyBandFill: [number, number, number] = [217, 217, 217];
  const headerFill: [number, number, number] = [241, 245, 249];
  const lineDark: [number, number, number] = [30, 41, 59];
  const lineDot: [number, number, number] = [148, 163, 184];

  const summary = computeTagesrapportePositionSummary(rapporte);
  const arbeitRows = includeZeroRows
    ? summary.arbeitPositions
    : summary.arbeitPositions.filter((r) => r.totalHours > 0);
  const regieRows = includeZeroRows
    ? summary.regiePositions
    : summary.regiePositions.filter((r) => r.totalHours > 0);

  const persons = summary.persons;

  const drawPageHeader = (pageNum: number, subtitleSuffix = '') => {
    drawGhelmaLogo(doc, marginX, 7.5, 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...black);
    doc.text('Auswertung / Bauführung', pageW - marginX, 13.5, { align: 'right' });
    doc.text(
      `Stand: ${new Date().toLocaleDateString('de-CH')} · Seite ${pageNum}`,
      pageW - marginX,
      18.0,
      { align: 'right' }
    );

    doc.setDrawColor(...lineDot);
    drawDottedLine(doc, marginX, 25, pageW - marginX, 25);

    doc.setFillColor(...greyBandFill);
    doc.rect(marginX, 26.5, contentW, 10.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...black);
    doc.text(
      `Zusammenfassung Tagesrapporte — Stunden nach Position & Person${subtitleSuffix}`,
      marginX + 2,
      31.3
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.text(
      `${baustelle.firma || 'Ghelma AG Spezialtiefbau'} · ${filterLabel}`,
      marginX + 2,
      35.4
    );
    doc.setFont('helvetica', 'bold');
    doc.text(
      `${rapporte.length} ${rapporte.length === 1 ? 'Tagesrapport' : 'Tagesrapporte'} · ${formatNumber(summary.grandTotalHours)} h Total`,
      pageW - marginX - 2,
      31.5,
      { align: 'right' }
    );

    const metaY = 40;
    doc.setDrawColor(...lineDark);
    doc.setLineWidth(0.3);
    doc.rect(marginX, metaY, contentW, 10);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Projekt:', marginX + 2.5, metaY + 4.1);
    doc.setFont('helvetica', 'normal');
    doc.text(baustelle.projekt || '—', marginX + 18, metaY + 4.1);

    doc.setFont('helvetica', 'bold');
    doc.text('KTR:', marginX + 2.5, metaY + 8.3);
    doc.setFont('helvetica', 'normal');
    doc.text(baustelle.ktr || '—', marginX + 18, metaY + 8.3);

    doc.setFont('helvetica', 'bold');
    doc.text('Ausgeführt:', marginX + 145, metaY + 4.1);
    doc.setFont('helvetica', 'normal');
    doc.text(`${formatNumber(summary.totalArbeitHours)} h`, marginX + 168, metaY + 4.1);

    doc.setFont('helvetica', 'bold');
    doc.text('Regiearbeiten:', marginX + 145, metaY + 8.3);
    doc.setFont('helvetica', 'normal');
    doc.text(`${formatNumber(summary.totalRegieHours)} h`, marginX + 168, metaY + 8.3);

    doc.setFont('helvetica', 'bold');
    doc.text('Gesamttotal:', marginX + 215, metaY + 6.2);
    doc.text(`${formatNumber(summary.grandTotalHours)} h`, pageW - marginX - 3, metaY + 6.2, {
      align: 'right',
    });
  };

  if (persons.length === 0 && arbeitRows.length === 0 && regieRows.length === 0) {
    drawPageHeader(1);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    doc.text(
      'Keine Personalstunden in den ausgewählten Tagesrapporten vorhanden.',
      marginX,
      62
    );
    return;
  }

  // Split persons into chunks of max 10 per horizontal block so columns stay legible
  const MAX_PERSONS_PER_PASS = 10;
  const personChunks: Array<typeof persons> = [];
  if (persons.length === 0) {
    personChunks.push([]);
  } else {
    for (let i = 0; i < persons.length; i += MAX_PERSONS_PER_PASS) {
      personChunks.push(persons.slice(i, i + MAX_PERSONS_PER_PASS));
    }
  }

  type RenderRow =
    | { kind: 'section'; title: string }
    | { kind: 'position'; row: TagesrapportPositionRow }
    | { kind: 'subtotal'; label: string; getVal: (key: string) => number; total: number }
    | { kind: 'grandtotal'; label: string; getVal: (key: string) => number; total: number };

  const allRenderRows: RenderRow[] = [];
  if (arbeitRows.length > 0) {
    allRenderRows.push({ kind: 'section', title: 'Ausgeführte Arbeiten' });
    arbeitRows.forEach((row) => allRenderRows.push({ kind: 'position', row }));
    allRenderRows.push({
      kind: 'subtotal',
      label: 'Total Ausgeführte Arbeiten',
      getVal: (k) => persons.find((p) => p.key === k)?.arbeitHours ?? 0,
      total: summary.totalArbeitHours,
    });
  }
  if (regieRows.length > 0) {
    allRenderRows.push({ kind: 'section', title: 'Regiearbeiten' });
    regieRows.forEach((row) => allRenderRows.push({ kind: 'position', row }));
    allRenderRows.push({
      kind: 'subtotal',
      label: 'Total Regiearbeiten',
      getVal: (k) => persons.find((p) => p.key === k)?.regieHours ?? 0,
      total: summary.totalRegieHours,
    });
  }
  allRenderRows.push({
    kind: 'grandtotal',
    label: 'GESAMTTOTAL ALLE POSITIONEN',
    getVal: (k) => persons.find((p) => p.key === k)?.totalHours ?? 0,
    total: summary.grandTotalHours,
  });

  let pageNumber = 0;

  personChunks.forEach((chunkPersons, chunkIdx) => {
    const posColW = 72;
    const totalColW = 23;
    const availPersonW = contentW - posColW - totalColW;
    const pColW =
      chunkPersons.length > 0 ? Math.min(26, availPersonW / chunkPersons.length) : 0;
    const tableW = posColW + pColW * chunkPersons.length + totalColW;

    const drawTableHeader = (y: number): number => {
      const h = 8.5;
      doc.setFillColor(...headerFill);
      doc.rect(marginX, y, tableW, h, 'F');
      doc.setDrawColor(...lineDark);
      doc.setLineWidth(0.3);
      doc.rect(marginX, y, tableW, h);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...black);
      doc.text('Position / Tätigkeit', marginX + 2, y + 5.5);

      let cx = marginX + posColW;
      chunkPersons.forEach((person) => {
        doc.setDrawColor(...lineDot);
        doc.setLineWidth(0.2);
        doc.line(cx, y, cx, y + h);
        const clipped = doc.splitTextToSize(person.name, pColW - 2.5)[0] || '';
        doc.text(clipped, cx + pColW - 1.8, y + 5.5, { align: 'right' });
        cx += pColW;
      });

      doc.setDrawColor(...lineDark);
      doc.setLineWidth(0.25);
      doc.line(cx, y, cx, y + h);
      doc.text('Total (h)', cx + totalColW - 2, y + 5.5, { align: 'right' });

      return y + h;
    };

    const startNewPage = (): number => {
      if (pageNumber > 0) {
        doc.addPage('a4', 'landscape');
      }
      pageNumber += 1;
      const suffix =
        personChunks.length > 1
          ? ` (Personen ${chunkIdx * MAX_PERSONS_PER_PASS + 1}–${
              chunkIdx * MAX_PERSONS_PER_PASS + chunkPersons.length
            })`
          : '';
      drawPageHeader(pageNumber, suffix);
      return drawTableHeader(54);
    };

    let curY = startNewPage();
    const rowH = 6.2;
    const maxY = pageH - 15;

    for (const item of allRenderRows) {
      if (curY + rowH > maxY) {
        curY = startNewPage();
      }

      if (item.kind === 'section') {
        doc.setFillColor(226, 232, 240);
        doc.rect(marginX, curY, tableW, rowH, 'F');
        doc.setDrawColor(...lineDark);
        doc.setLineWidth(0.25);
        doc.rect(marginX, curY, tableW, rowH);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...black);
        doc.text(item.title, marginX + 2, curY + 4.3);
        curY += rowH;
        continue;
      }

      const isTotal = item.kind === 'subtotal' || item.kind === 'grandtotal';
      if (item.kind === 'grandtotal') {
        doc.setFillColor(...greyBandFill);
        doc.rect(marginX, curY, tableW, rowH + 0.6, 'F');
      } else if (item.kind === 'subtotal') {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, curY, tableW, rowH, 'F');
      }

      const activeH = item.kind === 'grandtotal' ? rowH + 0.6 : rowH;
      doc.setDrawColor(...(isTotal ? lineDark : lineDot));
      doc.setLineWidth(isTotal ? 0.3 : 0.2);
      doc.rect(marginX, curY, tableW, activeH);

      doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...black);

      const labelText =
        item.kind === 'position' ? item.row.label : item.label;
      const clippedLabel = doc.splitTextToSize(labelText, posColW - 3.5)[0] || '';
      doc.text(clippedLabel, marginX + 2, curY + 4.3);

      let cx = marginX + posColW;
      chunkPersons.forEach((person) => {
        doc.setDrawColor(...lineDot);
        doc.setLineWidth(0.2);
        doc.line(cx, curY, cx, curY + activeH);
        const val =
          item.kind === 'position'
            ? item.row.hoursByPerson[person.key] ?? 0
            : item.getVal(person.key);
        if (val > 0 || isTotal) {
          doc.setTextColor(...(val > 0 ? black : muted));
          doc.text(val > 0 ? formatNumber(val) : '—', cx + pColW - 1.8, curY + 4.3, {
            align: 'right',
          });
        }
        cx += pColW;
      });

      doc.setDrawColor(...lineDark);
      doc.setLineWidth(0.25);
      doc.line(cx, curY, cx, curY + activeH);
      const rowTotal = item.kind === 'position' ? item.row.totalHours : item.total;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...black);
      doc.text(
        rowTotal > 0 ? formatNumber(rowTotal) : '0',
        cx + totalColW - 2,
        curY + 4.3,
        { align: 'right' }
      );

      curY += activeH;
    }
  });
}

// ---------------------------------------------------------------------------
// Public Export API
// ---------------------------------------------------------------------------

export function buildProtocolPdf(baustelle: Baustelle, protocol: Protocol): jsPDF {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  renderProtocolPage(doc, baustelle, protocol);
  return doc;
}

export async function downloadProtocolPdf(
  baustelle: Baustelle,
  protocol: Protocol
): Promise<void> {
  await ensureGhelmaLogoLoaded();
  const doc = buildProtocolPdf(baustelle, protocol);
  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  doc.save(`Ankerprotokoll_${ktr}_${projekt}_P${protocol.nummer}.pdf`);
}

export async function downloadCombinedProtocolsPdf(
  baustelle: Baustelle,
  selectedProtocols: Protocol[]
): Promise<void> {
  const sorted = [...selectedProtocols].sort((a, b) => a.nummer - b.nummer);
  if (sorted.length === 0) return;

  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  sorted.forEach((prot, idx) => {
    if (idx > 0) doc.addPage('a4', 'landscape');
    renderProtocolPage(doc, baustelle, prot);
  });

  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  const nums = sorted.map((p) => `P${p.nummer}`).join('-');
  doc.save(`Ankerprotokoll_${ktr}_${projekt}_${nums}.pdf`);
}

export async function downloadTagesrapportPdf(
  baustelle: Baustelle,
  rapport: Tagesrapport
): Promise<void> {
  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  renderTagesrapportPage(doc, baustelle, rapport);
  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const sparte = sanitizeFilename(rapport.sparte);
  const datum = sanitizeFilename(rapport.datum || `TR${rapport.nummer}`);
  doc.save(`Tagesrapport_${ktr}_${sparte}_${datum}.pdf`);
}

export async function downloadCombinedTagesrapportePdf(
  baustelle: Baustelle,
  rapporte: Tagesrapport[],
  suffix = ''
): Promise<void> {
  const sorted = [...rapporte].sort((a, b) => a.nummer - b.nummer);
  if (sorted.length === 0) return;

  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  sorted.forEach((r, idx) => {
    if (idx > 0) doc.addPage('a4', 'portrait');
    renderTagesrapportPage(doc, baustelle, r);
  });

  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  const tag = suffix ? `_${sanitizeFilename(suffix)}` : '';
  doc.save(`Tagesrapporte_${ktr}_${projekt}${tag}.pdf`);
}

export async function downloadSpuelbohrPdf(
  baustelle: Baustelle,
  protocol: SpuelbohrProtocol
): Promise<void> {
  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  renderSpuelbohrPage(doc, baustelle, protocol);
  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  doc.save(`Protokoll_Spuelbohren_${ktr}_${projekt}_Nr${protocol.nummer}.pdf`);
}

export async function downloadCombinedBohrprotokollePdf(
  baustelle: Baustelle,
  selbstbohrend: Protocol[],
  spuelbohr: SpuelbohrProtocol[],
  suffix = ''
): Promise<void> {
  const sortedSelbst = [...selbstbohrend].sort((a, b) => a.nummer - b.nummer);
  const sortedSpuel = [...spuelbohr].sort((a, b) => a.nummer - b.nummer);
  if (sortedSelbst.length === 0 && sortedSpuel.length === 0) return;

  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  let pageIndex = 0;
  for (const prot of sortedSelbst) {
    if (pageIndex > 0) doc.addPage('a4', 'landscape');
    renderProtocolPage(doc, baustelle, prot);
    pageIndex += 1;
  }
  for (const sp of sortedSpuel) {
    if (pageIndex > 0) doc.addPage('a4', 'landscape');
    renderSpuelbohrPage(doc, baustelle, sp);
    pageIndex += 1;
  }

  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  const tag = suffix ? `_${sanitizeFilename(suffix)}` : '';
  doc.save(`Bohrprotokolle_${ktr}_${projekt}${tag}.pdf`);
}

export async function downloadSpuelbohrBillingPdf(
  baustelle: Baustelle,
  spuelbohrProtocols: SpuelbohrProtocol[]
): Promise<void> {
  if (spuelbohrProtocols.length === 0) return;
  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  renderSpuelbohrBillingSummaryPage(doc, baustelle, spuelbohrProtocols);
  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  doc.save(`Spuelbohren_Abrechnung_${ktr}_${projekt}.pdf`);
}

export async function downloadTagesrapportSummaryPdf(
  baustelle: Baustelle,
  rapporte: Tagesrapport[],
  filterLabel = 'Alle Tagesrapporte',
  includeZeroRows = false
): Promise<void> {
  if (rapporte.length === 0) return;
  await ensureGhelmaLogoLoaded();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  renderTagesrapportSummaryPages(
    doc,
    baustelle,
    rapporte,
    filterLabel,
    includeZeroRows
  );
  const ktr = sanitizeFilename(baustelle.ktr || 'KTR');
  const projekt = sanitizeFilename(baustelle.projekt || 'Baustelle');
  doc.save(`Tagesrapporte_Stundenzusammenfassung_${ktr}_${projekt}.pdf`);
}
