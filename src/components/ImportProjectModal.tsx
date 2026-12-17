import React from 'react';
import { Building2, Check, CopyPlus, X, AlertTriangle } from 'lucide-react';
import { Baustelle } from '../types/protocol';
import { ProjectSharePayload } from '../utils/share';

interface ImportProjectModalProps {
  payload: ProjectSharePayload | null;
  existingMatch: Baustelle | null;
  onImport: (mode: 'merge' | 'copy') => void;
  onCancel: () => void;
}

export const ImportProjectModal: React.FC<ImportProjectModalProps> = ({
  payload,
  existingMatch,
  onImport,
  onCancel,
}) => {
  if (!payload) return null;

  const { baustelle, protocols, tagesrapporte = [], spuelbohrProtocols = [] } = payload;
  const totalDocs = protocols.length + tagesrapporte.length + spuelbohrProtocols.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-project-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Building2 className="w-5 h-5 text-blue-800 shrink-0" />
            <h2
              id="import-project-title"
              className="text-base sm:text-lg font-semibold text-slate-900 truncate"
            >
              Gesendetes Projekt übernehmen
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors shrink-0"
            aria-label="Abbrechen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <p className="text-xs sm:text-sm text-slate-600">
            Möchten Sie diese Baustelle in Ihre lokale Liste auf diesem Gerät übernehmen? Bestehende
            andere Baustellen bleiben erhalten.
          </p>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2 text-xs">
            <div className="text-sm font-semibold text-slate-900">{baustelle.projekt}</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-slate-600">
              <div>
                KTR: <span className="font-mono font-medium text-slate-900">{baustelle.ktr}</span>
              </div>
              <div>
                Dokumente:{' '}
                <span className="font-mono font-medium text-slate-900">
                  {totalDocs > 0 ? `${totalDocs} (${tagesrapporte.length} TR / ${protocols.length + spuelbohrProtocols.length} BP)` : 'Neu'}
                </span>
              </div>
              <div>
                Bohrgerät: <span className="font-medium text-slate-900">{baustelle.bohrgeraet || '—'}</span>
              </div>
              <div>
                Pumpe:{' '}
                <span className="font-medium text-slate-900">{baustelle.injektionspumpe || '—'}</span>
              </div>
              <div>
                Bohrmeister:{' '}
                <span className="font-medium text-slate-900">{baustelle.bohrmeister || '—'}</span>
              </div>
              <div>
                Tragglied:{' '}
                <span className="font-mono font-medium text-slate-900">{baustelle.tragglied || '—'}</span>
              </div>
              <div className="col-span-2">
                Bohrzweck: <span className="font-medium text-slate-900">{baustelle.bohrzweck || '—'}</span>
              </div>
            </div>
          </div>

          {existingMatch && (
            <div className="flex items-start gap-2.5 p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Auf diesem Gerät existiert bereits eine Baustelle mit KTR{' '}
                <strong className="font-mono">{existingMatch.ktr}</strong> («{existingMatch.projekt}»).
                Sie können diese aktualisieren oder das Projekt als neue Kopie hinzufügen.
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 px-4 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Abbrechen
          </button>

          {existingMatch ? (
            <>
              <button
                type="button"
                onClick={() => onImport('copy')}
                className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <CopyPlus className="w-4 h-4" />
                Als neue Kopie laden
              </button>
              <button
                type="button"
                onClick={() => onImport('merge')}
                className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                Bestehende aktualisieren
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onImport('merge')}
              className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Projekt lokal übernehmen
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
