import {
  Baustelle,
  MaterialEntry,
  Sparte,
  SpuelbohrBlock,
  SpuelbohrProtocol,
  Tagesrapport,
  WorkHourRow,
} from '../types/protocol';

export const SPARTEN_LIST: Sparte[] = [
  'Sondierbohrungen',
  'Filterbrunnen',
  'Rühlwand',
  'Bohrpfähle',
  'Anker',
  'Mikropfähle',
  'Nagelwand',
];

export interface SparteTemplate {
  ausgefuehrteArbeiten: string[];
  regiearbeiten: string[];
}

// Exakte Vorgaben aus den 7 Tagesrapport-Screenshots (inkl. Leerzeilen)
export const SPARTE_TEMPLATES: Record<Sparte, SparteTemplate> = {
  Sondierbohrungen: {
    ausgefuehrteArbeiten: [
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen',
      'Spritz- / Bohrschutz erstellen',
      'Absteckung / einmessen / anzeichnen',
      'bohren / SPT - Versuche',
      'Einbau Messrohre / Ringraum verfüllen',
      'Pumpversuch',
      'Schutzschächte versetzen',
      'Bohrkerne transportieren / entsorgen',
      'Arbeitspodest erstellen / demontieren',
      '',
      '',
      '',
    ],
    regiearbeiten: [
      '',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Filterbrunnen: {
    ausgefuehrteArbeiten: [
      'Bohrgerät montiern / demontieren',
      'Baustelle einrichten',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Absteckung / einmessen / anzeichnen',
      'Bohrschutz erstellen',
      'Filterrohr vorbereiten',
      'bohren / einbauen / Ringraum verfüllen',
      'Bohrgut umlagern / entfernen',
      'Brunnen entsanden',
      'Pumpversuch',
      '',
      '',
      '',
    ],
    regiearbeiten: [
      'Unterhalt Bohrplanum',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Rühlwand: {
    ausgefuehrteArbeiten: [
      'Bohrgerät montiern / demontieren',
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Absteckung / einmessen / anzeichnen',
      'Spritz- / Bohrschutz erstellen',
      'Träger vorbereiten',
      'bohren / Träger einbauen / betonieren',
      'Bohrgut umlagern / entfernen',
      '',
      '',
      '',
      '',
      '',
    ],
    regiearbeiten: [
      'Unterhalt Bohrplanum',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Bohrpfähle: {
    ausgefuehrteArbeiten: [
      'Bohrgerät montiern / demontieren',
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Absteckung / einmessen / anzeichnen',
      'Spritz- / Bohrschutz erstellen',
      'Bohrschablonen erstellen / abräumen',
      'Bewehrung vorbereiten / schweissen',
      'bohren / bewehren / betonieren',
      'Bohrgut umlagern / entfernen',
      '',
      'Vorarbeiten / Beihilfe Pfahlprüfungen',
      '',
      '',
    ],
    regiearbeiten: [
      'Unterhalt Bohrplanum',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Anker: {
    ausgefuehrteArbeiten: [
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Spritz- / Bohrschutz erstellen',
      'Absteckung / einmessen / anzeichnen',
      'Bauplatz / Ankertrompeten reinigen',
      'Anker rüsten / bohren',
      'Anker einbauen',
      'Primärinjektion',
      'Nachinjektionen',
      'Bohrgut entfernen',
      'Beihilfe Anker prüfen und spannen',
      '',
      '',
    ],
    regiearbeiten: [
      '',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Mikropfähle: {
    ausgefuehrteArbeiten: [
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Spritz- / Bohrschutz erstellen',
      'Absteckung / einmessen / anzeichnen',
      '',
      'Mikropfähle rüsten / bohren',
      'Primärinjektion',
      'Nachinjektionen',
      'Rückfluss / Bohrgut entfernen',
      'Pfahlköpfe schneiden / montieren',
      'Beihilfe Mikropfähle prüfen',
      '',
      '',
    ],
    regiearbeiten: [
      'Beihilfe Rückfluss / Bohrgut entfernen',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
  Nagelwand: {
    ausgefuehrteArbeiten: [
      'Baustelleneinrichtung',
      'Umstellen der Baustelleneinrichtung',
      'Maschinen Geräte waschen / Wartung',
      'Spritz- / Bohrschutz erstellen',
      'Absteckung / einmessen / anzeichnen',
      '',
      'Bewehrung montieren',
      'Spritzbeton auftragen / abziehen',
      'Anker rüsten / bohren',
      'Entwässerungslöcher bohren',
      'Mauerkrone schalen / ausschalen',
      'Beihilfe Nägel prüfen / spannen',
      '',
      '',
    ],
    regiearbeiten: [
      'Beihilfe Aushub',
      'Wartezeit (Grund bei Notizen beschreiben)',
      '',
      '',
    ],
  },
};

export function createEmptyWorkRow(id: string, label = ''): WorkHourRow {
  return {
    id,
    label,
    hours: Array.from({ length: 15 }, () => ''),
  };
}

export function createEmptyMaterialRow(id: string): MaterialEntry {
  return {
    id,
    material: '',
    lieferscheinNr: '',
    einheit: '',
    menge: '',
    lieferant: '',
    transportDurch: '',
    bemerkung: '',
  };
}

export function buildWorkRowsForSparte(
  sparte: Sparte,
  section: 'ausgefuehrteArbeiten' | 'regiearbeiten'
): WorkHourRow[] {
  const labels = SPARTE_TEMPLATES[sparte][section];
  return labels.map((lbl, idx) =>
    createEmptyWorkRow(`${section}-${idx + 1}`, lbl)
  );
}

export function normalizeSlotArray(arr: string[] | undefined, length: number): string[] {
  return Array.from({ length }, (_, idx) => arr?.[idx] ?? '');
}

export function createNewTagesrapport(
  baustelle: Baustelle,
  nummer: number,
  sparteOverride?: Sparte
): Tagesrapport {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const sparte = sparteOverride || baustelle.defaultSparte || 'Anker';

  const personalNames = normalizeSlotArray(baustelle.defaultPersonal, 7);
  if (personalNames.every((n) => !n.trim()) && baustelle.bohrmeister.trim()) {
    personalNames[0] = baustelle.bohrmeister.trim();
  }

  const maschinenNames = normalizeSlotArray(baustelle.defaultMaschinen, 8);
  if (maschinenNames.every((m) => !m.trim())) {
    if (baustelle.bohrgeraet.trim()) maschinenNames[0] = baustelle.bohrgeraet.trim();
    if (baustelle.injektionspumpe.trim()) maschinenNames[1] = baustelle.injektionspumpe.trim();
  }

  return {
    id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    baustelleId: baustelle.id,
    nummer,
    sparte,
    projekt: baustelle.projekt,
    ktr: baustelle.ktr,
    datum: today,
    vormittagVon: '',
    vormittagBis: '',
    nachmittagVon: '',
    nachmittagBis: '',
    wetter: '',
    temperatur: '',
    personalNames,
    maschinenNames,
    ausgefuehrteArbeiten: buildWorkRowsForSparte(sparte, 'ausgefuehrteArbeiten'),
    regiearbeiten: buildWorkRowsForSparte(sparte, 'regiearbeiten'),
    betriebsStdBohrgeraet: '',
    betriebsStdHydrBagger: '',
    betriebsStdBetonpumpe: '',
    betriebsStdKompressor: '',
    notizen: '',
    materialeingang: [
      createEmptyMaterialRow('mat-1'),
      createEmptyMaterialRow('mat-2'),
    ],
    polierBohrmeister: baustelle.bohrmeister,
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptySpuelbohrBlock(pos: number): SpuelbohrBlock {
  return {
    pos,
    datum: '',
    ankerNr: '',
    neigung: '',
    ankerlaenge: '',
    verrohrtM: '',
    unverrohrtM: '',
    spuelmedium: '',
    bohrRows: Array.from({ length: 5 }, () => ({
      von: '',
      bis: '',
      beschreibung: '',
      gruppenH: '',
    })),
    injektionRows: [
      { label: 'Primär-Injektion', datum: '', mengeKg: '', druck: '', gruppenH: '' },
      { label: '1', datum: '', mengeKg: '', druck: '', gruppenH: '' },
      { label: '2', datum: '', mengeKg: '', druck: '', gruppenH: '' },
      { label: '3', datum: '', mengeKg: '', druck: '', gruppenH: '' },
      { label: '4', datum: '', mengeKg: '', druck: '', gruppenH: '' },
    ],
    primaerSchlauch: false,
    nachinjektionsschlauchAnzahl: '',
    ringleitung: false,
    mitGewebesack: false,
    ankertyp: '',
  };
}

export function createNewSpuelbohrProtocol(
  baustelle: Baustelle,
  nummer: number,
  bohrzweckOverride?: string
): SpuelbohrProtocol {
  const now = new Date().toISOString();
  return {
    id: `sb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    baustelleId: baustelle.id,
    nummer,
    header: {
      firma: baustelle.firma || 'Ghelma AG Spezialtiefbau',
      bauteil: baustelle.bauteil || '',
      bohrgeraet: baustelle.bohrgeraet || '',
      injektionspumpe: baustelle.injektionspumpe || '',
      bohrmeister: baustelle.bohrmeister || '',
      bohrmeisterUnterschrift: baustelle.bohrmeisterUnterschrift,
      bohrDurchmesser: baustelle.bohrkroneDurchmesser || '',
      bohrzweck: bohrzweckOverride ?? baustelle.bohrzweck ?? 'Anker',
      injektionsgutTyp: '',
    },
    blocks: [1, 2, 3, 4].map((pos) => createEmptySpuelbohrBlock(pos)),
    createdAt: now,
    updatedAt: now,
  };
}
