import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  Menu,
  Plus,
} from 'lucide-react';
import {
  AnchorRow,
  Baustelle,
  BaustelleAbschluss,
  GroundRange,
  Protocol,
  ProtocolHeader,
  SpuelbohrProtocol,
  Tagesrapport,
} from './types/protocol';
import {
  cloneRanges,
  computeProtocolTotals,
  createEmptyRange,
  createEmptyRow,
  createEmptyRows,
  hasAnyRangeInput,
  incrementAnchorNumber,
  isRowFilled,
  stripDegree,
} from './utils/calculations';
import {
  createNewSpuelbohrProtocol,
  createNewTagesrapport,
} from './utils/sparten';
import {
  downloadLocalBackup,
  loadWorkspaceData,
  parseWorkspaceImport,
  saveWorkspaceData,
} from './utils/storage';
import { parseShareUrlHash, ProjectSharePayload } from './utils/share';
import {
  downloadCombinedBohrprotokollePdf,
  downloadCombinedProtocolsPdf,
  downloadCombinedTagesrapportePdf,
  downloadProtocolPdf,
  downloadSpuelbohrBillingPdf,
  downloadSpuelbohrPdf,
  downloadTagesrapportPdf,
  downloadTagesrapportSummaryPdf,
} from './utils/pdfExport';
import { ActiveDocumentRef, Sidebar } from './components/Sidebar';
import { BaustelleModal, BaustelleFormValues } from './components/BaustelleModal';
import { ProtocolHeaderGrid } from './components/ProtocolHeaderGrid';
import { AnchorTable } from './components/AnchorTable';
import { ProtocolSummary } from './components/ProtocolSummary';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { BaustelleSummaryModal } from './components/BaustelleSummaryModal';
import { TagesrapportSummaryModal } from './components/TagesrapportSummaryModal';
import {
  NewProtocolModal,
  ProtocolCopyOptions,
} from './components/NewProtocolModal';
import { BatchPdfModal } from './components/BatchPdfModal';
import { ShareBaustelleModal } from './components/ShareBaustelleModal';
import { ImportProjectModal } from './components/ImportProjectModal';
import { NewDocumentChoice, NewDocumentModal } from './components/NewDocumentModal';
import { TagesrapportEditor } from './components/TagesrapportEditor';
import { TagesrapportPreviewModal } from './components/TagesrapportPreviewModal';
import { SpuelbohrEditor } from './components/SpuelbohrEditor';
import { SpuelbohrPreviewModal } from './components/SpuelbohrPreviewModal';
import { SpuelbohrBillingModal } from './components/SpuelbohrBillingModal';
import { AbschlussModal } from './components/AbschlussModal';

function createHeaderFromBaustelle(site: Baustelle): ProtocolHeader {
  return {
    firma: site.firma,
    bauteil: site.bauteil || site.bohrzweck,
    baufuehrer: site.baufuehrer,
    bohrgeraet: site.bohrgeraet,
    injektionspumpe: site.injektionspumpe,
    bohrmeister: site.bohrmeister,
    bohrmeisterUnterschrift: site.bohrmeisterUnterschrift,
    bohrkroneDurchmesser: site.bohrkroneDurchmesser,
    tragglied: site.tragglied,
    bohrzweck: site.bohrzweck,
  };
}

function cloneAnchorRows(rows: AnchorRow[]): AnchorRow[] {
  return rows.map((r) => ({
    ...r,
    bloeckeRanges: cloneRanges(r.bloeckeRanges),
    betonRanges: cloneRanges(r.betonRanges),
  }));
}

function pickFirstDocForSite(
  siteId: string,
  tagesrapporte: Tagesrapport[],
  protocols: Protocol[],
  spuelbohrProtocols: SpuelbohrProtocol[]
): ActiveDocumentRef | null {
  const tr = tagesrapporte
    .filter((t) => t.baustelleId === siteId)
    .sort((a, b) => a.nummer - b.nummer)[0];
  if (tr) return { type: 'tagesrapport', id: tr.id };

  const sb = protocols
    .filter((p) => p.baustelleId === siteId)
    .sort((a, b) => a.nummer - b.nummer)[0];
  if (sb) return { type: 'selbstbohrend', id: sb.id };

  const sp = spuelbohrProtocols
    .filter((p) => p.baustelleId === siteId)
    .sort((a, b) => a.nummer - b.nummer)[0];
  if (sp) return { type: 'spuelbohr', id: sp.id };

  return null;
}

export default function App() {
  const initialData = useMemo(() => loadWorkspaceData(), []);
  const [baustellen, setBaustellen] = useState<Baustelle[]>(initialData.baustellen);
  const [protocols, setProtocols] = useState<Protocol[]>(initialData.protocols);
  const [tagesrapporte, setTagesrapporte] = useState<Tagesrapport[]>(
    initialData.tagesrapporte
  );
  const [spuelbohrProtocols, setSpuelbohrProtocols] = useState<SpuelbohrProtocol[]>(
    initialData.spuelbohrProtocols
  );

  const [activeBaustelleId, setActiveBaustelleId] = useState<string | null>(
    initialData.baustellen[0]?.id ?? null
  );
  const [activeDoc, setActiveDoc] = useState<ActiveDocumentRef | null>(() => {
    const firstSite = initialData.baustellen[0];
    if (!firstSite) return null;
    return pickFirstDocForSite(
      firstSite.id,
      initialData.tagesrapporte,
      initialData.protocols,
      initialData.spuelbohrProtocols
    );
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isBaustelleModalOpen, setIsBaustelleModalOpen] = useState(false);
  const [editingBaustelle, setEditingBaustelle] = useState<Baustelle | null>(null);

  const [newDocModalSiteId, setNewDocModalSiteId] = useState<string | null>(null);
  const [newProtocolTargetSiteId, setNewProtocolTargetSiteId] = useState<string | null>(null);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);

  const [abschlussSiteId, setAbschlussSiteId] = useState<string | null>(null);
  const [tagesrapportSummarySiteId, setTagesrapportSummarySiteId] = useState<string | null>(null);
  const [siteSummaryBaustelleId, setSiteSummaryBaustelleId] = useState<string | null>(null);
  const [spuelbohrBillingSiteId, setSpuelbohrBillingSiteId] = useState<string | null>(null);
  const [batchPdfBaustelleId, setBatchPdfBaustelleId] = useState<string | null>(null);
  const [shareBaustelleId, setShareBaustelleId] = useState<string | null>(null);
  const [pendingImportProject, setPendingImportProject] =
    useState<ProjectSharePayload | null>(null);

  const [undoSnapshot, setUndoSnapshot] = useState<{
    protocolId: string;
    rows: AnchorRow[];
  } | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');

  // Local persistence in browser localStorage
  useEffect(() => {
    saveWorkspaceData({
      baustellen,
      protocols,
      tagesrapporte,
      spuelbohrProtocols,
    });
  }, [baustellen, protocols, tagesrapporte, spuelbohrProtocols]);

  // Listen for incoming #projekt= share links sent from office to employee
  useEffect(() => {
    const checkHash = async () => {
      if (!window.location.hash || !window.location.hash.includes('projekt=')) {
        return;
      }
      const payload = await parseShareUrlHash(window.location.hash);
      if (payload) {
        setPendingImportProject(payload);
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      } else {
        setFeedbackMessage('Der geöffnete Projekt-Link konnte nicht gelesen werden.');
      }
    };

    void checkHash();
    const onHashChange = () => {
      void checkHash();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(''), 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const activeBaustelle = useMemo(
    () => baustellen.find((b) => b.id === activeBaustelleId) ?? null,
    [baustellen, activeBaustelleId]
  );

  const activeTagesrapport = useMemo(
    () =>
      activeDoc?.type === 'tagesrapport'
        ? tagesrapporte.find((t) => t.id === activeDoc.id) ?? null
        : null,
    [activeDoc, tagesrapporte]
  );

  const activeProtocol = useMemo(
    () =>
      activeDoc?.type === 'selbstbohrend'
        ? protocols.find((p) => p.id === activeDoc.id) ?? null
        : null,
    [activeDoc, protocols]
  );

  const activeSpuelbohr = useMemo(
    () =>
      activeDoc?.type === 'spuelbohr'
        ? spuelbohrProtocols.find((p) => p.id === activeDoc.id) ?? null
        : null,
    [activeDoc, spuelbohrProtocols]
  );

  const totals = useMemo(
    () =>
      activeProtocol
        ? computeProtocolTotals(activeProtocol.rows)
        : computeProtocolTotals([]),
    [activeProtocol]
  );

  const newDocTargetSite = useMemo(
    () => baustellen.find((b) => b.id === newDocModalSiteId) ?? null,
    [baustellen, newDocModalSiteId]
  );

  const tagesrapportSummarySite = useMemo(
    () => baustellen.find((b) => b.id === tagesrapportSummarySiteId) ?? null,
    [baustellen, tagesrapportSummarySiteId]
  );

  const tagesrapportSummaryList = useMemo(
    () =>
      tagesrapportSummarySiteId
        ? tagesrapporte.filter((t) => t.baustelleId === tagesrapportSummarySiteId)
        : [],
    [tagesrapporte, tagesrapportSummarySiteId]
  );

  const summaryBaustelle = useMemo(
    () => baustellen.find((b) => b.id === siteSummaryBaustelleId) ?? null,
    [baustellen, siteSummaryBaustelleId]
  );

  const summaryProtocols = useMemo(
    () =>
      siteSummaryBaustelleId
        ? protocols.filter((p) => p.baustelleId === siteSummaryBaustelleId)
        : [],
    [protocols, siteSummaryBaustelleId]
  );

  const spuelbohrBillingSite = useMemo(
    () => baustellen.find((b) => b.id === spuelbohrBillingSiteId) ?? null,
    [baustellen, spuelbohrBillingSiteId]
  );

  const spuelbohrBillingList = useMemo(
    () =>
      spuelbohrBillingSiteId
        ? spuelbohrProtocols.filter((p) => p.baustelleId === spuelbohrBillingSiteId)
        : [],
    [spuelbohrProtocols, spuelbohrBillingSiteId]
  );

  const abschlussSite = useMemo(
    () => baustellen.find((b) => b.id === abschlussSiteId) ?? null,
    [baustellen, abschlussSiteId]
  );

  const newProtocolTargetSite = useMemo(
    () => baustellen.find((b) => b.id === newProtocolTargetSiteId) ?? null,
    [baustellen, newProtocolTargetSiteId]
  );

  const newProtocolExistingList = useMemo(
    () =>
      newProtocolTargetSiteId
        ? protocols.filter((p) => p.baustelleId === newProtocolTargetSiteId)
        : [],
    [protocols, newProtocolTargetSiteId]
  );

  const batchPdfBaustelle = useMemo(
    () => baustellen.find((b) => b.id === batchPdfBaustelleId) ?? null,
    [baustellen, batchPdfBaustelleId]
  );

  const batchPdfProtocols = useMemo(
    () =>
      batchPdfBaustelleId
        ? protocols.filter((p) => p.baustelleId === batchPdfBaustelleId)
        : [],
    [protocols, batchPdfBaustelleId]
  );

  const shareBaustelle = useMemo(
    () => baustellen.find((b) => b.id === shareBaustelleId) ?? null,
    [baustellen, shareBaustelleId]
  );

  const shareProtocols = useMemo(
    () =>
      shareBaustelleId
        ? protocols.filter((p) => p.baustelleId === shareBaustelleId)
        : [],
    [protocols, shareBaustelleId]
  );

  const shareTagesrapporte = useMemo(
    () =>
      shareBaustelleId
        ? tagesrapporte.filter((t) => t.baustelleId === shareBaustelleId)
        : [],
    [tagesrapporte, shareBaustelleId]
  );

  const shareSpuelbohr = useMemo(
    () =>
      shareBaustelleId
        ? spuelbohrProtocols.filter((p) => p.baustelleId === shareBaustelleId)
        : [],
    [spuelbohrProtocols, shareBaustelleId]
  );

  const existingImportMatch = useMemo(() => {
    if (!pendingImportProject) return null;
    const incoming = pendingImportProject.baustelle;
    return (
      baustellen.find(
        (b) =>
          b.id === incoming.id ||
          (incoming.ktr.trim() !== '' &&
            b.ktr.trim().toLowerCase() === incoming.ktr.trim().toLowerCase())
      ) ?? null
    );
  }, [pendingImportProject, baustellen]);

  // --- Navigation ---
  const handleSelectBaustelle = (siteId: string) => {
    setActiveBaustelleId(siteId);
    setActiveDoc(
      pickFirstDocForSite(siteId, tagesrapporte, protocols, spuelbohrProtocols)
    );
    setUndoSnapshot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDoc = (doc: ActiveDocumentRef) => {
    setActiveDoc(doc);
    setUndoSnapshot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Baustelle CRUD ---
  const handleOpenNewBaustelle = () => {
    setEditingBaustelle(null);
    setIsBaustelleModalOpen(true);
  };

  const handleOpenEditBaustelle = (site: Baustelle) => {
    setEditingBaustelle(site);
    setIsBaustelleModalOpen(true);
  };

  const handleSaveBaustelle = (values: BaustelleFormValues) => {
    const now = new Date().toISOString();

    if (editingBaustelle) {
      const oldSite = editingBaustelle;
      const updatedSite: Baustelle = {
        ...oldSite,
        ...values,
        updatedAt: now,
      };

      setBaustellen((prev) =>
        prev.map((b) => (b.id === oldSite.id ? updatedSite : b))
      );

      setProtocols((prev) =>
        prev.map((p) => {
          if (p.baustelleId !== oldSite.id) return p;
          const h = p.header;
          return {
            ...p,
            updatedAt: now,
            header: {
              firma: h.firma === oldSite.firma ? updatedSite.firma : h.firma,
              bauteil: h.bauteil === oldSite.bauteil ? updatedSite.bauteil : h.bauteil,
              baufuehrer:
                h.baufuehrer === oldSite.baufuehrer
                  ? updatedSite.baufuehrer
                  : h.baufuehrer,
              bohrgeraet:
                h.bohrgeraet === oldSite.bohrgeraet
                  ? updatedSite.bohrgeraet
                  : h.bohrgeraet,
              injektionspumpe:
                h.injektionspumpe === oldSite.injektionspumpe
                  ? updatedSite.injektionspumpe
                  : h.injektionspumpe,
              bohrmeister:
                h.bohrmeister === oldSite.bohrmeister
                  ? updatedSite.bohrmeister
                  : h.bohrmeister,
              bohrmeisterUnterschrift:
                h.bohrmeisterUnterschrift === oldSite.bohrmeisterUnterschrift ||
                !h.bohrmeisterUnterschrift
                  ? updatedSite.bohrmeisterUnterschrift
                  : h.bohrmeisterUnterschrift,
              bohrkroneDurchmesser:
                h.bohrkroneDurchmesser === oldSite.bohrkroneDurchmesser
                  ? updatedSite.bohrkroneDurchmesser
                  : h.bohrkroneDurchmesser,
              tragglied:
                h.tragglied === oldSite.tragglied ? updatedSite.tragglied : h.tragglied,
              bohrzweck:
                h.bohrzweck === oldSite.bohrzweck ? updatedSite.bohrzweck : h.bohrzweck,
            },
          };
        })
      );

      setSpuelbohrProtocols((prev) =>
        prev.map((p) => {
          if (p.baustelleId !== oldSite.id) return p;
          const h = p.header;
          return {
            ...p,
            updatedAt: now,
            header: {
              ...h,
              firma: h.firma === oldSite.firma ? updatedSite.firma : h.firma,
              bauteil: h.bauteil === oldSite.bauteil ? updatedSite.bauteil : h.bauteil,
              bohrgeraet:
                h.bohrgeraet === oldSite.bohrgeraet
                  ? updatedSite.bohrgeraet
                  : h.bohrgeraet,
              injektionspumpe:
                h.injektionspumpe === oldSite.injektionspumpe
                  ? updatedSite.injektionspumpe
                  : h.injektionspumpe,
              bohrmeister:
                h.bohrmeister === oldSite.bohrmeister
                  ? updatedSite.bohrmeister
                  : h.bohrmeister,
              bohrmeisterUnterschrift:
                h.bohrmeisterUnterschrift === oldSite.bohrmeisterUnterschrift ||
                !h.bohrmeisterUnterschrift
                  ? updatedSite.bohrmeisterUnterschrift
                  : h.bohrmeisterUnterschrift,
              bohrDurchmesser:
                h.bohrDurchmesser === oldSite.bohrkroneDurchmesser
                  ? updatedSite.bohrkroneDurchmesser
                  : h.bohrDurchmesser,
              bohrzweck:
                h.bohrzweck === oldSite.bohrzweck ? updatedSite.bohrzweck : h.bohrzweck,
            },
          };
        })
      );

      setIsBaustelleModalOpen(false);
      setEditingBaustelle(null);
      setFeedbackMessage(`Baustelle "${updatedSite.projekt}" aktualisiert.`);
      return;
    }

    const newSiteId = `bs-${Date.now()}`;
    const newSite: Baustelle = {
      id: newSiteId,
      ...values,
      abschluesse: [],
      createdAt: now,
      updatedAt: now,
    };

    setBaustellen((prev) => [newSite, ...prev]);
    setActiveBaustelleId(newSiteId);
    setActiveDoc(null);
    setUndoSnapshot(null);
    setIsBaustelleModalOpen(false);
    setNewDocModalSiteId(newSiteId);
    setFeedbackMessage(`Baustelle "${newSite.projekt}" eröffnet.`);
  };

  const handleDeleteBaustelle = (siteId: string) => {
    const remainingSites = baustellen.filter((b) => b.id !== siteId);
    const remainingProtocols = protocols.filter((p) => p.baustelleId !== siteId);
    const remainingTr = tagesrapporte.filter((t) => t.baustelleId !== siteId);
    const remainingSp = spuelbohrProtocols.filter((p) => p.baustelleId !== siteId);

    setBaustellen(remainingSites);
    setProtocols(remainingProtocols);
    setTagesrapporte(remainingTr);
    setSpuelbohrProtocols(remainingSp);

    if (activeBaustelleId === siteId) {
      const nextSite = remainingSites[0] ?? null;
      setActiveBaustelleId(nextSite?.id ?? null);
      setActiveDoc(
        nextSite
          ? pickFirstDocForSite(nextSite.id, remainingTr, remainingProtocols, remainingSp)
          : null
      );
      setUndoSnapshot(null);
    }
  };

  // --- Create Documents (Tagesrapport / Selbstbohrend / Spülbohren) ---
  const handleSelectNewDocument = (choice: NewDocumentChoice) => {
    if (!newDocTargetSite) return;
    const site = newDocTargetSite;
    setNewDocModalSiteId(null);

    if (choice.kind === 'tagesrapport') {
      const siteTr = tagesrapporte.filter((t) => t.baustelleId === site.id);
      const nextNr =
        siteTr.length > 0 ? Math.max(...siteTr.map((t) => t.nummer)) + 1 : 1;
      const newTr = createNewTagesrapport(site, nextNr, choice.sparte);
      setTagesrapporte((prev) => [...prev, newTr]);
      setActiveBaustelleId(site.id);
      setActiveDoc({ type: 'tagesrapport', id: newTr.id });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setFeedbackMessage(`Tagesrapport Nr. ${nextNr} (${choice.sparte}) erstellt.`);
      return;
    }

    if (choice.kind === 'spuelbohr') {
      const siteSp = spuelbohrProtocols.filter((p) => p.baustelleId === site.id);
      const nextNr =
        siteSp.length > 0 ? Math.max(...siteSp.map((p) => p.nummer)) + 1 : 1;
      const newSp = createNewSpuelbohrProtocol(site, nextNr, choice.bohrzweck);
      setSpuelbohrProtocols((prev) => [...prev, newSp]);
      setActiveBaustelleId(site.id);
      setActiveDoc({ type: 'spuelbohr', id: newSp.id });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setFeedbackMessage(`Protokoll Spülbohren Nr. ${nextNr} erstellt.`);
      return;
    }

    // Selbstbohrend
    const existingForSite = protocols.filter((p) => p.baustelleId === site.id);
    if (existingForSite.length > 0) {
      setNewProtocolTargetSiteId(site.id);
      return;
    }

    const now = new Date().toISOString();
    const newProtocol: Protocol = {
      id: `pr-${Date.now()}`,
      baustelleId: site.id,
      nummer: 1,
      titel: site.bohrzweck,
      header: createHeaderFromBaustelle(site),
      rows: createEmptyRows(),
      createdAt: now,
      updatedAt: now,
    };

    setProtocols((prev) => [...prev, newProtocol]);
    setActiveBaustelleId(site.id);
    setActiveDoc({ type: 'selbstbohrend', id: newProtocol.id });
    setUndoSnapshot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFeedbackMessage('Protokoll Selbstbohrend Nr. 1 erstellt.');
  };

  const handleConfirmNewProtocol = (options: ProtocolCopyOptions) => {
    if (!newProtocolTargetSite) return;
    const site = newProtocolTargetSite;
    const siteProtocols = protocols.filter((p) => p.baustelleId === site.id);
    const nextNummer =
      siteProtocols.length > 0
        ? Math.max(...siteProtocols.map((p) => p.nummer)) + 1
        : 1;

    const sourceProt =
      siteProtocols.find((p) => p.id === options.sourceProtocolId) ?? siteProtocols[0];
    const now = new Date().toISOString();

    const baseHeader = createHeaderFromBaustelle(site);
    const chosenTragglied = options.tragglied.trim() || baseHeader.tragglied;
    const chosenBohrzweck = options.bohrzweck.trim() || baseHeader.bohrzweck;

    const header: ProtocolHeader = sourceProt
      ? {
          firma: sourceProt.header.firma || baseHeader.firma,
          bohrgeraet: options.copyBohrgeraet
            ? sourceProt.header.bohrgeraet
            : baseHeader.bohrgeraet,
          injektionspumpe: options.copyInjektionspumpe
            ? sourceProt.header.injektionspumpe
            : baseHeader.injektionspumpe,
          bohrmeister: options.copyBohrmeister
            ? sourceProt.header.bohrmeister
            : baseHeader.bohrmeister,
          bohrmeisterUnterschrift: options.copyBohrmeister
            ? sourceProt.header.bohrmeisterUnterschrift ||
              baseHeader.bohrmeisterUnterschrift
            : baseHeader.bohrmeisterUnterschrift,
          baufuehrer: options.copyBohrmeister
            ? sourceProt.header.baufuehrer
            : baseHeader.baufuehrer,
          bohrkroneDurchmesser: options.copyBohrkrone
            ? sourceProt.header.bohrkroneDurchmesser
            : baseHeader.bohrkroneDurchmesser,
          tragglied: chosenTragglied,
          bohrzweck: chosenBohrzweck,
          bauteil: chosenBohrzweck,
        }
      : {
          ...baseHeader,
          tragglied: chosenTragglied,
          bohrzweck: chosenBohrzweck,
          bauteil: chosenBohrzweck,
        };

    const rows = createEmptyRows();

    if (sourceProt) {
      const sourceTemplate =
        sourceProt.rows.find((r) => isRowFilled(r)) ?? sourceProt.rows[0];
      const filledWithNr = sourceProt.rows.filter((r) => r.nr.trim() !== '');
      const lastSourceNr =
        filledWithNr.length > 0 ? filledWithNr[filledWithNr.length - 1].nr : '';

      for (let i = 0; i < 16; i += 1) {
        const shouldApply =
          options.rowCopyMode === 'first-to-all' ||
          options.rowCopyMode === 'row-by-row' ||
          (options.rowCopyMode === 'first-only' && i === 0);

        if (!shouldApply) continue;

        const src =
          options.rowCopyMode === 'row-by-row'
            ? sourceProt.rows[i]
            : sourceTemplate;

        const hasSourceData =
          options.rowCopyMode === 'row-by-row' ? isRowFilled(src) : true;

        if (!hasSourceData) continue;

        rows[i] = {
          pos: i + 1,
          datum: options.copyDatum ? src.datum : '',
          nr: options.continueNr
            ? lastSourceNr
              ? incrementAnchorNumber(lastSourceNr, i + 1)
              : String(i + 1)
            : '',
          neigung: options.copyNeigung ? src.neigung : '',
          totaleLaenge: options.copyLaengen ? src.totaleLaenge : '',
          freieLaenge: options.copyLaengen ? src.freieLaenge : '',
          lockergestein: options.copyBaugrund ? src.lockergestein : '',
          fels: options.copyBaugrund ? src.fels : '',
          bloeckeRanges: options.copyBaugrund
            ? cloneRanges(src.bloeckeRanges)
            : [createEmptyRange()],
          betonRanges: options.copyBaugrund
            ? cloneRanges(src.betonRanges)
            : [createEmptyRange()],
          gruppenstunden: options.copyKuemixAndStd ? src.gruppenstunden : '',
          kuemix: options.copyKuemixAndStd ? src.kuemix : '',
        };
      }
    }

    const newProtocol: Protocol = {
      id: `pr-${Date.now()}`,
      baustelleId: site.id,
      nummer: nextNummer,
      titel: header.bohrzweck,
      header,
      rows,
      createdAt: now,
      updatedAt: now,
    };

    setProtocols((prev) => [...prev, newProtocol]);
    setActiveBaustelleId(site.id);
    setActiveDoc({ type: 'selbstbohrend', id: newProtocol.id });
    setNewProtocolTargetSiteId(null);
    setUndoSnapshot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFeedbackMessage(
      `Protokoll Nr. ${nextNummer} mit gewählten Angaben aus Protokoll Nr. ${sourceProt?.nummer ?? 1} erstellt.`
    );
  };

  // --- Delete Documents ---
  const handleDeleteProtocol = (protocolId: string) => {
    const target = protocols.find((p) => p.id === protocolId);
    if (!target) return;
    const remaining = protocols.filter((p) => p.id !== protocolId);
    setProtocols(remaining);
    if (activeDoc?.type === 'selbstbohrend' && activeDoc.id === protocolId) {
      setActiveDoc(
        pickFirstDocForSite(
          target.baustelleId,
          tagesrapporte,
          remaining,
          spuelbohrProtocols
        )
      );
      setUndoSnapshot(null);
    }
  };

  const handleDeleteTagesrapport = (trId: string) => {
    const target = tagesrapporte.find((t) => t.id === trId);
    if (!target) return;
    const remaining = tagesrapporte.filter((t) => t.id !== trId);
    setTagesrapporte(remaining);
    if (activeDoc?.type === 'tagesrapport' && activeDoc.id === trId) {
      setActiveDoc(
        pickFirstDocForSite(
          target.baustelleId,
          remaining,
          protocols,
          spuelbohrProtocols
        )
      );
    }
  };

  const handleDeleteSpuelbohr = (spId: string) => {
    const target = spuelbohrProtocols.find((p) => p.id === spId);
    if (!target) return;
    const remaining = spuelbohrProtocols.filter((p) => p.id !== spId);
    setSpuelbohrProtocols(remaining);
    if (activeDoc?.type === 'spuelbohr' && activeDoc.id === spId) {
      setActiveDoc(
        pickFirstDocForSite(
          target.baustelleId,
          tagesrapporte,
          protocols,
          remaining
        )
      );
    }
  };

  // --- Edit Handlers (EVERY edit clears abgeschlossenAt -> re-opens as Offen!) ---
  const handleUpdateTagesrapport = (
    updater: (prev: Tagesrapport) => Tagesrapport
  ) => {
    if (!activeTagesrapport) return;
    const now = new Date().toISOString();
    setTagesrapporte((prev) =>
      prev.map((tr) =>
        tr.id === activeTagesrapport.id
          ? {
              ...updater(tr),
              abgeschlossenAt: undefined,
              updatedAt: now,
            }
          : tr
      )
    );
  };

  const handleUpdateSpuelbohr = (
    updater: (prev: SpuelbohrProtocol) => SpuelbohrProtocol
  ) => {
    if (!activeSpuelbohr) return;
    const now = new Date().toISOString();
    setSpuelbohrProtocols((prev) =>
      prev.map((sp) =>
        sp.id === activeSpuelbohr.id
          ? {
              ...updater(sp),
              abgeschlossenAt: undefined,
              updatedAt: now,
            }
          : sp
      )
    );
  };

  const handleSyncSpuelbohrHeaderToBaustelle = () => {
    if (!activeBaustelle || !activeSpuelbohr) return;
    const now = new Date().toISOString();
    setBaustellen((prev) =>
      prev.map((b) =>
        b.id === activeBaustelle.id
          ? {
              ...b,
              firma: activeSpuelbohr.header.firma,
              bauteil: activeSpuelbohr.header.bauteil,
              bohrgeraet: activeSpuelbohr.header.bohrgeraet,
              injektionspumpe: activeSpuelbohr.header.injektionspumpe,
              bohrmeister: activeSpuelbohr.header.bohrmeister,
              bohrkroneDurchmesser: activeSpuelbohr.header.bohrDurchmesser,
              bohrzweck: activeSpuelbohr.header.bohrzweck,
              updatedAt: now,
            }
          : b
      )
    );
    setFeedbackMessage('Kopfdaten als Baustellen-Standard gespeichert.');
  };

  const handleChangeProtocolHeader = (key: keyof ProtocolHeader, value: string) => {
    if (!activeProtocol) return;
    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              header: {
                ...p.header,
                [key]: value,
              },
            }
          : p
      )
    );
  };

  const handleSyncHeaderToBaustelle = () => {
    if (!activeBaustelle || !activeProtocol) return;
    const now = new Date().toISOString();
    setBaustellen((prev) =>
      prev.map((b) =>
        b.id === activeBaustelle.id
          ? {
              ...b,
              firma: activeProtocol.header.firma,
              bauteil: activeProtocol.header.bauteil,
              baufuehrer: activeProtocol.header.baufuehrer,
              bohrgeraet: activeProtocol.header.bohrgeraet,
              injektionspumpe: activeProtocol.header.injektionspumpe,
              bohrmeister: activeProtocol.header.bohrmeister,
              bohrkroneDurchmesser: activeProtocol.header.bohrkroneDurchmesser,
              tragglied: activeProtocol.header.tragglied,
              bohrzweck: activeProtocol.header.bohrzweck,
              updatedAt: now,
            }
          : b
      )
    );
    setFeedbackMessage('Kopfdaten als Baustellen-Standard gespeichert.');
  };

  const handleChangeAnchorRow = (
    pos: number,
    key: keyof AnchorRow,
    value: string
  ) => {
    if (!activeProtocol) return;
    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              rows: p.rows.map((r) => (r.pos === pos ? { ...r, [key]: value } : r)),
            }
          : p
      )
    );
  };

  const handleChangeRanges = (
    pos: number,
    key: 'bloeckeRanges' | 'betonRanges',
    ranges: GroundRange[]
  ) => {
    if (!activeProtocol) return;
    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              rows: p.rows.map((r) => (r.pos === pos ? { ...r, [key]: ranges } : r)),
            }
          : p
      )
    );
  };

  const handleFillMissingFromAbove = (pos: number) => {
    if (!activeProtocol || pos <= 1) return;
    const above = activeProtocol.rows[pos - 2];
    const current = activeProtocol.rows[pos - 1];
    if (!above || !current) return;

    setUndoSnapshot({
      protocolId: activeProtocol.id,
      rows: cloneAnchorRows(activeProtocol.rows),
    });

    const now = new Date().toISOString();
    const nextRow: AnchorRow = {
      ...current,
      datum: current.datum.trim() !== '' ? current.datum : above.datum,
      nr:
        current.nr.trim() !== ''
          ? current.nr
          : above.nr.trim()
          ? incrementAnchorNumber(above.nr, 1)
          : '',
      neigung:
        stripDegree(current.neigung) !== ''
          ? stripDegree(current.neigung)
          : stripDegree(above.neigung),
      totaleLaenge:
        current.totaleLaenge.trim() !== '' ? current.totaleLaenge : above.totaleLaenge,
      freieLaenge:
        current.freieLaenge.trim() !== '' ? current.freieLaenge : above.freieLaenge,
      lockergestein:
        current.lockergestein.trim() !== '' ? current.lockergestein : above.lockergestein,
      fels: current.fels.trim() !== '' ? current.fels : above.fels,
      bloeckeRanges: hasAnyRangeInput(current.bloeckeRanges)
        ? current.bloeckeRanges
        : cloneRanges(above.bloeckeRanges),
      betonRanges: hasAnyRangeInput(current.betonRanges)
        ? current.betonRanges
        : cloneRanges(above.betonRanges),
      gruppenstunden:
        current.gruppenstunden.trim() !== ''
          ? current.gruppenstunden
          : above.gruppenstunden,
      kuemix: current.kuemix.trim() !== '' ? current.kuemix : above.kuemix,
    };

    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              rows: p.rows.map((r) => (r.pos === pos ? nextRow : r)),
            }
          : p
      )
    );
    setFeedbackMessage(`Vorschlag aus Pos. ${pos - 1} in Pos. ${pos} übernommen.`);
  };

  const handleCopyToAllExceptDateAndNr = (
    sourcePos: number,
    onlyEmpty: boolean
  ) => {
    if (!activeProtocol) return;
    const source = activeProtocol.rows.find((r) => r.pos === sourcePos);
    if (!source) return;

    setUndoSnapshot({
      protocolId: activeProtocol.id,
      rows: cloneAnchorRows(activeProtocol.rows),
    });

    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) => {
        if (p.id !== activeProtocol.id) return p;
        const nextRows = p.rows.map((row) => {
          if (row.pos === sourcePos) return row;
          if (onlyEmpty && isRowFilled(row)) return row;

          return {
            ...row,
            neigung: source.neigung,
            totaleLaenge: source.totaleLaenge,
            freieLaenge: source.freieLaenge,
            lockergestein: source.lockergestein,
            fels: source.fels,
            bloeckeRanges: cloneRanges(source.bloeckeRanges),
            betonRanges: cloneRanges(source.betonRanges),
            gruppenstunden: source.gruppenstunden,
            kuemix: source.kuemix,
          };
        });
        return {
          ...p,
          abgeschlossenAt: undefined,
          updatedAt: now,
          rows: nextRows,
        };
      })
    );

    setFeedbackMessage(
      onlyEmpty
        ? `Werte von Pos. ${sourcePos} in leere Zeilen übernommen (Datum & Nr. unverändert).`
        : `Werte von Pos. ${sourcePos} auf alle 16 Anker übernommen (Datum & Nr. unverändert).`
    );
  };

  const handleCopyDateToAll = (sourcePos: number, onlyEmpty: boolean) => {
    if (!activeProtocol) return;
    const sourceRow = activeProtocol.rows.find((r) => r.pos === sourcePos);
    const fallbackDateRow = activeProtocol.rows.find((r) => r.datum.trim() !== '');
    const dateToCopy = sourceRow?.datum.trim() || fallbackDateRow?.datum.trim() || '';
    if (!dateToCopy) return;

    setUndoSnapshot({
      protocolId: activeProtocol.id,
      rows: cloneAnchorRows(activeProtocol.rows),
    });

    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) => {
        if (p.id !== activeProtocol.id) return p;
        return {
          ...p,
          abgeschlossenAt: undefined,
          updatedAt: now,
          rows: p.rows.map((row) => {
            if (onlyEmpty && row.datum.trim() !== '') return row;
            return { ...row, datum: dateToCopy };
          }),
        };
      })
    );

    setFeedbackMessage(
      onlyEmpty
        ? 'Datum in alle leeren Datumsfelder übernommen.'
        : 'Datum für alle 16 Anker übernommen.'
    );
  };

  const handleFillConsecutiveNumbers = (sourcePos: number) => {
    if (!activeProtocol) return;
    const sourceRow = activeProtocol.rows.find((r) => r.pos === sourcePos);
    const pos1Row = activeProtocol.rows[0];
    const startBase =
      (sourceRow?.nr.trim() ? sourceRow.nr.trim() : pos1Row?.nr.trim()) || '1';
    const startIndex = sourceRow?.nr.trim() ? sourcePos - 1 : 0;

    setUndoSnapshot({
      protocolId: activeProtocol.id,
      rows: cloneAnchorRows(activeProtocol.rows),
    });

    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) => {
        if (p.id !== activeProtocol.id) return p;
        return {
          ...p,
          abgeschlossenAt: undefined,
          updatedAt: now,
          rows: p.rows.map((row, idx) => {
            const offset = idx - startIndex;
            if (offset < 0) return row;
            return {
              ...row,
              nr: incrementAnchorNumber(startBase, offset),
            };
          }),
        };
      })
    );

    setFeedbackMessage('Anker-Nummern fortlaufend ausgefüllt.');
  };

  const handleUndoBulk = () => {
    if (
      !undoSnapshot ||
      !activeProtocol ||
      undoSnapshot.protocolId !== activeProtocol.id
    ) {
      return;
    }
    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              rows: undoSnapshot.rows,
            }
          : p
      )
    );
    setUndoSnapshot(null);
    setFeedbackMessage('Letzte Übernahme rückgängig gemacht.');
  };

  const handleClearRow = (pos: number) => {
    if (!activeProtocol) return;
    const now = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        p.id === activeProtocol.id
          ? {
              ...p,
              abgeschlossenAt: undefined,
              updatedAt: now,
              rows: p.rows.map((r) => (r.pos === pos ? createEmptyRow(pos) : r)),
            }
          : p
      )
    );
  };

  // --- PDF Exports ---
  const handleExportActivePdf = async () => {
    if (!activeBaustelle) return;
    const exportedAt = new Date().toISOString();

    if (activeTagesrapport) {
      await downloadTagesrapportPdf(activeBaustelle, activeTagesrapport);
      setTagesrapporte((prev) =>
        prev.map((t) =>
          t.id === activeTagesrapport.id ? { ...t, pdfExportedAt: exportedAt } : t
        )
      );
      setFeedbackMessage(
        `PDF für Tagesrapport Nr. ${activeTagesrapport.nummer} (${activeTagesrapport.sparte}) heruntergeladen.`
      );
      return;
    }

    if (activeProtocol) {
      await downloadProtocolPdf(activeBaustelle, activeProtocol);
      setProtocols((prev) =>
        prev.map((p) =>
          p.id === activeProtocol.id ? { ...p, pdfExportedAt: exportedAt } : p
        )
      );
      setFeedbackMessage(
        `PDF für Protokoll Selbstbohrend Nr. ${activeProtocol.nummer} heruntergeladen.`
      );
      return;
    }

    if (activeSpuelbohr) {
      await downloadSpuelbohrPdf(activeBaustelle, activeSpuelbohr);
      setSpuelbohrProtocols((prev) =>
        prev.map((p) =>
          p.id === activeSpuelbohr.id ? { ...p, pdfExportedAt: exportedAt } : p
        )
      );
      setFeedbackMessage(
        `PDF für Protokoll Spülbohren Nr. ${activeSpuelbohr.nummer} heruntergeladen.`
      );
    }
  };

  const handleExportBatchPdf = async (selectedIds: string[]) => {
    if (!batchPdfBaustelle || selectedIds.length === 0) return;
    const selected = batchPdfProtocols.filter((p) => selectedIds.includes(p.id));
    if (selected.length === 0) return;

    await downloadCombinedProtocolsPdf(batchPdfBaustelle, selected);
    const exportedAt = new Date().toISOString();
    setProtocols((prev) =>
      prev.map((p) =>
        selectedIds.includes(p.id) ? { ...p, pdfExportedAt: exportedAt } : p
      )
    );
    setBatchPdfBaustelleId(null);
    setFeedbackMessage(
      `${selected.length} ${
        selected.length === 1 ? 'Protokoll' : 'Protokolle'
      } zusammen als PDF heruntergeladen.`
    );
  };

  // --- Woche / Baustelle Abschliessen ---
  const handleConfirmAbschluss = async (params: {
    label: string;
    tagesrapportIds: string[];
    selbstbohrendIds: string[];
    spuelbohrIds: string[];
    includeSpuelbohrBilling: boolean;
  }) => {
    if (!abschlussSite) return;
    const now = new Date().toISOString();

    const selectedTr = tagesrapporte.filter((t) =>
      params.tagesrapportIds.includes(t.id)
    );
    const selectedSb = protocols.filter((p) =>
      params.selbstbohrendIds.includes(p.id)
    );
    const selectedSp = spuelbohrProtocols.filter((p) =>
      params.spuelbohrIds.includes(p.id)
    );

    if (selectedTr.length > 0) {
      await downloadCombinedTagesrapportePdf(abschlussSite, selectedTr, params.label);
    }
    if (selectedSb.length > 0 || selectedSp.length > 0) {
      await downloadCombinedBohrprotokollePdf(
        abschlussSite,
        selectedSb,
        selectedSp,
        params.label
      );
    }
    if (params.includeSpuelbohrBilling && selectedSp.length > 0) {
      await downloadSpuelbohrBillingPdf(abschlussSite, selectedSp);
    }

    setTagesrapporte((prev) =>
      prev.map((t) =>
        params.tagesrapportIds.includes(t.id)
          ? { ...t, abgeschlossenAt: now, pdfExportedAt: now }
          : t
      )
    );
    setProtocols((prev) =>
      prev.map((p) =>
        params.selbstbohrendIds.includes(p.id)
          ? { ...p, abgeschlossenAt: now, pdfExportedAt: now }
          : p
      )
    );
    setSpuelbohrProtocols((prev) =>
      prev.map((p) =>
        params.spuelbohrIds.includes(p.id)
          ? { ...p, abgeschlossenAt: now, pdfExportedAt: now }
          : p
      )
    );

    const abschlussRecord: BaustelleAbschluss = {
      id: `abs-${Date.now()}`,
      closedAt: now,
      label: params.label,
      tagesrapportIds: params.tagesrapportIds,
      selbstbohrendIds: params.selbstbohrendIds,
      spuelbohrIds: params.spuelbohrIds,
    };

    setBaustellen((prev) =>
      prev.map((b) =>
        b.id === abschlussSite.id
          ? {
              ...b,
              abschluesse: [...(b.abschluesse ?? []), abschlussRecord],
              updatedAt: now,
            }
          : b
      )
    );

    setAbschlussSiteId(null);
    setFeedbackMessage(
      `Abschluss "${params.label}" durchgeführt und PDFs nach Typ getrennt erstellt.`
    );
  };

  // --- Backup & Share Import ---
  const handleExportLocalBackup = () => {
    downloadLocalBackup({
      baustellen,
      protocols,
      tagesrapporte,
      spuelbohrProtocols,
    });
    setFeedbackMessage('Lokale Datensicherung als JSON-Datei heruntergeladen.');
  };

  const handleImportLocalBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseWorkspaceImport(text);
      if (!parsed) {
        setFeedbackMessage('Ungültige Backup- oder Projekt-Datei.');
        return;
      }

      if (parsed.kind === 'project') {
        setPendingImportProject(parsed.payload);
        return;
      }

      const d = parsed.data;
      setBaustellen(d.baustellen);
      setProtocols(d.protocols);
      setTagesrapporte(d.tagesrapporte);
      setSpuelbohrProtocols(d.spuelbohrProtocols);

      const firstSite = d.baustellen[0] ?? null;
      setActiveBaustelleId(firstSite?.id ?? null);
      setActiveDoc(
        firstSite
          ? pickFirstDocForSite(
              firstSite.id,
              d.tagesrapporte,
              d.protocols,
              d.spuelbohrProtocols
            )
          : null
      );
      setUndoSnapshot(null);
      setFeedbackMessage('Lokale Daten erfolgreich geladen.');
    } catch {
      setFeedbackMessage('Fehler beim Laden der Datei.');
    }
  };

  const handleConfirmImportProject = (mode: 'merge' | 'copy') => {
    if (!pendingImportProject) return;
    const now = new Date().toISOString();
    const incomingSite = pendingImportProject.baustelle;
    const incomingProts = pendingImportProject.protocols ?? [];
    const incomingTr = pendingImportProject.tagesrapporte ?? [];
    const incomingSp = pendingImportProject.spuelbohrProtocols ?? [];

    if (mode === 'merge' && existingImportMatch) {
      const targetSiteId = existingImportMatch.id;
      const updatedSite: Baustelle = {
        ...incomingSite,
        id: targetSiteId,
        bohrmeisterUnterschrift:
          incomingSite.bohrmeisterUnterschrift ||
          existingImportMatch.bohrmeisterUnterschrift,
        updatedAt: now,
      };

      const normProts = incomingProts.map((p) => ({
        ...p,
        baustelleId: targetSiteId,
        updatedAt: now,
      }));
      const normTr = incomingTr.map((t) => ({
        ...t,
        baustelleId: targetSiteId,
        updatedAt: now,
      }));
      const normSp = incomingSp.map((p) => ({
        ...p,
        baustelleId: targetSiteId,
        updatedAt: now,
      }));

      setBaustellen((prev) =>
        prev.map((b) => (b.id === targetSiteId ? updatedSite : b))
      );

      if (normProts.length > 0) {
        setProtocols((prev) => [
          ...prev.filter((p) => p.baustelleId !== targetSiteId),
          ...normProts,
        ]);
      }
      if (normTr.length > 0) {
        setTagesrapporte((prev) => [
          ...prev.filter((t) => t.baustelleId !== targetSiteId),
          ...normTr,
        ]);
      }
      if (normSp.length > 0) {
        setSpuelbohrProtocols((prev) => [
          ...prev.filter((p) => p.baustelleId !== targetSiteId),
          ...normSp,
        ]);
      }

      setActiveBaustelleId(targetSiteId);
      setActiveDoc(
        pickFirstDocForSite(
          targetSiteId,
          normTr.length > 0 ? normTr : tagesrapporte,
          normProts.length > 0 ? normProts : protocols,
          normSp.length > 0 ? normSp : spuelbohrProtocols
        )
      );
      setPendingImportProject(null);
      setUndoSnapshot(null);
      setFeedbackMessage(`Baustelle "${updatedSite.projekt}" aktualisiert.`);
      return;
    }

    const shouldGenerateNewIds = mode === 'copy' || Boolean(existingImportMatch);
    const targetSiteId = shouldGenerateNewIds ? `bs-${Date.now()}` : incomingSite.id;
    const newSite: Baustelle = {
      ...incomingSite,
      id: targetSiteId,
      projekt:
        mode === 'copy' && existingImportMatch
          ? `${incomingSite.projekt} (Kopie)`
          : incomingSite.projekt,
      updatedAt: now,
    };

    const newProtocols = incomingProts.map((p, idx) => ({
      ...p,
      id: shouldGenerateNewIds ? `pr-${Date.now()}-${idx}` : p.id,
      baustelleId: targetSiteId,
      updatedAt: now,
    }));
    const newTr = incomingTr.map((t, idx) => ({
      ...t,
      id: shouldGenerateNewIds ? `tr-${Date.now()}-${idx}` : t.id,
      baustelleId: targetSiteId,
      updatedAt: now,
    }));
    const newSp = incomingSp.map((p, idx) => ({
      ...p,
      id: shouldGenerateNewIds ? `sb-${Date.now()}-${idx}` : p.id,
      baustelleId: targetSiteId,
      updatedAt: now,
    }));

    setBaustellen((prev) => [newSite, ...prev]);
    setProtocols((prev) => [...prev, ...newProtocols]);
    setTagesrapporte((prev) => [...prev, ...newTr]);
    setSpuelbohrProtocols((prev) => [...prev, ...newSp]);

    setActiveBaustelleId(newSite.id);
    setActiveDoc(pickFirstDocForSite(newSite.id, newTr, newProtocols, newSp));
    setPendingImportProject(null);
    setUndoSnapshot(null);
    setFeedbackMessage(`Baustelle "${newSite.projekt}" lokal übernommen.`);
  };

  const currentDocClosedAt =
    activeTagesrapport?.abgeschlossenAt ||
    activeProtocol?.abgeschlossenAt ||
    activeSpuelbohr?.abgeschlossenAt;

  const hasActiveDocument = Boolean(
    activeTagesrapport || activeProtocol || activeSpuelbohr
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        baustellen={baustellen}
        protocols={protocols}
        tagesrapporte={tagesrapporte}
        spuelbohrProtocols={spuelbohrProtocols}
        activeBaustelleId={activeBaustelleId}
        activeDoc={activeDoc}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectBaustelle={handleSelectBaustelle}
        onSelectDoc={handleSelectDoc}
        onCreateBaustelle={handleOpenNewBaustelle}
        onEditBaustelle={handleOpenEditBaustelle}
        onShareBaustelle={(site) => setShareBaustelleId(site.id)}
        onDeleteBaustelle={handleDeleteBaustelle}
        onCreateDocument={(siteId) => setNewDocModalSiteId(siteId)}
        onDeleteProtocol={handleDeleteProtocol}
        onDeleteTagesrapport={handleDeleteTagesrapport}
        onDeleteSpuelbohr={handleDeleteSpuelbohr}
        onOpenAbschluss={(siteId) => setAbschlussSiteId(siteId)}
        onOpenTagesrapportSummary={(siteId) => setTagesrapportSummarySiteId(siteId)}
        onOpenSiteSummary={(siteId) => setSiteSummaryBaustelleId(siteId)}
        onOpenSpuelbohrBilling={(siteId) => setSpuelbohrBillingSiteId(siteId)}
        onOpenBatchPdf={(siteId) => setBatchPdfBaustelleId(siteId)}
        onExportLocalBackup={handleExportLocalBackup}
        onImportLocalBackup={handleImportLocalBackup}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 shrink-0"
              aria-label="Baustellen-Menü öffnen"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeBaustelle && hasActiveDocument ? (
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0"
              >
                <span className="font-semibold text-slate-900 truncate max-w-[130px] sm:max-w-[260px]">
                  {activeBaustelle.projekt}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  /
                </span>
                {activeTagesrapport && (
                  <span className="text-slate-700 font-medium whitespace-nowrap truncate">
                    TR Nr. {activeTagesrapport.nummer} ({activeTagesrapport.sparte})
                  </span>
                )}
                {activeProtocol && (
                  <span className="text-slate-700 font-medium whitespace-nowrap truncate">
                    Selbstbohrend Nr. {activeProtocol.nummer}
                  </span>
                )}
                {activeSpuelbohr && (
                  <span className="text-slate-700 font-medium whitespace-nowrap truncate">
                    Spülbohren Nr. {activeSpuelbohr.nummer}
                  </span>
                )}

                <span className="hidden md:inline text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`hidden md:inline text-xs font-medium whitespace-nowrap ${
                    currentDocClosedAt ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {currentDocClosedAt ? 'Abgeschlossen' : 'Offen'}
                </span>
              </nav>
            ) : activeBaustelle ? (
              <span className="text-sm font-semibold text-slate-900 truncate">
                {activeBaustelle.projekt} (KTR {activeBaustelle.ktr})
              </span>
            ) : (
              <span className="text-sm font-semibold text-slate-900">
                Baustellenübersicht
              </span>
            )}
          </div>

          {activeBaustelle && (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setNewDocModalSiteId(activeBaustelle.id)}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-blue-800 bg-blue-50/70 border border-blue-200 rounded-md hover:bg-blue-100/80 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Neues Dokument
              </button>

              <button
                type="button"
                onClick={() => setAbschlussSiteId(activeBaustelle.id)}
                className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Archive className="w-3.5 h-3.5" />
                Abschliessen
              </button>

              {hasActiveDocument && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsPdfPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">PDF-</span>Vorschau
                  </button>
                  <button
                    type="button"
                    onClick={handleExportActivePdf}
                    className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-4 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                    <span className="hidden sm:inline">exportieren</span>
                  </button>
                </>
              )}
            </div>
          )}
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {feedbackMessage && (
            <div
              role="status"
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{feedbackMessage}</span>
            </div>
          )}

          {!activeBaustelle ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-xl mx-auto mt-10">
              <div className="w-11 h-11 mx-auto mb-4 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                <Building2 className="w-5 h-5" />
              </div>
              <h1 className="text-lg font-semibold text-slate-900">
                Keine Baustelle ausgewählt
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 mb-6">
                Eröffnen Sie eine Baustelle, um Tagesrapporte (nach Sparte) und
                Bohrprotokolle (Selbstbohrend & Spülbohren) lokal zu erfassen.
              </p>
              <button
                type="button"
                onClick={handleOpenNewBaustelle}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Erste Baustelle eröffnen
              </button>
            </div>
          ) : !hasActiveDocument ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-xl mx-auto mt-8">
              <h1 className="text-lg font-semibold text-slate-900">
                {activeBaustelle.projekt}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 mb-5">
                Wählen Sie aus, ob Sie einen Tagesrapport oder ein Bohrprotokoll
                (Selbstbohrend oder Spülbohren) erfassen möchten.
              </p>
              <button
                type="button"
                onClick={() => setNewDocModalSiteId(activeBaustelle.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Neues Dokument erfassen
              </button>
            </div>
          ) : activeTagesrapport ? (
            <TagesrapportEditor
              baustelle={activeBaustelle}
              rapport={activeTagesrapport}
              onUpdate={handleUpdateTagesrapport}
              onOpenTagesrapportSummary={() =>
                setTagesrapportSummarySiteId(activeBaustelle.id)
              }
            />
          ) : activeSpuelbohr ? (
            <SpuelbohrEditor
              baustelle={activeBaustelle}
              protocol={activeSpuelbohr}
              onUpdate={handleUpdateSpuelbohr}
              onEditBaustelle={() => handleOpenEditBaustelle(activeBaustelle)}
              onShareBaustelle={() => setShareBaustelleId(activeBaustelle.id)}
              onSyncHeaderToBaustelle={handleSyncSpuelbohrHeaderToBaustelle}
              onOpenBillingSummary={() =>
                setSpuelbohrBillingSiteId(activeBaustelle.id)
              }
            />
          ) : activeProtocol ? (
            <>
              <ProtocolHeaderGrid
                baustelle={activeBaustelle}
                header={activeProtocol.header}
                onChangeHeader={handleChangeProtocolHeader}
                onEditBaustelle={() => handleOpenEditBaustelle(activeBaustelle)}
                onShareBaustelle={() => setShareBaustelleId(activeBaustelle.id)}
                onSyncToBaustelle={handleSyncHeaderToBaustelle}
              />

              <AnchorTable
                protocolId={activeProtocol.id}
                rows={activeProtocol.rows}
                onChangeRow={handleChangeAnchorRow}
                onChangeRanges={handleChangeRanges}
                onFillMissingFromAbove={handleFillMissingFromAbove}
                onCopyToAllExceptDateAndNr={handleCopyToAllExceptDateAndNr}
                onCopyDateToAll={handleCopyDateToAll}
                onFillConsecutiveNumbers={handleFillConsecutiveNumbers}
                onClearRow={handleClearRow}
                canUndoBulk={Boolean(
                  undoSnapshot && undoSnapshot.protocolId === activeProtocol.id
                )}
                onUndoBulk={handleUndoBulk}
              />

              <ProtocolSummary
                totals={totals}
                onOpenSiteSummary={() =>
                  setSiteSummaryBaustelleId(activeBaustelle.id)
                }
              />
            </>
          ) : null}
        </main>
      </div>

      {/* Modals */}
      <BaustelleModal
        isOpen={isBaustelleModalOpen}
        editingBaustelle={editingBaustelle}
        onClose={() => {
          setIsBaustelleModalOpen(false);
          setEditingBaustelle(null);
        }}
        onSave={handleSaveBaustelle}
      />

      {newDocTargetSite && (
        <NewDocumentModal
          isOpen={Boolean(newDocTargetSite)}
          baustelle={newDocTargetSite}
          onClose={() => setNewDocModalSiteId(null)}
          onSelect={handleSelectNewDocument}
        />
      )}

      {activeBaustelle && activeProtocol && (
        <PdfPreviewModal
          isOpen={isPdfPreviewOpen}
          baustelle={activeBaustelle}
          protocol={activeProtocol}
          onClose={() => setIsPdfPreviewOpen(false)}
          onDownload={handleExportActivePdf}
        />
      )}

      {activeBaustelle && activeTagesrapport && (
        <TagesrapportPreviewModal
          isOpen={isPdfPreviewOpen}
          baustelle={activeBaustelle}
          rapport={activeTagesrapport}
          onClose={() => setIsPdfPreviewOpen(false)}
          onDownload={handleExportActivePdf}
        />
      )}

      {activeBaustelle && activeSpuelbohr && (
        <SpuelbohrPreviewModal
          isOpen={isPdfPreviewOpen}
          baustelle={activeBaustelle}
          protocol={activeSpuelbohr}
          onClose={() => setIsPdfPreviewOpen(false)}
          onDownload={handleExportActivePdf}
        />
      )}

      {abschlussSite && (
        <AbschlussModal
          isOpen={Boolean(abschlussSite)}
          baustelle={abschlussSite}
          tagesrapporte={tagesrapporte.filter(
            (t) => t.baustelleId === abschlussSite.id
          )}
          selbstbohrendProtocols={protocols.filter(
            (p) => p.baustelleId === abschlussSite.id
          )}
          spuelbohrProtocols={spuelbohrProtocols.filter(
            (p) => p.baustelleId === abschlussSite.id
          )}
          onClose={() => setAbschlussSiteId(null)}
          onConfirmAbschluss={handleConfirmAbschluss}
        />
      )}

      {tagesrapportSummarySite && (
        <TagesrapportSummaryModal
          isOpen={Boolean(tagesrapportSummarySite)}
          baustelle={tagesrapportSummarySite}
          tagesrapporte={tagesrapportSummaryList}
          onClose={() => setTagesrapportSummarySiteId(null)}
          onSelectTagesrapport={(rapportId) => {
            setActiveBaustelleId(tagesrapportSummarySite.id);
            setActiveDoc({ type: 'tagesrapport', id: rapportId });
          }}
          onDownloadPdf={async (filtered, filterLabel, includeZero) => {
            await downloadTagesrapportSummaryPdf(
              tagesrapportSummarySite,
              filtered,
              filterLabel,
              includeZero
            );
            setFeedbackMessage(
              'Stunden-Zusammenfassung der Tagesrapporte als PDF erstellt.'
            );
          }}
        />
      )}

      {summaryBaustelle && (
        <BaustelleSummaryModal
          isOpen={Boolean(summaryBaustelle)}
          baustelle={summaryBaustelle}
          protocols={summaryProtocols}
          onClose={() => setSiteSummaryBaustelleId(null)}
          onSelectProtocol={(protId) => {
            setActiveBaustelleId(summaryBaustelle.id);
            setActiveDoc({ type: 'selbstbohrend', id: protId });
          }}
        />
      )}

      {spuelbohrBillingSite && (
        <SpuelbohrBillingModal
          isOpen={Boolean(spuelbohrBillingSite)}
          baustelle={spuelbohrBillingSite}
          spuelbohrProtocols={spuelbohrBillingList}
          onClose={() => setSpuelbohrBillingSiteId(null)}
          onDownloadPdf={async () => {
            await downloadSpuelbohrBillingPdf(spuelbohrBillingSite, spuelbohrBillingList);
            setFeedbackMessage('Abrechnungs-Zusammenfassung Spülbohren als PDF erstellt.');
          }}
        />
      )}

      {newProtocolTargetSite && newProtocolExistingList.length > 0 && (
        <NewProtocolModal
          isOpen={Boolean(newProtocolTargetSite)}
          baustelle={newProtocolTargetSite}
          existingProtocols={newProtocolExistingList}
          nextNummer={
            Math.max(...newProtocolExistingList.map((p) => p.nummer)) + 1
          }
          onClose={() => setNewProtocolTargetSiteId(null)}
          onConfirm={handleConfirmNewProtocol}
        />
      )}

      {batchPdfBaustelle && (
        <BatchPdfModal
          isOpen={Boolean(batchPdfBaustelle)}
          baustelle={batchPdfBaustelle}
          protocols={batchPdfProtocols}
          onClose={() => setBatchPdfBaustelleId(null)}
          onExportSelected={handleExportBatchPdf}
        />
      )}

      {shareBaustelle && (
        <ShareBaustelleModal
          isOpen={Boolean(shareBaustelle)}
          baustelle={shareBaustelle}
          protocols={shareProtocols}
          tagesrapporte={shareTagesrapporte}
          spuelbohrProtocols={shareSpuelbohr}
          onClose={() => setShareBaustelleId(null)}
        />
      )}

      <ImportProjectModal
        payload={pendingImportProject}
        existingMatch={existingImportMatch}
        onImport={handleConfirmImportProject}
        onCancel={() => setPendingImportProject(null)}
      />
    </div>
  );
}
