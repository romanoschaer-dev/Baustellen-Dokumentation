import React, { useEffect, useState } from 'react';
import { Archive, CheckCircle2, ClipboardList, Drill, Layers, X } from 'lucide-react';
import {
  Baustelle,
  Protocol,
  SpuelbohrProtocol,
  Tagesrapport,
} from '../types/protocol';
import { formatDateDE, isRowFilled, isSpuelbohrBlockFilled } from '../utils/calculations';

interface AbschlussModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  tagesrapporte: Tagesrapport[];
  selbstbohrendProtocols: Protocol[];
  spuelbohrProtocols: SpuelbohrProtocol[];
  onClose: () => void;
  onConfirmAbschluss: (params: {
    label: string;
    tagesrapportIds: string[];
    selbstbohrendIds: string[];
    spuelbohrIds: string[];
    includeSpuelbohrBilling: boolean;
  }) => void;
}

export const AbschlussModal: React.FC<AbschlussModalProps> = ({
  isOpen,
  baustelle,
  tagesrapporte,
  selbstbohrendProtocols,
  spuelbohrProtocols,
  onClose,
  onConfirmAbschluss,
}) => {
  const openTagesrapporte = tagesrapporte
    .filter((t) => !t.abgeschlossenAt)
    .sort((a, b) => a.nummer - b.nummer);
  const openSelbstbohrend = selbstbohrendProtocols
    .filter((p) => !p.abgeschlossenAt)
    .sort((a, b) => a.nummer - b.nummer);
  const openSpuelbohr = spuelbohrProtocols
    .filter((p) => !p.abgeschlossenAt)
    .sort((a, b) => a.nummer - b.nummer);

  const [label, setLabel] = useState('');
  const [selectedTrIds, setSelectedTrIds] = useState<string[]>([]);
  const [selectedSbIds, setSelectedSbIds] = useState<string[]>([]);
  const [selectedSpIds, setSelectedSpIds] = useState<string[]>([]);
  const [includeSpuelbohrBilling, setIncludeSpuelbohrBilling] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedTrIds(openTagesrapporte.map((t) => t.id));
    setSelectedSbIds(openSelbstbohrend.map((p) => p.id));
    setSelectedSpIds(openSpuelbohr.map((p) => p.id));
    setIncludeSpuelbohrBilling(false);
    setLabel(`Abschluss ${new Date().toLocaleDateString('de-CH')}`);
  }, [isOpen, baustelle.id]);

  if (!isOpen) return null;

  const toggle = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    setList((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalOpenCount =
    openTagesrapporte.length + openSelbstbohrend.length + openSpuelbohr.length;
  const totalSelectedCount =
    selectedTrIds.length + selectedSbIds.length + selectedSpIds.length;
  const openBohrCount = openSelbstbohrend.length + openSpuelbohr.length;
  const selectedBohrCount = selectedSbIds.length + selectedSpIds.length;

  const abschluesse = [...(baustelle.abschluesse ?? [])].sort(
    (a, b) => new Date(b.closedAt).getTime() - new Date(a.closedAt).getTime()
  );

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalSelectedCount === 0) return;
    onConfirmAbschluss({
      label: label.trim() || `Abschluss ${new Date().toLocaleDateString('de-CH')}`,
      tagesrapportIds: selectedTrIds,
      selbstbohrendIds: selectedSbIds,
      spuelbohrIds: selectedSpIds,
      includeSpuelbohrBilling:
        includeSpuelbohrBilling && selectedSpIds.length > 0,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="abschluss-modal-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="abschluss-modal-title" className="text-lg font-semibold text-slate-900">
              Woche / Baustelle abschliessen
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {baustelle.projekt} · <span className="font-mono">KTR {baustelle.ktr}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors"
            aria-label="Dialog schliessen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-5 overflow-y-auto">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed">
            Offene Dokumente werden beim Abschluss{' '}
            <strong>getrennt nach Typ</strong> als Sammel-PDF erzeugt (1x Tagesrapporte A4 Hochformat, 1x Bohrprotokolle A4 Querformat) und als abgeschlossen markiert. Falls ein abgeschlossenes Dokument später bearbeitet wird, gilt es automatisch wieder als <strong>Offen</strong>.
          </div>

          {totalOpenCount === 0 ? (
            <div className="p-6 text-center border border-slate-200 rounded-lg bg-slate-50/60">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-900">
                Alle Dokumente sind abgeschlossen
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Es gibt aktuell keine offenen Tagesrapporte oder Bohrprotokolle für diese Baustelle.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Bezeichnung für den Abschluss (z.B. KW 49 oder Bauabschluss)
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="z.B. KW 49"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>

              {/* Gruppe 1: Offene Tagesrapporte */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-blue-800" />
                    Offene Tagesrapporte ({openTagesrapporte.length}) — Sammel-PDF A4 Hochformat
                  </h3>
                  {openTagesrapporte.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTrIds(
                          selectedTrIds.length === openTagesrapporte.length
                            ? []
                            : openTagesrapporte.map((t) => t.id)
                        )
                      }
                      className="text-xs text-blue-800 hover:underline font-medium"
                    >
                      {selectedTrIds.length === openTagesrapporte.length
                        ? 'Keine'
                        : 'Alle wählen'}
                    </button>
                  )}
                </div>

                {openTagesrapporte.length === 0 ? (
                  <div className="px-3.5 py-2.5 text-xs text-slate-500 border border-slate-200 rounded-md">
                    Keine offenen Tagesrapporte.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                    {openTagesrapporte.map((tr) => {
                      const checked = selectedTrIds.includes(tr.id);
                      return (
                        <label
                          key={tr.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer text-xs ${
                            checked ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggle(selectedTrIds, setSelectedTrIds, tr.id)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-800"
                            />
                            <span className="font-semibold text-slate-900">
                              Tagesrapport Nr. {tr.nummer} — {tr.sparte}
                            </span>
                          </div>
                          <span className="font-mono text-slate-600 shrink-0">
                            {tr.datum ? formatDateDE(tr.datum) : 'Ohne Datum'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Gruppe 2: Offene Bohrprotokolle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Drill className="w-3.5 h-3.5 text-blue-800" />
                    Offene Bohrprotokolle ({openBohrCount}) — Sammel-PDF A4 Querformat
                  </h3>
                  {openBohrCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allSelected = selectedBohrCount === openBohrCount;
                        setSelectedSbIds(
                          allSelected ? [] : openSelbstbohrend.map((p) => p.id)
                        );
                        setSelectedSpIds(
                          allSelected ? [] : openSpuelbohr.map((p) => p.id)
                        );
                      }}
                      className="text-xs text-blue-800 hover:underline font-medium"
                    >
                      {selectedBohrCount === openBohrCount ? 'Keine' : 'Alle wählen'}
                    </button>
                  )}
                </div>

                {openBohrCount === 0 ? (
                  <div className="px-3.5 py-2.5 text-xs text-slate-500 border border-slate-200 rounded-md">
                    Keine offenen Bohrprotokolle.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                    {openSelbstbohrend.map((prot) => {
                      const checked = selectedSbIds.includes(prot.id);
                      const filled = prot.rows.filter(isRowFilled).length;
                      return (
                        <label
                          key={prot.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer text-xs ${
                            checked ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggle(selectedSbIds, setSelectedSbIds, prot.id)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-800"
                            />
                            <span className="font-semibold text-slate-900">
                              Selbstbohrend Nr. {prot.nummer}
                              {prot.header.tragglied ? ` · ${prot.header.tragglied}` : ''}
                            </span>
                          </div>
                          <span className="font-mono text-slate-600 shrink-0">
                            {filled}/16 erfasst
                          </span>
                        </label>
                      );
                    })}

                    {openSpuelbohr.map((sp) => {
                      const checked = selectedSpIds.includes(sp.id);
                      const filled = sp.blocks.filter(isSpuelbohrBlockFilled).length;
                      return (
                        <label
                          key={sp.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer text-xs ${
                            checked ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggle(selectedSpIds, setSelectedSpIds, sp.id)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-800"
                            />
                            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-900">
                              Spülbohren Nr. {sp.nummer}
                              {sp.header.bohrzweck ? ` · ${sp.header.bohrzweck}` : ''}
                            </span>
                          </div>
                          <span className="font-mono text-slate-600 shrink-0">
                            {filled}/4 Anker
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Optional Abrechnungsformular Spülbohren (nur auf Wunsch) */}
              {selectedSpIds.length > 0 && (
                <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={includeSpuelbohrBilling}
                    onChange={(e) => setIncludeSpuelbohrBilling(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-800"
                  />
                  <span className="font-medium text-slate-800">
                    Zusätzlich separates Abrechnungsformular Spülbohren als PDF erstellen (optional)
                  </span>
                </label>
              )}
            </>
          )}

          {/* Historie */}
          {abschluesse.length > 0 && (
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Archive className="w-3.5 h-3.5 text-slate-500" />
                Frühere Abschlüsse ({abschluesse.length})
              </div>
              <div className="border border-slate-200 rounded-md divide-y divide-slate-200 text-xs">
                {abschluesse.map((ab) => (
                  <div key={ab.id} className="flex items-center justify-between px-3 py-2 bg-slate-50/50">
                    <div>
                      <span className="font-semibold text-slate-900">{ab.label}</span>
                      <span className="text-slate-500 ml-2">
                        ({ab.tagesrapportIds.length} TR ·{' '}
                        {ab.selbstbohrendIds.length + ab.spuelbohrIds.length} BP)
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(ab.closedAt).toLocaleString('de-CH', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <span className="text-xs font-mono text-slate-600">
              {selectedTrIds.length} TR + {selectedBohrCount} Bohrprotokolle ausgewählt
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
              >
                Schliessen
              </button>
              {totalOpenCount > 0 && (
                <button
                  type="submit"
                  disabled={totalSelectedCount === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 disabled:bg-slate-300 transition-colors whitespace-nowrap"
                >
                  <Archive className="w-4 h-4" />
                  Abschliessen & PDFs generieren
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
