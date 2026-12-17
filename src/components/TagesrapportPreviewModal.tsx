import React from 'react';
import { Download, X } from 'lucide-react';
import { Baustelle, Tagesrapport } from '../types/protocol';
import {
  computeTagesrapportTotals,
  formatDateDE,
  formatNumber,
  parseDecimal,
} from '../utils/calculations';
import { GhelmaLogo } from './GhelmaLogo';

interface TagesrapportPreviewModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  rapport: Tagesrapport;
  onClose: () => void;
  onDownload: () => void;
}

export const TagesrapportPreviewModal: React.FC<TagesrapportPreviewModalProps> = ({
  isOpen,
  baustelle,
  rapport,
  onClose,
  onDownload,
}) => {
  if (!isOpen) return null;

  const totals = computeTagesrapportTotals(rapport);
  const matRows = Math.max(2, rapport.materialeingang.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tr-preview-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="tr-preview-title" className="text-base font-semibold text-slate-900">
              PDF-Vorschau (A4 Hochformat)
            </h2>
            <p className="text-xs text-slate-500">
              Tagesrapport - {rapport.sparte} · {baustelle.projekt} · KTR {baustelle.ktr}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              PDF herunterladen
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors"
              aria-label="Vorschau schliessen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-200/70 p-4 sm:p-6">
          <div className="mx-auto bg-white border border-slate-300 shadow-sm p-6 w-[780px] text-slate-950">
            {/* Top Header */}
            <div className="flex items-start justify-between pb-3 border-b border-dotted border-slate-400">
              <GhelmaLogo size="md" />
              <div className="text-right text-[11px] leading-snug">
                <div className="font-bold">Ghelma AG Spezialtiefbau</div>
                <div>Sandstrasse 10</div>
                <div>3860 Meiringen</div>
              </div>
            </div>

            {/* Grey Title Band */}
            <div className="my-2 px-2 py-1.5 bg-[#d9d9d9] border-b border-dotted border-slate-400">
              <div className="text-sm font-bold leading-tight">
                Tagesrapport - {rapport.sparte}
              </div>
              <div className="text-[11px] text-slate-800">
                Ghelma AG Spezialtiefbau
              </div>
            </div>

            {/* Metadata Row */}
            <div className="grid grid-cols-2 gap-6 py-2 text-[11px]">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="w-14 font-bold">Sparte</span>
                  <span className="flex-1 bg-[#fef9e2] px-1.5 py-0.5">
                    {rapport.sparte}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-14 font-bold">Projekt</span>
                  <span className="flex-1 px-1.5">
                    {rapport.projekt || baustelle.projekt}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-14 font-bold">KTR</span>
                  <span className="flex-1 px-1.5 font-mono">
                    {rapport.ktr || baustelle.ktr}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-36">Datum:</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 min-h-[16px]">
                    {formatDateDE(rapport.datum)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-36">Arbeitszeit Vormittag:</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.vormittagVon}
                  </span>
                  <span>bis</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.vormittagBis}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-36">Arbeitszeit Nachmittag:</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.nachmittagVon}
                  </span>
                  <span>bis</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.nachmittagBis}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-36">Wetter</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.wetter}
                  </span>
                  <span>Temp.</span>
                  <span className="w-16 border-b border-dotted border-slate-500 text-center min-h-[16px]">
                    {rapport.temperatur}
                  </span>
                </div>
                <div className="text-right text-[9px] text-slate-600">
                  (Effektive Arbeitszeit auf der Baustelle ohne Fahrzeit)
                </div>
              </div>
            </div>

            {/* Ausgeführte Arbeiten */}
            <table className="w-full border-collapse border border-slate-800 text-[10px] mb-3">
              <thead>
                <tr className="border-b border-slate-800">
                  <th
                    rowSpan={2}
                    className="w-[245px] border-r border-slate-800 font-bold text-xs text-center align-middle"
                  >
                    Ausgeführte Arbeiten
                  </th>
                  <th
                    colSpan={7}
                    className="bg-[#d9d9d9] border-r border-slate-800 border-b border-slate-800 py-1 text-center font-bold"
                  >
                    Personal mit Namen bezeichnen
                  </th>
                  <th
                    colSpan={8}
                    className="bg-[#d9d9d9] border-b border-slate-800 py-1 text-center font-bold"
                  >
                    Maschinen mit Typen-Bezeichnung
                  </th>
                </tr>
                <tr className="bg-[#edf2e7] border-b border-slate-800 h-24">
                  {Array.from({ length: 15 }, (_, idx) => {
                    const name =
                      idx < 7
                        ? rapport.personalNames[idx]
                        : rapport.maschinenNames[idx - 7];
                    return (
                      <th
                        key={idx}
                        className={`relative p-0 w-[30px] border-dotted border-slate-500 font-normal ${
                          idx === 6
                            ? 'border-r border-r-slate-800 border-solid'
                            : idx < 14
                            ? 'border-r'
                            : ''
                        }`}
                      >
                        <div className="h-24 flex items-end justify-center pb-1">
                          <span className="[writing-mode:vertical-rl] rotate-180 text-[9px] leading-none whitespace-nowrap max-h-[88px] overflow-hidden">
                            {name}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rapport.ausgefuehrteArbeiten.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-dotted border-slate-400 h-[19px]"
                  >
                    <td className="px-1.5 border-r border-slate-800 truncate max-w-[245px]">
                      {row.label}
                    </td>
                    {Array.from({ length: 15 }, (_, cIdx) => {
                      const val = row.hours[cIdx];
                      return (
                        <td
                          key={cIdx}
                          className={`text-center font-mono text-[9.5px] ${
                            cIdx === 6
                              ? 'border-r border-slate-800'
                              : cIdx < 14
                              ? 'border-r border-dotted border-slate-400'
                              : ''
                          }`}
                        >
                          {val?.trim() ? formatNumber(parseDecimal(val)) : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-t border-slate-800 font-bold h-[21px]">
                  <td className="px-2 text-right border-r border-slate-800">
                    Total
                  </td>
                  {totals.arbeitCols.map((sum, idx) => (
                    <td
                      key={idx}
                      className={`text-center font-mono text-[9.5px] ${
                        idx === 6
                          ? 'border-r border-slate-800'
                          : idx < 14
                          ? 'border-r border-dotted border-slate-400'
                          : ''
                      }`}
                    >
                      {sum > 0 ? formatNumber(sum) : ''}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Regiearbeiten */}
            <table className="w-full border-collapse border border-slate-800 text-[10px] mb-3">
              <thead>
                <tr className="bg-[#d9d9d9] border-b border-slate-800">
                  <th colSpan={16} className="px-1.5 py-1 text-left">
                    <span className="font-bold">Regiearbeiten</span>{' '}
                    <span className="text-[9px] font-semibold">
                      (bei Regiearbeiten unbedingt Unterschrift des Auftraggebers einholen)
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rapport.regiearbeiten.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-dotted border-slate-400 h-[19px]"
                  >
                    <td className="w-[245px] px-1.5 border-r border-slate-800 truncate max-w-[245px]">
                      {row.label}
                    </td>
                    {Array.from({ length: 15 }, (_, cIdx) => {
                      const val = row.hours[cIdx];
                      return (
                        <td
                          key={cIdx}
                          className={`w-[30px] text-center font-mono text-[9.5px] ${
                            cIdx === 6
                              ? 'border-r border-slate-800'
                              : cIdx < 14
                              ? 'border-r border-dotted border-slate-400'
                              : ''
                          }`}
                        >
                          {val?.trim() ? formatNumber(parseDecimal(val)) : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-t border-slate-800 font-bold h-[21px]">
                  <td className="px-2 text-right border-r border-slate-800">
                    Total Regie
                  </td>
                  {totals.regieCols.map((sum, idx) => (
                    <td
                      key={idx}
                      className={`text-center font-mono text-[9.5px] ${
                        idx === 6
                          ? 'border-r border-slate-800'
                          : idx < 14
                          ? 'border-r border-dotted border-slate-400'
                          : ''
                      }`}
                    >
                      {sum > 0 ? formatNumber(sum) : ''}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Betriebs h & Notizen */}
            <div className="space-y-2 text-[10px] mb-3">
              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-4">Ende / Anfang Baustelle Betriebs h !</div>
                <div className="col-span-2 border-b border-dotted border-slate-500">
                  Bohrgerät: <span className="font-mono">{rapport.betriebsStdBohrgeraet}</span>
                </div>
                <div className="col-span-2 border-b border-dotted border-slate-500">
                  Hydr. Bagger: <span className="font-mono">{rapport.betriebsStdHydrBagger}</span>
                </div>
                <div className="col-span-2 border-b border-dotted border-slate-500">
                  Betonpumpe: <span className="font-mono">{rapport.betriebsStdBetonpumpe}</span>
                </div>
                <div className="col-span-2 border-b border-dotted border-slate-500">
                  Kompressor: <span className="font-mono">{rapport.betriebsStdKompressor}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="border-b border-dotted border-slate-500 min-h-[16px]">
                  <span className="font-bold mr-2">Notizen:</span>
                  <span>{rapport.notizen}</span>
                </div>
                <div className="border-b border-dotted border-slate-500 h-3" />
                <div className="border-b border-dotted border-slate-500 h-3" />
              </div>
            </div>

            {/* Materialeingang */}
            <table className="w-full border-collapse border border-slate-800 text-[10px] mb-6">
              <thead>
                <tr className="bg-[#d9d9d9] border-b border-slate-800">
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Materialeingang
                  </th>
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Lieferschein-Nr
                  </th>
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Einheit
                  </th>
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Menge
                  </th>
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Lieferant
                  </th>
                  <th className="py-1 px-1.5 border-r border-dotted border-slate-500 font-bold">
                    Transport durch
                  </th>
                  <th className="py-1 px-1.5 font-bold">Bemerkung</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: matRows }, (_, idx) => {
                  const m = rapport.materialeingang[idx];
                  return (
                    <tr
                      key={idx}
                      className="border-b border-dotted border-slate-400 h-[19px]"
                    >
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.material || ''}
                      </td>
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.lieferscheinNr || ''}
                      </td>
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.einheit || ''}
                      </td>
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.menge || ''}
                      </td>
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.lieferant || ''}
                      </td>
                      <td className="px-1.5 border-r border-dotted border-slate-400">
                        {m?.transportDurch || ''}
                      </td>
                      <td className="px-1.5">{m?.bemerkung || ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Signature (right side only, no left footer) */}
            <div className="flex justify-end items-end text-[11px] pt-2">
              <div className="flex items-end gap-2 w-72">
                <span>Polier / Bohrmeister:</span>
                <span className="flex-1 border-b border-slate-700 pb-0.5 min-h-[28px] flex items-end">
                  {baustelle.bohrmeisterUnterschrift ? (
                    <img
                      src={baustelle.bohrmeisterUnterschrift}
                      alt="Unterschrift Polier / Bohrmeister"
                      className="h-7 w-auto max-w-[160px] object-contain"
                    />
                  ) : (
                    rapport.polierBohrmeister || baustelle.bohrmeister || '\u00A0'
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
