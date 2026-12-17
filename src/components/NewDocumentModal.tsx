import React, { useEffect, useState } from 'react';
import { ClipboardList, Drill, Layers, X } from 'lucide-react';
import { Baustelle, Sparte } from '../types/protocol';
import { SPARTEN_LIST } from '../utils/sparten';

export type NewDocumentChoice =
  | { kind: 'tagesrapport'; sparte: Sparte }
  | { kind: 'selbstbohrend' }
  | { kind: 'spuelbohr'; bohrzweck: string };

interface NewDocumentModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  onClose: () => void;
  onSelect: (choice: NewDocumentChoice) => void;
}

export const NewDocumentModal: React.FC<NewDocumentModalProps> = ({
  isOpen,
  baustelle,
  onClose,
  onSelect,
}) => {
  const [selectedKind, setSelectedKind] = useState<'tagesrapport' | 'selbstbohrend' | 'spuelbohr'>(
    'tagesrapport'
  );
  const [sparte, setSparte] = useState<Sparte>(baustelle.defaultSparte || 'Anker');
  const [spuelBohrzweck, setSpuelBohrzweck] = useState<string>(
    baustelle.bohrzweck || 'Anker'
  );

  useEffect(() => {
    if (!isOpen) return;
    setSparte(baustelle.defaultSparte || 'Anker');
    setSpuelBohrzweck(baustelle.bohrzweck || 'Anker');
  }, [isOpen, baustelle]);

  if (!isOpen) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedKind === 'tagesrapport') {
      onSelect({ kind: 'tagesrapport', sparte });
    } else if (selectedKind === 'selbstbohrend') {
      onSelect({ kind: 'selbstbohrend' });
    } else {
      onSelect({
        kind: 'spuelbohr',
        bohrzweck: spuelBohrzweck.trim() || baustelle.bohrzweck || 'Anker',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-doc-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="new-doc-title" className="text-lg font-semibold text-slate-900">
              Neues Dokument erfassen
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

        <form onSubmit={handleConfirm} className="p-6 space-y-4 overflow-y-auto">
          <div className="space-y-2.5">
            {/* Tagesrapport */}
            <div
              className={`border rounded-lg transition-colors ${
                selectedKind === 'tagesrapport'
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <label className="flex items-start gap-3 p-4 cursor-pointer">
                <input
                  type="radio"
                  name="doc-kind"
                  checked={selectedKind === 'tagesrapport'}
                  onChange={() => setSelectedKind('tagesrapport')}
                  className="mt-1 w-4 h-4 text-blue-800 border-slate-300 focus:ring-blue-700"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <ClipboardList className="w-4 h-4 text-blue-800 shrink-0" />
                    <span>Tagesrapport erfassen</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Arbeitsstunden für Personal & Maschinen, ausgeführte Arbeiten nach Sparte,
                    Regiearbeiten, Betriebs-h, Notizen und Materialeingang (A4 Hochformat).
                  </p>
                </div>
              </label>

              {selectedKind === 'tagesrapport' && (
                <div className="px-4 pb-4 pt-1 pl-11 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Sparte auswählen
                  </label>
                  <select
                    value={sparte}
                    onChange={(e) => setSparte(e.target.value as Sparte)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                  >
                    {SPARTEN_LIST.map((sp) => (
                      <option key={sp} value={sp}>
                        Tagesrapport - {sp}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Protokoll Selbstbohrend */}
            <label
              className={`flex items-start gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                selectedKind === 'selbstbohrend'
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="doc-kind"
                checked={selectedKind === 'selbstbohrend'}
                onChange={() => setSelectedKind('selbstbohrend')}
                className="mt-1 w-4 h-4 text-blue-800 border-slate-300 focus:ring-blue-700"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Drill className="w-4 h-4 text-blue-800 shrink-0" />
                  <span>Bohrprotokoll: Selbstbohrend (16 Anker)</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  16 Positionen mit Baugrund-Schraffur (Lockergestein, Fels, Blöcke, Beton),
                  Kümix und Gruppenstunden. Bei mehreren Protokollen mit Übernahme-Assistent.
                </p>
              </div>
            </label>

            {/* Protokoll Spülbohren */}
            <div
              className={`border rounded-lg transition-colors ${
                selectedKind === 'spuelbohr'
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <label className="flex items-start gap-3 p-4 cursor-pointer">
                <input
                  type="radio"
                  name="doc-kind"
                  checked={selectedKind === 'spuelbohr'}
                  onChange={() => setSelectedKind('spuelbohr')}
                  className="mt-1 w-4 h-4 text-blue-800 border-slate-300 focus:ring-blue-700"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Layers className="w-4 h-4 text-blue-800 shrink-0" />
                    <span>Bohrprotokoll: Spülbohren (4 Anker / Seite)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Verrohrt / unverrohrt, Spülmedium, 5 Bohrtiefen-Abschnitte, Primär- &
                    Nachinjektion sowie Einbauten-Checkliste (A4 Querformat).
                  </p>
                </div>
              </label>

              {selectedKind === 'spuelbohr' && (
                <div className="px-4 pb-4 pt-1 pl-11 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Bohrzweck (z.B. Anker, Mikropfahl)
                  </label>
                  <input
                    type="text"
                    value={spuelBohrzweck}
                    onChange={(e) => setSpuelBohrzweck(e.target.value)}
                    placeholder="z.B. Mikropfahl"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              Dokument öffnen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
