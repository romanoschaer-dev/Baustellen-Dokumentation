import {
  AnchorRow,
  GroundRange,
  Protocol,
  ProtocolTotals,
} from '../types/protocol';

export function parseDecimal(value: string | number | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  if (!value) return 0;
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded =
    Math.round(value * Math.pow(10, maxDecimals)) / Math.pow(10, maxDecimals);
  return Number.isInteger(rounded)
    ? rounded.toString()
    : rounded.toFixed(maxDecimals).replace(/\.?0+$/, '');
}

export function formatDateDE(dateStr: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  }
  return trimmed;
}

export function stripDegree(value: string): string {
  return value.replace(/°/g, '').trim();
}

export function formatNeigung(value: string): string {
  const clean = stripDegree(value);
  return clean ? `${clean}°` : '';
}

export function createEmptyRange(): GroundRange {
  return { von: '', bis: '' };
}

export function createEmptyRow(pos: number): AnchorRow {
  return {
    pos,
    datum: '',
    nr: '',
    neigung: '',
    totaleLaenge: '',
    freieLaenge: '',
    lockergestein: '',
    fels: '',
    bloeckeRanges: [createEmptyRange()],
    betonRanges: [createEmptyRange()],
    gruppenstunden: '',
    kuemix: '',
  };
}

export function createEmptyRows(): AnchorRow[] {
  return Array.from({ length: 16 }, (_, idx) => createEmptyRow(idx + 1));
}

export function getRangeLength(range: GroundRange): number {
  if (range.von.trim() === '' || range.bis.trim() === '') return 0;
  const von = parseDecimal(range.von);
  const bis = parseDecimal(range.bis);
  return bis > von ? bis - von : 0;
}

export function getRangesTotal(ranges: GroundRange[] | undefined): number {
  if (!ranges || ranges.length === 0) return 0;
  return ranges.reduce((sum, r) => sum + getRangeLength(r), 0);
}

export function hasAnyRangeInput(ranges: GroundRange[] | undefined): boolean {
  if (!ranges) return false;
  return ranges.some((r) => r.von.trim() !== '' || r.bis.trim() !== '');
}

export function hasInvalidRange(ranges: GroundRange[] | undefined): boolean {
  if (!ranges) return false;
  return ranges.some((r) => {
    const hasVon = r.von.trim() !== '';
    const hasBis = r.bis.trim() !== '';
    if (!hasVon && !hasBis) return false;
    if (hasVon !== hasBis) return true;
    return parseDecimal(r.bis) <= parseDecimal(r.von);
  });
}

export function formatRangesSummary(ranges: GroundRange[] | undefined): string {
  if (!ranges || ranges.length === 0) return '';
  const valid = ranges
    .filter((r) => r.von.trim() !== '' && r.bis.trim() !== '' && parseDecimal(r.bis) > parseDecimal(r.von))
    .map((r) => `${formatNumber(parseDecimal(r.von))}–${formatNumber(parseDecimal(r.bis))}`);
  return valid.join(', ');
}

export function cloneRanges(ranges: GroundRange[]): GroundRange[] {
  if (!ranges || ranges.length === 0) return [createEmptyRange()];
  return ranges.map((r) => ({ von: r.von, bis: r.bis }));
}

export function isRowFilled(row: AnchorRow): boolean {
  return Boolean(
    row.datum.trim() ||
      row.nr.trim() ||
      row.neigung.trim() ||
      parseDecimal(row.totaleLaenge) > 0 ||
      parseDecimal(row.freieLaenge) > 0 ||
      parseDecimal(row.lockergestein) > 0 ||
      parseDecimal(row.fels) > 0 ||
      hasAnyRangeInput(row.bloeckeRanges) ||
      hasAnyRangeInput(row.betonRanges) ||
      parseDecimal(row.gruppenstunden) > 0 ||
      parseDecimal(row.kuemix) > 0
  );
}

export function isRowComplete(row: AnchorRow): boolean {
  const hasGround =
    row.lockergestein.trim() !== '' ||
    row.fels.trim() !== '' ||
    getRangesTotal(row.bloeckeRanges) > 0 ||
    getRangesTotal(row.betonRanges) > 0;

  return Boolean(
    row.datum.trim() &&
      row.nr.trim() &&
      row.neigung.trim() &&
      parseDecimal(row.totaleLaenge) > 0 &&
      hasGround &&
      row.kuemix.trim() !== ''
  );
}

export function getRowGroundSum(row: AnchorRow): number {
  return (
    parseDecimal(row.lockergestein) +
    parseDecimal(row.fels) +
    getRangesTotal(row.bloeckeRanges) +
    getRangesTotal(row.betonRanges)
  );
}

export function computeProtocolTotals(rows: AnchorRow[]): ProtocolTotals {
  let anzahl = 0;
  let completeRows = 0;
  let bohrmeter = 0;
  let freieAnkerlaenge = 0;
  let lockergestein = 0;
  let fels = 0;
  let bloecke = 0;
  let beton = 0;
  let gruppenstunden = 0;
  let injektionsgut = 0;

  for (const row of rows) {
    if (isRowFilled(row)) {
      anzahl += 1;
    }
    if (isRowComplete(row)) {
      completeRows += 1;
    }
    bohrmeter += parseDecimal(row.totaleLaenge);
    freieAnkerlaenge += parseDecimal(row.freieLaenge);
    lockergestein += parseDecimal(row.lockergestein);
    fels += parseDecimal(row.fels);
    bloecke += getRangesTotal(row.bloeckeRanges);
    beton += getRangesTotal(row.betonRanges);
    gruppenstunden += parseDecimal(row.gruppenstunden);
    injektionsgut += parseDecimal(row.kuemix);
  }

  return {
    anzahl,
    completeRows,
    bohrmeter,
    freieAnkerlaenge,
    lockergestein,
    fels,
    bloecke,
    beton,
    gruppenstunden,
    injektionsgut,
  };
}

export function computeBaustelleTotals(siteProtocols: Protocol[]): ProtocolTotals {
  return siteProtocols.reduce<ProtocolTotals>(
    (acc, prot) => {
      const t = computeProtocolTotals(prot.rows);
      return {
        anzahl: acc.anzahl + t.anzahl,
        completeRows: acc.completeRows + t.completeRows,
        bohrmeter: acc.bohrmeter + t.bohrmeter,
        freieAnkerlaenge: acc.freieAnkerlaenge + t.freieAnkerlaenge,
        lockergestein: acc.lockergestein + t.lockergestein,
        fels: acc.fels + t.fels,
        bloecke: acc.bloecke + t.bloecke,
        beton: acc.beton + t.beton,
        gruppenstunden: acc.gruppenstunden + t.gruppenstunden,
        injektionsgut: acc.injektionsgut + t.injektionsgut,
      };
    },
    {
      anzahl: 0,
      completeRows: 0,
      bohrmeter: 0,
      freieAnkerlaenge: 0,
      lockergestein: 0,
      fels: 0,
      bloecke: 0,
      beton: 0,
      gruppenstunden: 0,
      injektionsgut: 0,
    }
  );
}

export function incrementAnchorNumber(baseNr: string, offset: number): string {
  const trimmed = baseNr.trim();
  if (!trimmed) {
    return String(1 + offset);
  }
  const match = /^(.*?)(\d+)$/.exec(trimmed);
  if (!match) {
    return `${trimmed}-${offset + 1}`;
  }
  const prefix = match[1];
  const digits = match[2];
  const nextVal = Number(digits) + offset;
  const padded = String(nextVal).padStart(digits.length, '0');
  return `${prefix}${padded}`;
}

export type GroundSymbol = '///' | 'X' | '0' | '=';

/**
 * Generates up to 40 segments of 0.50m steps (0.50m to 20.00m)
 * Places Beton (=) and Blöcke/Findlinge (0) at their exact von-bis depth positions,
 * then fills remaining borehole depth steps with Lockergestein (///) and Fels (X).
 */
export function buildGroundSegments(row: AnchorRow): Array<GroundSymbol | undefined> {
  const totalSteps = Math.min(
    40,
    Math.max(
      Math.round(parseDecimal(row.totaleLaenge) / 0.5),
      Math.round(getRowGroundSum(row) / 0.5)
    )
  );
  const segments: Array<GroundSymbol | undefined> = Array.from(
    { length: totalSteps },
    () => undefined
  );

  const markRange = (ranges: GroundRange[] | undefined, symbol: GroundSymbol) => {
    if (!ranges) return;
    for (const r of ranges) {
      if (r.von.trim() === '' || r.bis.trim() === '') continue;
      const von = parseDecimal(r.von);
      const bis = parseDecimal(r.bis);
      if (bis <= von) continue;
      for (let i = 0; i < 40; i += 1) {
        const stepStart = i * 0.5;
        const stepEnd = (i + 1) * 0.5;
        const overlap = Math.min(stepEnd, bis) - Math.max(stepStart, von);
        if (overlap >= 0.25) {
          if (i >= segments.length) {
            while (segments.length <= i) segments.push(undefined);
          }
          segments[i] = symbol;
        }
      }
    }
  };

  // Mark Blöcke first, then Beton (if both specified)
  markRange(row.bloeckeRanges, '0');
  markRange(row.betonRanges, '=');

  // Fill remaining empty slots with Lockergestein (///) then Fels (X)
  let lockerRemaining = Math.round(parseDecimal(row.lockergestein) / 0.5);
  let felsRemaining = Math.round(parseDecimal(row.fels) / 0.5);

  for (let i = 0; i < segments.length; i += 1) {
    if (segments[i] !== undefined) continue;
    if (lockerRemaining > 0) {
      segments[i] = '///';
      lockerRemaining -= 1;
    } else if (felsRemaining > 0) {
      segments[i] = 'X';
      felsRemaining -= 1;
    }
  }

  return segments.slice(0, 40);
}

import {
  SpuelbohrBlock,
  SpuelbohrProtocol,
  SpuelbohrTotals,
  Tagesrapport,
  WorkHourRow,
} from '../types/protocol';

export function sumWorkRowsColumns(rows: WorkHourRow[]): number[] {
  const sums = Array.from({ length: 15 }, () => 0);
  for (const row of rows) {
    for (let i = 0; i < 15; i += 1) {
      sums[i] += parseDecimal(row.hours[i]);
    }
  }
  return sums;
}

export function computeTagesrapportTotals(rapport: Tagesrapport): {
  arbeitCols: number[];
  regieCols: number[];
  arbeitPersonalSum: number;
  arbeitMaschinenSum: number;
  regiePersonalSum: number;
  regieMaschinenSum: number;
} {
  const arbeitCols = sumWorkRowsColumns(rapport.ausgefuehrteArbeiten);
  const regieCols = sumWorkRowsColumns(rapport.regiearbeiten);
  return {
    arbeitCols,
    regieCols,
    arbeitPersonalSum: arbeitCols.slice(0, 7).reduce((a, b) => a + b, 0),
    arbeitMaschinenSum: arbeitCols.slice(7, 15).reduce((a, b) => a + b, 0),
    regiePersonalSum: regieCols.slice(0, 7).reduce((a, b) => a + b, 0),
    regieMaschinenSum: regieCols.slice(7, 15).reduce((a, b) => a + b, 0),
  };
}

export interface TagesrapportPersonSummary {
  key: string;
  name: string;
  isUnnamed: boolean;
  arbeitHours: number;
  regieHours: number;
  totalHours: number;
}

export interface TagesrapportPositionRow {
  key: string;
  label: string;
  section: 'ausgefuehrteArbeiten' | 'regiearbeiten';
  hoursByPerson: Record<string, number>;
  totalHours: number;
  sparten: string[];
}

export interface TagesrapportPositionSummary {
  persons: TagesrapportPersonSummary[];
  arbeitPositions: TagesrapportPositionRow[];
  regiePositions: TagesrapportPositionRow[];
  totalArbeitHours: number;
  totalRegieHours: number;
  grandTotalHours: number;
}

export function computeTagesrapportePositionSummary(
  rapporte: Tagesrapport[]
): TagesrapportPositionSummary {
  const sortedRapporte = [...rapporte].sort((a, b) => a.nummer - b.nummer);

  const personMap = new Map<string, TagesrapportPersonSummary>();
  const arbeitMap = new Map<string, TagesrapportPositionRow>();
  const regieMap = new Map<string, TagesrapportPositionRow>();

  const ensurePerson = (rawName: string, colIdx: number): TagesrapportPersonSummary => {
    const trimmed = rawName.trim();
    const isUnnamed = trimmed.length === 0;
    const key = isUnnamed ? `__unnamed_p${colIdx + 1}` : trimmed.toLowerCase();
    const displayName = isUnnamed ? `Ohne Namen (P${colIdx + 1})` : trimmed;

    let entry = personMap.get(key);
    if (!entry) {
      entry = {
        key,
        name: displayName,
        isUnnamed,
        arbeitHours: 0,
        regieHours: 0,
        totalHours: 0,
      };
      personMap.set(key, entry);
    }
    return entry;
  };

  const processSection = (
    rapport: Tagesrapport,
    rows: WorkHourRow[],
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    targetMap: Map<string, TagesrapportPositionRow>
  ) => {
    for (const row of rows) {
      const rawLabel = row.label.trim();
      let rowPersonTotal = 0;
      for (let colIdx = 0; colIdx < 7; colIdx += 1) {
        rowPersonTotal += parseDecimal(row.hours[colIdx]);
      }

      if (!rawLabel && rowPersonTotal === 0) {
        continue;
      }

      const displayLabel = rawLabel || 'Ohne Positionsbezeichnung';
      const posKey = rawLabel ? rawLabel.toLowerCase() : '__empty_label';

      let posEntry = targetMap.get(posKey);
      if (!posEntry) {
        posEntry = {
          key: posKey,
          label: displayLabel,
          section,
          hoursByPerson: {},
          totalHours: 0,
          sparten: [rapport.sparte],
        };
        targetMap.set(posKey, posEntry);
      } else if (!posEntry.sparten.includes(rapport.sparte)) {
        posEntry.sparten.push(rapport.sparte);
      }

      for (let colIdx = 0; colIdx < 7; colIdx += 1) {
        const hours = parseDecimal(row.hours[colIdx]);
        if (hours <= 0) continue;

        const person = ensurePerson(rapport.personalNames[colIdx] ?? '', colIdx);
        posEntry.hoursByPerson[person.key] =
          (posEntry.hoursByPerson[person.key] ?? 0) + hours;
        posEntry.totalHours += hours;

        if (section === 'ausgefuehrteArbeiten') {
          person.arbeitHours += hours;
        } else {
          person.regieHours += hours;
        }
        person.totalHours += hours;
      }
    }
  };

  for (const rapport of sortedRapporte) {
    processSection(
      rapport,
      rapport.ausgefuehrteArbeiten,
      'ausgefuehrteArbeiten',
      arbeitMap
    );
    processSection(rapport, rapport.regiearbeiten, 'regiearbeiten', regieMap);
  }

  const persons = Array.from(personMap.values()).sort((a, b) => {
    if (a.isUnnamed !== b.isUnnamed) return a.isUnnamed ? 1 : -1;
    return 0;
  });

  const arbeitPositions = Array.from(arbeitMap.values());
  const regiePositions = Array.from(regieMap.values());

  const totalArbeitHours = arbeitPositions.reduce((s, p) => s + p.totalHours, 0);
  const totalRegieHours = regiePositions.reduce((s, p) => s + p.totalHours, 0);

  return {
    persons,
    arbeitPositions,
    regiePositions,
    totalArbeitHours,
    totalRegieHours,
    grandTotalHours: totalArbeitHours + totalRegieHours,
  };
}

export function isSpuelbohrBlockFilled(block: SpuelbohrBlock): boolean {
  return Boolean(
    block.datum.trim() ||
      block.ankerNr.trim() ||
      stripDegree(block.neigung) ||
      parseDecimal(block.ankerlaenge) > 0 ||
      parseDecimal(block.verrohrtM) > 0 ||
      parseDecimal(block.unverrohrtM) > 0 ||
      block.spuelmedium !== '' ||
      block.ankertyp.trim() ||
      block.primaerSchlauch ||
      block.ringleitung ||
      block.mitGewebesack ||
      parseDecimal(block.nachinjektionsschlauchAnzahl) > 0 ||
      block.bohrRows.some(
        (r) => r.von.trim() || r.bis.trim() || r.beschreibung.trim() || r.gruppenH.trim()
      ) ||
      block.injektionRows.some(
        (r) => r.datum.trim() || r.mengeKg.trim() || r.druck.trim() || r.gruppenH.trim()
      )
  );
}

export function computeSpuelbohrTotalsFromBlocks(blocks: SpuelbohrBlock[]): SpuelbohrTotals {
  let anzahlAnker = 0;
  let ankerlaengeTotal = 0;
  let verrohrtTotal = 0;
  let unverrohrtTotal = 0;
  let bohrhindernisStdTotal = 0;
  let primaerInjektionKg = 0;
  let nachinjektionKg = 0;
  let injektionGruppenHTotal = 0;
  let primaerSchlauchCount = 0;
  let nachinjektionsschlauchTotal = 0;
  let ringleitungCount = 0;
  let mitGewebesackCount = 0;

  for (const b of blocks) {
    if (!isSpuelbohrBlockFilled(b)) continue;
    anzahlAnker += 1;
    ankerlaengeTotal += parseDecimal(b.ankerlaenge);
    verrohrtTotal += parseDecimal(b.verrohrtM);
    unverrohrtTotal += parseDecimal(b.unverrohrtM);

    for (const gr of b.bohrRows) {
      bohrhindernisStdTotal += parseDecimal(gr.gruppenH);
    }

    b.injektionRows.forEach((inj, idx) => {
      const kg = parseDecimal(inj.mengeKg);
      if (idx === 0) {
        primaerInjektionKg += kg;
      } else {
        nachinjektionKg += kg;
      }
      injektionGruppenHTotal += parseDecimal(inj.gruppenH);
    });

    if (b.primaerSchlauch) primaerSchlauchCount += 1;
    nachinjektionsschlauchTotal += parseDecimal(b.nachinjektionsschlauchAnzahl);
    if (b.ringleitung) ringleitungCount += 1;
    if (b.mitGewebesack) mitGewebesackCount += 1;
  }

  return {
    anzahlAnker,
    ankerlaengeTotal,
    verrohrtTotal,
    unverrohrtTotal,
    bohrhindernisStdTotal,
    primaerInjektionKg,
    nachinjektionKg,
    injektionsgutTotalKg: primaerInjektionKg + nachinjektionKg,
    injektionGruppenHTotal,
    primaerSchlauchCount,
    nachinjektionsschlauchTotal,
    ringleitungCount,
    mitGewebesackCount,
  };
}

export function computeSpuelbohrTotals(protocols: SpuelbohrProtocol[]): SpuelbohrTotals {
  return computeSpuelbohrTotalsFromBlocks(protocols.flatMap((p) => p.blocks));
}

export function groupSpuelbohrByAnkertyp(protocols: SpuelbohrProtocol[]): Array<{
  ankertyp: string;
  totals: SpuelbohrTotals;
  entries: Array<{ protocolNummer: number; protocolId: string; block: SpuelbohrBlock }>;
}> {
  const map = new Map<
    string,
    Array<{ protocolNummer: number; protocolId: string; block: SpuelbohrBlock }>
  >();

  const sorted = [...protocols].sort((a, b) => a.nummer - b.nummer);
  for (const prot of sorted) {
    for (const block of prot.blocks) {
      if (!isSpuelbohrBlockFilled(block)) continue;
      const key = block.ankertyp.trim() || 'Ohne Ankertyp';
      const arr = map.get(key) || [];
      arr.push({ protocolNummer: prot.nummer, protocolId: prot.id, block });
      map.set(key, arr);
    }
  }

  return Array.from(map.entries()).map(([ankertyp, entries]) => ({
    ankertyp,
    totals: computeSpuelbohrTotalsFromBlocks(entries.map((e) => e.block)),
    entries,
  }));
}
