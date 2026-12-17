export interface GroundRange {
  von: string;
  bis: string;
}

export interface AnchorRow {
  pos: number; // 1 to 16
  datum: string; // YYYY-MM-DD or DD.MM.YYYY
  nr: string;
  neigung: string; // e.g. "90"
  totaleLaenge: string; // m
  freieLaenge: string; // m
  lockergestein: string; // m (///)
  fels: string; // m (X)
  bloeckeRanges: GroundRange[]; // von–bis in m (0)
  betonRanges: GroundRange[]; // von–bis in m (=)
  gruppenstunden: string; // h
  kuemix: string; // kg
}

export interface ProtocolHeader {
  firma: string;
  bauteil: string;
  baufuehrer: string;
  bohrgeraet: string;
  injektionspumpe: string;
  bohrmeister: string;
  bohrmeisterUnterschrift?: string; // PNG data URL
  bohrkroneDurchmesser: string;
  tragglied: string;
  bohrzweck: string;
}

export type Sparte =
  | 'Sondierbohrungen'
  | 'Filterbrunnen'
  | 'Rühlwand'
  | 'Bohrpfähle'
  | 'Anker'
  | 'Mikropfähle'
  | 'Nagelwand';

export interface BaustelleAbschluss {
  id: string;
  closedAt: string;
  label: string;
  tagesrapportIds: string[];
  selbstbohrendIds: string[];
  spuelbohrIds: string[];
}

export interface Baustelle {
  id: string;
  projekt: string;
  ktr: string;
  firma: string;
  bauteil: string;
  baufuehrer: string;
  bohrgeraet: string;
  injektionspumpe: string;
  bohrmeister: string;
  bohrmeisterUnterschrift?: string; // PNG data URL
  bohrkroneDurchmesser: string;
  tragglied: string;
  bohrzweck: string;
  // Standardwerte für Tagesrapporte
  defaultSparte?: Sparte;
  defaultPersonal?: string[]; // max 7
  defaultMaschinen?: string[]; // max 8
  abschluesse?: BaustelleAbschluss[];
  createdAt: string;
  updatedAt: string;
}

export interface Protocol {
  id: string;
  baustelleId: string;
  nummer: number;
  titel: string;
  header: ProtocolHeader;
  rows: AnchorRow[]; // Always 16 entries
  pdfExportedAt?: string;
  abgeschlossenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProtocolTotals {
  anzahl: number;
  completeRows: number;
  bohrmeter: number;
  freieAnkerlaenge: number;
  lockergestein: number;
  fels: number;
  bloecke: number;
  beton: number;
  gruppenstunden: number;
  injektionsgut: number;
}

// --- Tagesrapport ---

export interface WorkHourRow {
  id: string;
  label: string;
  // Length 15: indices 0..6 = Personal 1..7, indices 7..14 = Maschinen 1..8
  hours: string[];
}

export interface MaterialEntry {
  id: string;
  material: string;
  lieferscheinNr: string;
  einheit: string;
  menge: string;
  lieferant: string;
  transportDurch: string;
  bemerkung: string;
}

export interface Tagesrapport {
  id: string;
  baustelleId: string;
  nummer: number;
  sparte: Sparte;
  projekt: string;
  ktr: string;
  datum: string; // YYYY-MM-DD
  vormittagVon: string;
  vormittagBis: string;
  nachmittagVon: string;
  nachmittagBis: string;
  wetter: string;
  temperatur: string;
  personalNames: string[]; // 7 slots
  maschinenNames: string[]; // 8 slots
  ausgefuehrteArbeiten: WorkHourRow[];
  regiearbeiten: WorkHourRow[];
  betriebsStdBohrgeraet: string;
  betriebsStdHydrBagger: string;
  betriebsStdBetonpumpe: string;
  betriebsStdKompressor: string;
  notizen: string;
  materialeingang: MaterialEntry[];
  polierBohrmeister: string;
  pdfExportedAt?: string;
  abgeschlossenAt?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Protokoll Spülbohren ---

export type Spuelmedium = '' | 'Luft' | 'Wasser' | 'PU - Schaum';

export interface SpuelbohrGroundRow {
  von: string;
  bis: string;
  beschreibung: string;
  gruppenH: string;
}

export interface SpuelbohrInjectionRow {
  label: string; // 'Primär-Injektion' | '1' | '2' | '3' | '4'
  datum: string;
  mengeKg: string;
  druck: string;
  gruppenH: string;
}

export interface SpuelbohrBlock {
  pos: number; // 1 to 4
  datum: string;
  ankerNr: string;
  neigung: string; // number without °
  ankerlaenge: string; // m
  verrohrtM: string; // m
  unverrohrtM: string; // m
  spuelmedium: Spuelmedium;
  bohrRows: SpuelbohrGroundRow[]; // 5 rows
  injektionRows: SpuelbohrInjectionRow[]; // 5 rows (Primär, 1, 2, 3, 4)
  primaerSchlauch: boolean;
  nachinjektionsschlauchAnzahl: string; // Zahl vor "x Nachinjektionsschlauch"
  ringleitung: boolean;
  mitGewebesack: boolean;
  ankertyp: string;
}

export interface SpuelbohrHeader {
  firma: string;
  bauteil: string;
  bohrgeraet: string;
  injektionspumpe: string;
  bohrmeister: string;
  bohrmeisterUnterschrift?: string;
  bohrDurchmesser: string;
  bohrzweck: string;
  injektionsgutTyp: string;
}

export interface SpuelbohrProtocol {
  id: string;
  baustelleId: string;
  nummer: number;
  header: SpuelbohrHeader;
  blocks: SpuelbohrBlock[]; // 4 blocks per page
  pdfExportedAt?: string;
  abgeschlossenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SpuelbohrTotals {
  anzahlAnker: number;
  ankerlaengeTotal: number;
  verrohrtTotal: number;
  unverrohrtTotal: number;
  bohrhindernisStdTotal: number;
  primaerInjektionKg: number;
  nachinjektionKg: number;
  injektionsgutTotalKg: number;
  injektionGruppenHTotal: number;
  primaerSchlauchCount: number;
  nachinjektionsschlauchTotal: number;
  ringleitungCount: number;
  mitGewebesackCount: number;
}
