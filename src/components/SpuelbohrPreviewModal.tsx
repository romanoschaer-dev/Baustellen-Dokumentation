import React from 'react';
import { Download, X } from 'lucide-react';
import { Baustelle, SpuelbohrProtocol } from '../types/protocol';
import { formatDateDE, formatNeigung, formatNumber, parseDecimal, stripDegree } from '../utils/calculations';
import { GhelmaLogo } from './GhelmaLogo';

interface SpuelbohrPreviewModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  protocol: SpuelbohrProtocol;
  onClose: () => void;
  onDownload: () => void;
}

export const SpuelbohrPreviewModal: React.FC<SpuelbohrPreviewModalProps> = ({
  isOpen,
  baustelle,
  protocol,
  onClose,
  onDownload,
}) => {
  if (!isOpen) return null;

  const signatureImg =
    baustelle.bohrmeisterUnterschrift || protocol.header.bohrmeisterUnterschrift;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sb-preview-title"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="sb-preview-title" className="text-base font-semibold text-slate-900">
              PDF-Vorschau (A4 Querformat)
            </h2>
            <p className="text-xs text-slate-500">
              Protokoll Spülbohren Nr. {protocol.nummer} · {baustelle.projekt} · KTR {baustelle.ktr}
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
          <div className="mx-auto bg-white border border-slate-300 shadow-sm p-5 min-w-[1040px] max-w-[1140px] text-slate-950">
            {/* Top Logo & Ausführung/Bauführung */}
            <div className="flex items-start justify-between pb-2.5 border-b border-dotted border-slate-400">
              <GhelmaLogo size="sm" />
              <div className="text-right text-[11px] leading-tight">
                <div>Ausführung</div>
                <div>Bauführung</div>
              </div>
            </div>

            {/* Grey Title Band */}
            <div className="my-1.5 px-2 py-1.5 bg-[#d9d9d9] flex items-start justify-between border-b border-dotted border-slate-400">
              <div>
                <div className="text-sm font-bold leading-tight">Protokoll Spülbohren</div>
                <div className="text-[11px] text-slate-800">
                  {protocol.header.firma || baustelle.firma || 'Ghelma AG Spezialtiefbau'}
                </div>
              </div>
              <div className="text-[10px] text-slate-800">Ausgabe Februar 2024</div>
            </div>

            {/* 3x3 Header */}
            <div className="grid grid-cols-3 border border-slate-800 text-[10px] mb-2.5">
              <div className="p-1 space-y-0.5">
                <div className="flex">
                  <span className="w-20 font-bold">Projekt</span>
                  <span className="flex-1 bg-[#fef9db] px-1 truncate">{baustelle.projekt}</span>
                </div>
                <div className="flex">
                  <span className="w-20 font-bold">KTR</span>
                  <span className="flex-1 px-1 font-mono">{baustelle.ktr}</span>
                </div>
                <div className="flex">
                  <span className="w-20 font-bold">Bauteil</span>
                  <span className="flex-1 bg-[#ebf1de] px-1">{protocol.header.bauteil}</span>
                </div>
              </div>

              <div className="p-1 space-y-0.5">
                <div className="flex">
                  <span className="w-28 font-bold">Bohrgerät</span>
                  <span className="flex-1 bg-[#ebf1de] px-1">{protocol.header.bohrgeraet}</span>
                </div>
                <div className="flex">
                  <span className="w-28 font-bold">Injektionspumpe</span>
                  <span className="flex-1 bg-[#ebf1de] px-1">{protocol.header.injektionspumpe}</span>
                </div>
                <div className="flex">
                  <span className="w-28 font-bold">Bohrmeister</span>
                  <span className="flex-1 bg-[#ebf1de] px-1">{protocol.header.bohrmeister}</span>
                </div>
              </div>

              <div className="p-1 space-y-0.5">
                <div className="flex">
                  <span className="w-24 font-bold">Bohr Ø</span>
                  <span className="flex-1 bg-[#fef9db] px-1 font-mono">
                    {protocol.header.bohrDurchmesser}
                  </span>
                </div>
                <div className="flex h-[15px]" />
                <div className="flex">
                  <span className="w-24 font-bold">Bohrzweck</span>
                  <span className="flex-1 bg-[#fef9db] px-1">{protocol.header.bohrzweck}</span>
                </div>
              </div>
            </div>

            {/* Main 4-Block Table */}
            <table className="w-full border-collapse border border-slate-800 text-[9px] mb-3">
              <thead>
                <tr className="bg-[#cdcdcd] border-b border-slate-800 font-bold text-[10px]">
                  <th colSpan={7} className="py-1 border-r border-slate-800">
                    Bohrung
                  </th>
                  <th colSpan={4} className="py-1 border-r border-slate-800">
                    Injektion
                  </th>
                  <th className="py-1">Einbauten</th>
                </tr>
                <tr className="border-b border-slate-800 font-normal">
                  <th className="w-16 py-1 px-1 border-r border-dotted border-slate-500">
                    Datum
                  </th>
                  <th className="w-12 py-1 px-1 border-r border-dotted border-slate-500">
                    Anker Nr.
                  </th>
                  <th className="w-14 py-1 px-1 border-r border-dotted border-slate-500 leading-tight">
                    β= Neigung zum Horizont
                  </th>
                  <th className="w-24 py-1 px-1 border-r border-dotted border-slate-500 leading-tight">
                    Bohrtiefe verrohrt / unverrohrt bezeichnen
                  </th>
                  <th className="w-20 py-1 px-1 border-r border-dotted border-slate-500 leading-tight">
                    Bohrtiefe in m<br />von - bis
                  </th>
                  <th className="py-1 px-1 border-r border-dotted border-slate-500 leading-tight">
                    Beschreibung des Baugrunds mit Angaben über Bohrhindernisse, Hohlräume, Grundwasser und Wassereintritte
                  </th>
                  <th className="w-16 py-1 px-1 border-r border-slate-800 leading-tight">
                    Gruppen h Bohrhindernis
                  </th>
                  <th colSpan={4} className="p-0 border-r border-slate-800">
                    <div className="text-left px-1.5 py-0.5 border-b border-dotted border-slate-500">
                      Injektionsgut:{' '}
                      <span className="font-bold">{protocol.header.injektionsgutTyp}</span>
                    </div>
                    <div className="grid grid-cols-4 text-[8.5px]">
                      <span className="py-0.5 border-r border-dotted border-slate-400">Datum</span>
                      <span className="py-0.5 border-r border-dotted border-slate-400">Menge in kg</span>
                      <span className="py-0.5 border-r border-dotted border-slate-400">Druck</span>
                      <span className="py-0.5">Gruppen h</span>
                    </div>
                  </th>
                  <th className="w-36 py-1 px-1 leading-tight">
                    Nachinjektionsschläuche / Gewebesack
                  </th>
                </tr>
              </thead>

              <tbody>
                {protocol.blocks.map((block) => (
                  <React.Fragment key={block.pos}>
                    {[0, 1, 2, 3, 4].map((rIdx) => {
                      const gr = block.bohrRows[rIdx];
                      const inj = block.injektionRows[rIdx];
                      const isLastRow = rIdx === 4;

                      return (
                        <tr
                          key={`${block.pos}-${rIdx}`}
                          className={`h-[19px] ${
                            isLastRow
                              ? 'border-b border-slate-800'
                              : 'border-b border-dotted border-slate-400'
                          }`}
                        >
                          {/* Col 1..3: Datum / Anker Nr. / Neigung (rows 0..1) + Ankerlänge (rows 2..3) */}
                          {rIdx === 0 && (
                            <>
                              <td
                                rowSpan={2}
                                className="text-center font-mono border-r border-dotted border-slate-400 border-b border-dotted"
                              >
                                {formatDateDE(block.datum)}
                              </td>
                              <td
                                rowSpan={2}
                                className="text-center font-mono font-bold border-r border-dotted border-slate-400 border-b border-dotted"
                              >
                                {block.ankerNr}
                              </td>
                              <td
                                rowSpan={2}
                                className="text-center font-mono border-r border-dotted border-slate-400 border-b border-dotted"
                              >
                                {stripDegree(block.neigung) ? formatNeigung(block.neigung) : ''}
                              </td>
                              <td
                                rowSpan={2}
                                className="px-1 border-r border-dotted border-slate-400 border-b border-dotted"
                              >
                                <div className="flex justify-between">
                                  <span>verrohrt</span>
                                  <span className="font-mono">
                                    {block.verrohrtM ? `${formatNumber(parseDecimal(block.verrohrtM))} m` : 'm'}
                                  </span>
                                </div>
                              </td>
                            </>
                          )}

                          {rIdx === 2 && (
                            <>
                              <td
                                colSpan={3}
                                rowSpan={2}
                                className="px-1.5 bg-[#ededed] border-r border-dotted border-slate-400 border-b border-dotted font-bold"
                              >
                                <div className="flex justify-between items-center">
                                  <span>Ankerlänge=</span>
                                  <span className="font-mono">
                                    {block.ankerlaenge ? `${formatNumber(parseDecimal(block.ankerlaenge))} m` : 'm'}
                                  </span>
                                </div>
                              </td>
                              <td
                                rowSpan={2}
                                className="px-1 border-r border-dotted border-slate-400 border-b border-dotted"
                              >
                                <div className="flex justify-between">
                                  <span>unverrohrt</span>
                                  <span className="font-mono">
                                    {block.unverrohrtM ? `${formatNumber(parseDecimal(block.unverrohrtM))} m` : 'm'}
                                  </span>
                                </div>
                              </td>
                            </>
                          )}

                          {rIdx === 4 && (
                            <td
                              colSpan={4}
                              className="px-1.5 border-r border-dotted border-slate-400 whitespace-nowrap"
                            >
                              Spülmedium ={' '}
                              <span className={block.spuelmedium === 'Luft' ? 'font-bold underline' : ''}>
                                {block.spuelmedium === 'Luft' ? '●' : '○'} Luft
                              </span>{' '}
                              /{' '}
                              <span className={block.spuelmedium === 'Wasser' ? 'font-bold underline' : ''}>
                                {block.spuelmedium === 'Wasser' ? '●' : '○'} Wasser
                              </span>{' '}
                              /{' '}
                              <span className={block.spuelmedium === 'PU - Schaum' ? 'font-bold underline' : ''}>
                                {block.spuelmedium === 'PU - Schaum' ? '●' : '○'} PU - Schaum
                              </span>
                            </td>
                          )}

                          {/* Col 5: Bohrtiefe von - bis */}
                          <td className="px-1 text-center font-mono border-r border-dotted border-slate-400">
                            {gr.von || gr.bis ? `${gr.von || ''} - ${gr.bis || ''}` : '-'}
                          </td>

                          {/* Col 6: Beschreibung */}
                          <td className="px-1.5 border-r border-dotted border-slate-400 truncate max-w-[260px]">
                            {gr.beschreibung}
                          </td>

                          {/* Col 7: Gruppen h Bohrhindernis */}
                          <td className="px-1 text-center font-mono border-r border-slate-800">
                            {gr.gruppenH}
                          </td>

                          {/* Injektion 4 sub-columns */}
                          <td className="px-1 border-r border-dotted border-slate-400 w-24">
                            <div className="flex justify-between gap-1">
                              <span className="text-slate-600 text-[8px]">{inj.label}</span>
                              <span className="font-mono">{formatDateDE(inj.datum)}</span>
                            </div>
                          </td>
                          <td className="px-1 text-right font-mono border-r border-dotted border-slate-400 w-14">
                            {inj.mengeKg}
                          </td>
                          <td className="px-1 text-center font-mono border-r border-dotted border-slate-400 w-12">
                            {inj.druck}
                          </td>
                          <td className="px-1 text-center font-mono border-r border-slate-800 w-12">
                            {inj.gruppenH}
                          </td>

                          {/* Einbauten */}
                          <td className="px-1.5">
                            {rIdx === 0 && (
                              <span>{block.primaerSchlauch ? '☑' : '☐'} Primär - Injektionsschlauch</span>
                            )}
                            {rIdx === 1 && (
                              <span>
                                <strong className="font-mono mr-1">
                                  {block.nachinjektionsschlauchAnzahl || '\u00A0'}
                                </strong>
                                x Nachinjektionsschlauch
                              </span>
                            )}
                            {rIdx === 2 && (
                              <span>{block.ringleitung ? '☑' : '☐'} Ringleitung</span>
                            )}
                            {rIdx === 3 && (
                              <span>{block.mitGewebesack ? '☑' : '☐'} mit Gewebesack</span>
                            )}
                            {rIdx === 4 && (
                              <span className="font-bold">
                                Ankertyp= <span className="font-mono">{block.ankertyp}</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>

            {/* Bohrmeister Signature Only (No summary below) */}
            <div className="flex justify-end items-end text-[11px] pt-1">
              <div className="flex items-end gap-2 w-72">
                <span className="font-bold">Bohrmeister:</span>
                <span className="flex-1 border-b border-slate-700 pb-0.5 min-h-[28px] flex items-end">
                  {signatureImg ? (
                    <img
                      src={signatureImg}
                      alt="Unterschrift Bohrmeister"
                      className="h-7 w-auto max-w-[160px] object-contain"
                    />
                  ) : (
                    protocol.header.bohrmeister || '\u00A0'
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
