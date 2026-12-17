import {
  AnchorRow,
  Baustelle,
  GroundRange,
  Protocol,
  SpuelbohrBlock,
  SpuelbohrProtocol,
  Tagesrapport,
} from '../types/protocol';
import { createEmptyRange, parseDecimal } from './calculations';
import {
  buildWorkRowsForSparte,
  createEmptyMaterialRow,
  createEmptySpuelbohrBlock,
  normalizeSlotArray,
  SPARTEN_LIST,
} from './sparten';
import { ProjectSharePayload } from './share';

const BAUSTELLEN_KEY = 'ankerprotokoll_baustellen_v1';
const PROTOCOLS_KEY = 'ankerprotokoll_protokolle_v1';
const TAGESRAPPORTE_KEY = 'ankerprotokoll_tagesrapporte_v1';
const SPUELBOHR_KEY = 'ankerprotokoll_spuelbohr_v1';
const SEED_CLEANUP_KEY = 'ankerprotokoll_seed_wartenberg_removed_v1';
const LEGACY_SEED_SITE_ID = 'bs-wartenberggraben-51449';

interface LegacyAnchorRow extends Partial<AnchorRow> {
  bloecke?: string;
  beton?: string;
}

function migrateRow(raw: LegacyAnchorRow, fallbackPos: number): AnchorRow {
  let bloeckeRanges: GroundRange[] =
    Array.isArray(raw.bloeckeRanges) && raw.bloeckeRanges.length > 0
      ? raw.bloeckeRanges.map((r) => ({ von: r?.von ?? '', bis: r?.bis ?? '' }))
      : [createEmptyRange()];

  if (
    (!raw.bloeckeRanges || raw.bloeckeRanges.length === 0) &&
    raw.bloecke &&
    parseDecimal(raw.bloecke) > 0
  ) {
    bloeckeRanges = [{ von: '0', bis: String(parseDecimal(raw.bloecke)) }];
  }

  let betonRanges: GroundRange[] =
    Array.isArray(raw.betonRanges) && raw.betonRanges.length > 0
      ? raw.betonRanges.map((r) => ({ von: r?.von ?? '', bis: r?.bis ?? '' }))
      : [createEmptyRange()];

  if (
    (!raw.betonRanges || raw.betonRanges.length === 0) &&
    raw.beton &&
    parseDecimal(raw.beton) > 0
  ) {
    betonRanges = [{ von: '0', bis: String(parseDecimal(raw.beton)) }];
  }

  return {
    pos: raw.pos ?? fallbackPos,
    datum: raw.datum ?? '',
    nr: raw.nr ?? '',
    neigung: raw.neigung ?? '',
    totaleLaenge: raw.totaleLaenge ?? '',
    freieLaenge: raw.freieLaenge ?? '',
    lockergestein: raw.lockergestein ?? '',
    fels: raw.fels ?? '',
    bloeckeRanges,
    betonRanges,
    gruppenstunden: raw.gruppenstunden ?? '',
    kuemix: raw.kuemix ?? '',
  };
}

export function migrateBaustelle(b: Baustelle): Baustelle {
  return {
    ...b,
    defaultSparte:
      b.defaultSparte && SPARTEN_LIST.includes(b.defaultSparte)
        ? b.defaultSparte
        : 'Anker',
    defaultPersonal: normalizeSlotArray(b.defaultPersonal, 7),
    defaultMaschinen: normalizeSlotArray(b.defaultMaschinen, 8),
    abschluesse: Array.isArray(b.abschluesse) ? b.abschluesse : [],
  };
}

export function migrateProtocol(p: Protocol): Protocol {
  return {
    ...p,
    rows: Array.from({ length: 16 }, (_, idx) =>
      migrateRow((p.rows?.[idx] as LegacyAnchorRow) ?? {}, idx + 1)
    ),
  };
}

export function migrateTagesrapport(t: Tagesrapport): Tagesrapport {
  const sparte = SPARTEN_LIST.includes(t.sparte) ? t.sparte : 'Anker';
  const defaultArbeit = buildWorkRowsForSparte(sparte, 'ausgefuehrteArbeiten');
  const defaultRegie = buildWorkRowsForSparte(sparte, 'regiearbeiten');

  const ausgefuehrteArbeiten =
    Array.isArray(t.ausgefuehrteArbeiten) && t.ausgefuehrteArbeiten.length > 0
      ? t.ausgefuehrteArbeiten.map((row, idx) => ({
          id: row.id || `ausgefuehrteArbeiten-${idx + 1}`,
          label: row.label ?? '',
          hours: normalizeSlotArray(row.hours, 15),
        }))
      : defaultArbeit;

  const regiearbeiten =
    Array.isArray(t.regiearbeiten) && t.regiearbeiten.length > 0
      ? t.regiearbeiten.map((row, idx) => ({
          id: row.id || `regiearbeiten-${idx + 1}`,
          label: row.label ?? '',
          hours: normalizeSlotArray(row.hours, 15),
        }))
      : defaultRegie;

  const materialeingang =
    Array.isArray(t.materialeingang) && t.materialeingang.length > 0
      ? t.materialeingang.map((m, idx) => ({
          id: m.id || `mat-${idx + 1}`,
          material: m.material ?? '',
          lieferscheinNr: m.lieferscheinNr ?? '',
          einheit: m.einheit ?? '',
          menge: m.menge ?? '',
          lieferant: m.lieferant ?? '',
          transportDurch: m.transportDurch ?? '',
          bemerkung: m.bemerkung ?? '',
        }))
      : [createEmptyMaterialRow('mat-1'), createEmptyMaterialRow('mat-2')];

  return {
    ...t,
    sparte,
    projekt: t.projekt ?? '',
    ktr: t.ktr ?? '',
    datum: t.datum ?? '',
    vormittagVon: t.vormittagVon ?? '',
    vormittagBis: t.vormittagBis ?? '',
    nachmittagVon: t.nachmittagVon ?? '',
    nachmittagBis: t.nachmittagBis ?? '',
    wetter: t.wetter ?? '',
    temperatur: t.temperatur ?? '',
    personalNames: normalizeSlotArray(t.personalNames, 7),
    maschinenNames: normalizeSlotArray(t.maschinenNames, 8),
    ausgefuehrteArbeiten,
    regiearbeiten,
    betriebsStdBohrgeraet: t.betriebsStdBohrgeraet ?? '',
    betriebsStdHydrBagger: t.betriebsStdHydrBagger ?? '',
    betriebsStdBetonpumpe: t.betriebsStdBetonpumpe ?? '',
    betriebsStdKompressor: t.betriebsStdKompressor ?? '',
    notizen: t.notizen ?? '',
    materialeingang,
    polierBohrmeister: t.polierBohrmeister ?? '',
  };
}

function migrateSpuelbohrBlock(raw: Partial<SpuelbohrBlock> | undefined, pos: number): SpuelbohrBlock {
  const empty = createEmptySpuelbohrBlock(pos);
  const injLabels = ['Primär-Injektion', '1', '2', '3', '4'];

  return {
    pos: raw?.pos ?? pos,
    datum: raw?.datum ?? '',
    ankerNr: raw?.ankerNr ?? '',
    neigung: raw?.neigung ?? '',
    ankerlaenge: raw?.ankerlaenge ?? '',
    verrohrtM: raw?.verrohrtM ?? '',
    unverrohrtM: raw?.unverrohrtM ?? '',
    spuelmedium: raw?.spuelmedium ?? '',
    bohrRows: Array.from({ length: 5 }, (_, i) => ({
      von: raw?.bohrRows?.[i]?.von ?? '',
      bis: raw?.bohrRows?.[i]?.bis ?? '',
      beschreibung: raw?.bohrRows?.[i]?.beschreibung ?? '',
      gruppenH: raw?.bohrRows?.[i]?.gruppenH ?? '',
    })),
    injektionRows: Array.from({ length: 5 }, (_, i) => ({
      label: raw?.injektionRows?.[i]?.label ?? injLabels[i],
      datum: raw?.injektionRows?.[i]?.datum ?? '',
      mengeKg: raw?.injektionRows?.[i]?.mengeKg ?? '',
      druck: raw?.injektionRows?.[i]?.druck ?? '',
      gruppenH: raw?.injektionRows?.[i]?.gruppenH ?? '',
    })),
    primaerSchlauch: Boolean(raw?.primaerSchlauch),
    nachinjektionsschlauchAnzahl:
      raw?.nachinjektionsschlauchAnzahl !== undefined
        ? String(raw.nachinjektionsschlauchAnzahl)
        : empty.nachinjektionsschlauchAnzahl,
    ringleitung: Boolean(raw?.ringleitung),
    mitGewebesack: Boolean(raw?.mitGewebesack),
    ankertyp: raw?.ankertyp ?? '',
  };
}

export function migrateSpuelbohrProtocol(p: SpuelbohrProtocol): SpuelbohrProtocol {
  return {
    ...p,
    header: {
      firma: p.header?.firma ?? 'Ghelma AG Spezialtiefbau',
      bauteil: p.header?.bauteil ?? '',
      bohrgeraet: p.header?.bohrgeraet ?? '',
      injektionspumpe: p.header?.injektionspumpe ?? '',
      bohrmeister: p.header?.bohrmeister ?? '',
      bohrmeisterUnterschrift: p.header?.bohrmeisterUnterschrift,
      bohrDurchmesser: p.header?.bohrDurchmesser ?? '',
      bohrzweck: p.header?.bohrzweck ?? 'Anker',
      injektionsgutTyp: p.header?.injektionsgutTyp ?? '',
    },
    blocks: Array.from({ length: 4 }, (_, idx) =>
      migrateSpuelbohrBlock(p.blocks?.[idx], idx + 1)
    ),
  };
}

export interface WorkspaceData {
  baustellen: Baustelle[];
  protocols: Protocol[];
  tagesrapporte: Tagesrapport[];
  spuelbohrProtocols: SpuelbohrProtocol[];
}

export function createSeedData(): WorkspaceData {
  return {
    baustellen: [],
    protocols: [],
    tagesrapporte: [],
    spuelbohrProtocols: [],
  };
}

export function loadWorkspaceData(): WorkspaceData {
  try {
    const rawBaustellen = localStorage.getItem(BAUSTELLEN_KEY);
    const rawProtocols = localStorage.getItem(PROTOCOLS_KEY);
    const rawTagesrapporte = localStorage.getItem(TAGESRAPPORTE_KEY);
    const rawSpuelbohr = localStorage.getItem(SPUELBOHR_KEY);

    if (!rawBaustellen && !rawProtocols && !rawTagesrapporte && !rawSpuelbohr) {
      const seed = createSeedData();
      saveWorkspaceData(seed);
      localStorage.setItem(SEED_CLEANUP_KEY, '1');
      return seed;
    }

    let parsedBaustellen: Baustelle[] = rawBaustellen ? JSON.parse(rawBaustellen) : [];
    let parsedProtocols: Protocol[] = rawProtocols ? JSON.parse(rawProtocols) : [];
    let parsedTagesrapporte: Tagesrapport[] = rawTagesrapporte
      ? JSON.parse(rawTagesrapporte)
      : [];
    let parsedSpuelbohr: SpuelbohrProtocol[] = rawSpuelbohr
      ? JSON.parse(rawSpuelbohr)
      : [];

    const cleanedData: WorkspaceData = {
      baustellen: parsedBaustellen.map(migrateBaustelle),
      protocols: parsedProtocols.map(migrateProtocol),
      tagesrapporte: parsedTagesrapporte.map(migrateTagesrapport),
      spuelbohrProtocols: parsedSpuelbohr.map(migrateSpuelbohrProtocol),
    };

    if (!localStorage.getItem(SEED_CLEANUP_KEY)) {
      const hasLegacySeed =
        cleanedData.baustellen.some((b) => b.id === LEGACY_SEED_SITE_ID) ||
        cleanedData.protocols.some((p) => p.baustelleId === LEGACY_SEED_SITE_ID) ||
        cleanedData.tagesrapporte.some((t) => t.baustelleId === LEGACY_SEED_SITE_ID) ||
        cleanedData.spuelbohrProtocols.some((p) => p.baustelleId === LEGACY_SEED_SITE_ID);

      if (hasLegacySeed) {
        cleanedData.baustellen = cleanedData.baustellen.filter(
          (b) => b.id !== LEGACY_SEED_SITE_ID
        );
        cleanedData.protocols = cleanedData.protocols.filter(
          (p) => p.baustelleId !== LEGACY_SEED_SITE_ID
        );
        cleanedData.tagesrapporte = cleanedData.tagesrapporte.filter(
          (t) => t.baustelleId !== LEGACY_SEED_SITE_ID
        );
        cleanedData.spuelbohrProtocols = cleanedData.spuelbohrProtocols.filter(
          (p) => p.baustelleId !== LEGACY_SEED_SITE_ID
        );
        saveWorkspaceData(cleanedData);
      }
      localStorage.setItem(SEED_CLEANUP_KEY, '1');
    }

    return cleanedData;
  } catch {
    return createSeedData();
  }
}

export function saveWorkspaceData(data: WorkspaceData): void {
  try {
    localStorage.setItem(BAUSTELLEN_KEY, JSON.stringify(data.baustellen));
    localStorage.setItem(PROTOCOLS_KEY, JSON.stringify(data.protocols));
    localStorage.setItem(TAGESRAPPORTE_KEY, JSON.stringify(data.tagesrapporte));
    localStorage.setItem(SPUELBOHR_KEY, JSON.stringify(data.spuelbohrProtocols));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function downloadLocalBackup(data: WorkspaceData): void {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    baustellen: data.baustellen,
    protocols: data.protocols,
    tagesrapporte: data.tagesrapporte,
    spuelbohrProtocols: data.spuelbohrProtocols,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `baustellen_rapportierung_backup_${datePart}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export type WorkspaceImportResult =
  | { kind: 'backup'; data: WorkspaceData }
  | { kind: 'project'; payload: ProjectSharePayload };

export function parseWorkspaceImport(jsonText: string): WorkspaceImportResult | null {
  try {
    const parsed = JSON.parse(jsonText);

    if (
      parsed?.type === 'ankerprotokoll_project_v1' &&
      parsed.baustelle &&
      Array.isArray(parsed.protocols)
    ) {
      return {
        kind: 'project',
        payload: {
          ...parsed,
          baustelle: migrateBaustelle(parsed.baustelle),
          protocols: parsed.protocols.map(migrateProtocol),
          tagesrapporte: Array.isArray(parsed.tagesrapporte)
            ? parsed.tagesrapporte.map(migrateTagesrapport)
            : [],
          spuelbohrProtocols: Array.isArray(parsed.spuelbohrProtocols)
            ? parsed.spuelbohrProtocols.map(migrateSpuelbohrProtocol)
            : [],
        },
      };
    }

    if (Array.isArray(parsed?.baustellen) && Array.isArray(parsed?.protocols)) {
      return {
        kind: 'backup',
        data: {
          baustellen: parsed.baustellen.map(migrateBaustelle),
          protocols: parsed.protocols.map(migrateProtocol),
          tagesrapporte: Array.isArray(parsed.tagesrapporte)
            ? parsed.tagesrapporte.map(migrateTagesrapport)
            : [],
          spuelbohrProtocols: Array.isArray(parsed.spuelbohrProtocols)
            ? parsed.spuelbohrProtocols.map(migrateSpuelbohrProtocol)
            : [],
        },
      };
    }

    return null;
  } catch {
    return null;
  }
}
