import React from 'react';
import { Download, X } from 'lucide-react';
import { Baustelle, SpuelbohrProtocol } from '../types/protocol';
import {
  computeSpuelbohrTotals,
  computeSpuelbohrTotalsFromBlocks,
  formatNumber,
  groupSpuelbohrByAnkertyp,
} from '../utils/calculations';
import { GhelmaLogo } from './GhelmaLogo';

interface SpuelbohrBillingModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  spuelbohrProtocols: SpuelbohrProtocol[];
  onClose: () => void;
  onDownloadPdf: () => void;
}

export const SpuelbohrBillingModal: React.FC<SpuelbohrBillingModalProps> = ({
  isOpen,
  baustelle,
  spuelbohrProtocols,
  onClose,
  onDownloadPdf,
}) => {
  if (!isOpen) return null;

  const groups = groupSpuelbohrByAnkertyp(spuelbohrProtocols);
  const overall = computeSpuelbohrTotals(spuelbohrProtocols);
  const sortedProtocols = [...spuelbohrProtocols].sort((a, b) => a.nummer - b.nummer);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sb-billing-title"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="sb-billing-title" className="text-base font-semibold text-slate-900">
              Abrechnungs-Zusammenfassung Spülbohren
            </h2>
            <p className="text-xs text-slate-500">
              Separates Abrechnungsformular (wird nur auf Wunsch erstellt) · {baustelle.projekt}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={spuelbohrProtocols.length === 0}
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Abrechnungs-PDF erstellen
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors"
              aria-label="Dialog schliessen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-200/70 p-4 sm:p-6">
          <div className="mx-auto bg-white border border-slate-300 shadow-sm p-6 min-w-[920px] max-w-[1120px] text-slate-950">
            {/* Ghelma Corporate Header matching other forms */}
            <div className="flex items-start justify-between pb-3 border-b border-dotted border-slate-400">
              <GhelmaLogo size="sm" />
              <div className="text-right text-[11px] leading-snug">
                <div>Abrechnung / Bauführung</div>
                <div className="font-mono">{new Date().toLocaleDateString('de-CH')}</div>
              </div>
            </div>

            <div className="my-2 px-2.5 py-1.5 bg-[#d9d9d9] flex items-center justify-between border-b border-dotted border-slate-400">
              <div>
                <div className="text-sm font-bold leading-tight">
                  Abrechnungs-Zusammenfassung Spülbohren
                </div>
                <div className="text-[11px] text-slate-800">
                  {baustelle.firma || 'Ghelma AG Spezialtiefbau'}
                </div>
              </div>
              <div className="text-xs font-mono font-semibold">
                {spuelbohrProtocols.length}{' '}
                {spuelbohrProtocols.length === 1 ? 'Protokoll' : 'Protokolle'}
              </div>
            </div>

            <div className="grid grid-cols-2 border border-slate-800 text-xs mb-4">
              <div className="p-2 space-y-1 border-r border-slate-300">
                <div>
                  <span className="font-bold mr-2">Projekt:</span>
                  <span>{baustelle.projekt}</span>
                </div>
                <div>
                  <span className="font-bold mr-2">KTR:</span>
                  <span className="font-mono">{baustelle.ktr}</span>
                </div>
              </div>
              <div className="p-2 space-y-1">
                <div>
                  <span className="font-bold mr-2">Bohrgerät / Pumpe:</span>
                  <span>
                    {baustelle.bohrgeraet || '—'} / {baustelle.injektionspumpe || '—'}
                  </span>
                </div>
                <div>
                  <span className="font-bold mr-2">Bohrmeister:</span>
                  <span>{baustelle.bohrmeister || '—'}</span>
                </div>
              </div>
            </div>

            {/* Grouped by Ankertyp */}
            <table className="w-full border-collapse border border-slate-800 text-xs mb-5">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-800 text-slate-800">
                  <th className="py-2 px-2 text-left border-r border-slate-300">Ankertyp</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Anzahl</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Ankerlänge (m)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Verrohrt (m)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Unverrohrt (m)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Bohrhind. (h)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Primär-Inj. (kg)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Nach-Inj. (kg)</th>
                  <th className="py-2 px-2 text-right border-r border-slate-300">Inj. Total (kg)</th>
                  <th className="py-2 px-2 text-left">Einbauten (P / N / R / G)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {groups.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-slate-500">
                      Noch keine Spülbohr-Anker erfasst.
                    </td>
                  </tr>
                ) : (
                  groups.map((grp) => (
                    <tr key={grp.ankertyp}>
                      <td className="py-2 px-2 font-mono font-semibold border-r border-slate-200">
                        {grp.ankertyp}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.anzahlAnker, 0)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.ankerlaengeTotal)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.verrohrtTotal)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.unverrohrtTotal)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.bohrhindernisStdTotal)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.primaerInjektionKg)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono border-r border-slate-200">
                        {formatNumber(grp.totals.nachinjektionKg)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-semibold border-r border-slate-200">
                        {formatNumber(grp.totals.injektionsgutTotalKg)}
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px]">
                        P:{grp.totals.primaerSchlauchCount} · N:
                        {formatNumber(grp.totals.nachinjektionsschlauchTotal, 0)} · R:
                        {grp.totals.ringleitungCount} · G:{grp.totals.mitGewebesackCount}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-[#d9d9d9] border-t-2 border-slate-800 font-bold">
                  <td className="py-2 px-2 border-r border-slate-400">GESAMTTOTAL SPÜLBOHREN</td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.anzahlAnker, 0)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.ankerlaengeTotal)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.verrohrtTotal)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.unverrohrtTotal)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.bohrhindernisStdTotal)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.primaerInjektionKg)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.nachinjektionKg)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono border-r border-slate-400">
                    {formatNumber(overall.injektionsgutTotalKg)}
                  </td>
                  <td className="py-2 px-2 font-mono text-[11px]">
                    P:{overall.primaerSchlauchCount} · N:
                    {formatNumber(overall.nachinjektionsschlauchTotal, 0)} · R:
                    {overall.ringleitungCount} · G:{overall.mitGewebesackCount}
                  </td>
                </tr>
              </tfoot>
            </table>

            {/* Per-Protocol Detail */}
            {sortedProtocols.length > 0 && (
              <div className="space-y-1.5 text-xs mb-4">
                <div className="font-bold text-slate-900">Übersicht nach Protokoll:</div>
                {sortedProtocols.map((p) => {
                  const pt = computeSpuelbohrTotalsFromBlocks(p.blocks);
                  return (
                    <div key={p.id} className="text-slate-700 font-mono text-[11px]">
                      Protokoll Nr. {p.nummer} ({p.header.bohrzweck || 'Spülbohren'} ·{' '}
                      {p.header.bohrDurchmesser || '—'}) — {pt.anzahlAnker} Anker ·{' '}
                      {formatNumber(pt.ankerlaengeTotal)} m Länge (
                      {formatNumber(pt.verrohrtTotal)} m verrohrt /{' '}
                      {formatNumber(pt.unverrohrtTotal)} m unverrohrt) ·{' '}
                      {formatNumber(pt.injektionsgutTotalKg)} kg Injektionsgut ·{' '}
                      {formatNumber(pt.bohrhindernisStdTotal + pt.injektionGruppenHTotal)} h
                      Gruppenstd.
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-200">
              Legende Einbauten: P = Primär-Injektionsschlauch · N = Nachinjektionsschläuche · R =
              Ringleitung · G = mit Gewebesack
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
