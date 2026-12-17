import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react';
import {
  Baustelle,
  SpuelbohrBlock,
  SpuelbohrProtocol,
  Spuelmedium,
} from '../types/protocol';
import {
  formatNumber,
  incrementAnchorNumber,
  isSpuelbohrBlockFilled,
  stripDegree,
} from '../utils/calculations';
import { createEmptySpuelbohrBlock } from '../utils/sparten';

interface SpuelbohrEditorProps {
  baustelle: Baustelle;
  protocol: SpuelbohrProtocol;
  onUpdate: (updater: (prev: SpuelbohrProtocol) => SpuelbohrProtocol) => void;
  onEditBaustelle: () => void;
  onShareBaustelle: () => void;
  onSyncHeaderToBaustelle: () => void;
  onOpenBillingSummary: () => void;
}

const SPUELMEDIEN: Array<{ key: Spuelmedium; label: string }> = [
  { key: 'Luft', label: 'Luft' },
  { key: 'Wasser', label: 'Wasser' },
  { key: 'PU - Schaum', label: 'PU - Schaum' },
];

export const SpuelbohrEditor: React.FC<SpuelbohrEditorProps> = ({
  baustelle,
  protocol,
  onUpdate,
  onEditBaustelle,
  onShareBaustelle,
  onSyncHeaderToBaustelle,
  onOpenBillingSummary,
}) => {
  const [expandedBlockPos, setExpandedBlockPos] = useState<number>(1);
  const blockRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const hasDiffFromBaustelle =
    protocol.header.bohrgeraet !== baustelle.bohrgeraet ||
    protocol.header.injektionspumpe !== baustelle.injektionspumpe ||
    protocol.header.bohrmeister !== baustelle.bohrmeister ||
    protocol.header.bohrDurchmesser !== baustelle.bohrkroneDurchmesser ||
    protocol.header.bohrzweck !== baustelle.bohrzweck;

  const toggleBlock = (pos: number) => {
    setExpandedBlockPos((prev) => {
      const next = prev === pos ? 0 : pos;
      if (next > 0) {
        window.setTimeout(() => {
          blockRefs.current[next]?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 50);
      }
      return next;
    });
  };

  const updateHeader = (
    key: keyof SpuelbohrProtocol['header'],
    value: string
  ) => {
    onUpdate((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        [key]: value,
      },
    }));
  };

  const updateBlock = (
    pos: number,
    updater: (b: SpuelbohrBlock) => SpuelbohrBlock
  ) => {
    onUpdate((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.pos === pos ? updater(b) : b)),
    }));
  };

  const handleCopyFromPreviousBlock = (targetPos: number) => {
    if (targetPos <= 1) return;
    const prevBlock = protocol.blocks.find((b) => b.pos === targetPos - 1);
    if (!prevBlock) return;
    updateBlock(targetPos, (curr) => ({
      ...curr,
      datum: curr.datum || prevBlock.datum,
      ankerNr:
        curr.ankerNr.trim() !== ''
          ? curr.ankerNr
          : prevBlock.ankerNr.trim()
          ? incrementAnchorNumber(prevBlock.ankerNr, 1)
          : '',
      neigung: prevBlock.neigung,
      ankerlaenge: prevBlock.ankerlaenge,
      verrohrtM: prevBlock.verrohrtM,
      unverrohrtM: prevBlock.unverrohrtM,
      spuelmedium: prevBlock.spuelmedium,
      primaerSchlauch: prevBlock.primaerSchlauch,
      nachinjektionsschlauchAnzahl: prevBlock.nachinjektionsschlauchAnzahl,
      ringleitung: prevBlock.ringleitung,
      mitGewebesack: prevBlock.mitGewebesack,
      ankertyp: prevBlock.ankertyp,
    }));
  };

  const handleClearBlock = (pos: number) => {
    updateBlock(pos, () => createEmptySpuelbohrBlock(pos));
  };

  return (
    <div className="space-y-5">
      {/* Header Metadata Card */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
              Protokoll Spülbohren Nr. {protocol.nummer}
            </h2>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <input
              type="text"
              value={protocol.header.firma}
              onChange={(e) => updateHeader('firma', e.target.value)}
              aria-label="Unternehmen"
              className="text-xs text-slate-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-700 focus:outline-none px-1 py-0.5 min-w-[140px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBillingSummary}
              className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-blue-800 hover:text-blue-950 transition-colors whitespace-nowrap"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Abrechnungs-Zusammenfassung
            </button>
            {hasDiffFromBaustelle && (
              <button
                type="button"
                onClick={onSyncHeaderToBaustelle}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-emerald-700 hover:text-emerald-900 transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Als Standard speichern
              </button>
            )}
            <button
              type="button"
              onClick={onShareBaustelle}
              className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-slate-600 hover:text-blue-800 transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Senden
            </button>
            <button
              type="button"
              onClick={onEditBaustelle}
              className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              Baustelle
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Col 1 */}
          <div className="divide-y divide-slate-100">
            <div className="flex items-center gap-2 px-4 py-2.5">
              <span className="w-24 text-xs font-medium text-slate-500 shrink-0">
                Projekt
              </span>
              <span className="text-sm font-semibold text-slate-900 truncate">
                {baustelle.projekt}
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5">
              <span className="w-24 text-xs font-medium text-slate-500 shrink-0">
                KTR
              </span>
              <span className="text-sm font-mono tabular-nums font-medium text-slate-900">
                {baustelle.ktr}
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-24 text-xs font-medium text-slate-500 shrink-0">
                Bauteil
              </label>
              <input
                type="text"
                value={protocol.header.bauteil}
                onChange={(e) => updateHeader('bauteil', e.target.value)}
                placeholder="z.B. Baugrube Süd"
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {/* Col 2 */}
          <div className="divide-y divide-slate-100">
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Bohrgerät
              </label>
              <input
                type="text"
                value={protocol.header.bohrgeraet}
                onChange={(e) => updateHeader('bohrgeraet', e.target.value)}
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Injektionspumpe
              </label>
              <input
                type="text"
                value={protocol.header.injektionspumpe}
                onChange={(e) => updateHeader('injektionspumpe', e.target.value)}
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Bohrmeister
              </label>
              <input
                type="text"
                value={protocol.header.bohrmeister}
                onChange={(e) => updateHeader('bohrmeister', e.target.value)}
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {/* Col 3 */}
          <div className="divide-y divide-slate-100">
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Bohr Ø
              </label>
              <input
                type="text"
                value={protocol.header.bohrDurchmesser}
                onChange={(e) => updateHeader('bohrDurchmesser', e.target.value)}
                placeholder="z.B. 114mm"
                className="w-full h-9 md:h-8 px-2.5 text-sm font-mono text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Bohrzweck
              </label>
              <input
                type="text"
                value={protocol.header.bohrzweck}
                onChange={(e) => updateHeader('bohrzweck', e.target.value)}
                placeholder="z.B. Mikropfahl oder Anker"
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
            <div className="flex items-center gap-2 px-4 py-2">
              <label className="w-28 text-xs font-medium text-slate-500 shrink-0">
                Injektionsgut
              </label>
              <input
                type="text"
                value={protocol.header.injektionsgutTyp}
                onChange={(e) => updateHeader('injektionsgutTyp', e.target.value)}
                placeholder="z.B. Kümix / Zementsuspension"
                className="w-full h-9 md:h-8 px-2.5 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Anker Blocks */}
      <div className="space-y-3">
        {protocol.blocks.map((block) => {
          const isOpen = expandedBlockPos === block.pos;
          const filled = isSpuelbohrBlockFilled(block);
          const injSumKg = block.injektionRows.reduce(
            (sum, r) => sum + (parseFloat(r.mengeKg.replace(',', '.')) || 0),
            0
          );

          return (
            <div
              key={block.pos}
              ref={(el) => {
                blockRefs.current[block.pos] = el;
              }}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
            >
              {/* Block Accordion Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => toggleBlock(block.pos)}
                  className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    Ankerblock {block.pos} / 4
                  </span>
                  {filled && (
                    <span className="text-xs text-slate-600 font-mono truncate">
                      {block.ankerNr ? `Nr. ${block.ankerNr}` : 'Ohne Nr.'}
                      {block.ankerlaenge ? ` · ${block.ankerlaenge} m` : ''}
                      {block.ankertyp ? ` · ${block.ankertyp}` : ''}
                      {injSumKg > 0 ? ` · ${formatNumber(injSumKg)} kg` : ''}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {block.pos > 1 && (
                    <button
                      type="button"
                      onClick={() => handleCopyFromPreviousBlock(block.pos)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-800 bg-white border border-slate-300 rounded hover:bg-blue-50 transition-colors"
                    >
                      <Copy className="w-3 h-3" />
                      Aus Block {block.pos - 1} übernehmen
                    </button>
                  )}
                  {filled && (
                    <button
                      type="button"
                      onClick={() => handleClearBlock(block.pos)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 hover:text-red-700 bg-white border border-slate-300 rounded transition-colors"
                      title="Block leeren"
                    >
                      <Trash2 className="w-3 h-3" />
                      Leeren
                    </button>
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="p-4 space-y-5">
                  {/* Bohrung Basisdaten */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Datum
                      </label>
                      <input
                        type="date"
                        value={block.datum}
                        onChange={(e) =>
                          updateBlock(block.pos, (b) => ({
                            ...b,
                            datum: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Anker Nr.
                      </label>
                      <input
                        type="text"
                        value={block.ankerNr}
                        onChange={(e) =>
                          updateBlock(block.pos, (b) => ({
                            ...b,
                            ankerNr: e.target.value,
                          }))
                        }
                        placeholder="z.B. A-01"
                        className="w-full h-10 px-2.5 text-sm font-mono font-semibold bg-white border border-slate-300 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        β= Neigung zum Horizont
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={stripDegree(block.neigung)}
                          onChange={(e) =>
                            updateBlock(block.pos, (b) => ({
                              ...b,
                              neigung: stripDegree(e.target.value),
                            }))
                          }
                          placeholder="45"
                          className="w-full h-10 pl-2.5 pr-7 text-sm font-mono bg-white border border-slate-300 rounded-md"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 pointer-events-none">
                          °
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Ankerlänge (m)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={block.ankerlaenge}
                        onChange={(e) =>
                          updateBlock(block.pos, (b) => ({
                            ...b,
                            ankerlaenge: e.target.value,
                          }))
                        }
                        placeholder="m"
                        className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        verrohrt (m)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={block.verrohrtM}
                        onChange={(e) =>
                          updateBlock(block.pos, (b) => ({
                            ...b,
                            verrohrtM: e.target.value,
                          }))
                        }
                        placeholder="m"
                        className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        unverrohrt (m)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={block.unverrohrtM}
                        onChange={(e) =>
                          updateBlock(block.pos, (b) => ({
                            ...b,
                            unverrohrtM: e.target.value,
                          }))
                        }
                        placeholder="m"
                        className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>

                  {/* Spülmedium */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="text-xs font-semibold text-slate-700">
                      Spülmedium =
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {SPUELMEDIEN.map((opt) => {
                        const active = block.spuelmedium === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                spuelmedium: active ? '' : opt.key,
                              }))
                            }
                            className={`h-9 px-3 text-xs font-medium rounded-md border transition-colors ${
                              active
                                ? 'bg-blue-800 text-white border-blue-800'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bohrtiefe & Baugrund (5 Zeilen) */}
                  <div className="border border-slate-200 rounded-md overflow-hidden">
                    <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-800">
                      Bohrung: Bohrtiefe in m (von – bis), Baugrundbeschreibung & Bohrhindernis
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs min-w-[680px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <th className="py-1.5 px-2 w-24 text-center">von (m)</th>
                            <th className="py-1.5 px-2 w-24 text-center">bis (m)</th>
                            <th className="py-1.5 px-2 text-left">
                              Beschreibung des Baugrunds (Bohrhindernisse, Hohlräume, Grundwasser)
                            </th>
                            <th className="py-1.5 px-2 w-28 text-center">
                              Gruppen h Bohrhindernis
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {block.bohrRows.map((gr, rIdx) => (
                            <tr key={rIdx}>
                              <td className="p-1">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={gr.von}
                                  onChange={(e) =>
                                    updateBlock(block.pos, (b) => ({
                                      ...b,
                                      bohrRows: b.bohrRows.map((row, idx) =>
                                        idx === rIdx
                                          ? { ...row, von: e.target.value }
                                          : row
                                      ),
                                    }))
                                  }
                                  placeholder="0.0"
                                  className="w-full h-9 px-2 text-xs font-mono text-center bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={gr.bis}
                                  onChange={(e) =>
                                    updateBlock(block.pos, (b) => ({
                                      ...b,
                                      bohrRows: b.bohrRows.map((row, idx) =>
                                        idx === rIdx
                                          ? { ...row, bis: e.target.value }
                                          : row
                                      ),
                                    }))
                                  }
                                  placeholder="0.0"
                                  className="w-full h-9 px-2 text-xs font-mono text-center bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="text"
                                  value={gr.beschreibung}
                                  onChange={(e) =>
                                    updateBlock(block.pos, (b) => ({
                                      ...b,
                                      bohrRows: b.bohrRows.map((row, idx) =>
                                        idx === rIdx
                                          ? { ...row, beschreibung: e.target.value }
                                          : row
                                      ),
                                    }))
                                  }
                                  placeholder="Baugrund / Wasser / Hindernis..."
                                  className="w-full h-9 px-2 text-xs bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={gr.gruppenH}
                                  onChange={(e) =>
                                    updateBlock(block.pos, (b) => ({
                                      ...b,
                                      bohrRows: b.bohrRows.map((row, idx) =>
                                        idx === rIdx
                                          ? { ...row, gruppenH: e.target.value }
                                          : row
                                      ),
                                    }))
                                  }
                                  placeholder="h"
                                  className="w-full h-9 px-2 text-xs font-mono text-center bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Injektion & Einbauten side by side */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Injektion */}
                    <div className="lg:col-span-7 border border-slate-200 rounded-md overflow-hidden">
                      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-800">
                        Injektion ({protocol.header.injektionsgutTyp || 'Injektionsgut'})
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-xs min-w-[440px]">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <th className="py-1.5 px-2 text-left w-28">Stufe</th>
                              <th className="py-1.5 px-2 text-center w-32">Datum</th>
                              <th className="py-1.5 px-2 text-center">Menge in kg</th>
                              <th className="py-1.5 px-2 text-center">Druck</th>
                              <th className="py-1.5 px-2 text-center">Gruppen h</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {block.injektionRows.map((inj, rIdx) => (
                              <tr key={inj.label}>
                                <td className="px-2 py-1 text-xs font-medium text-slate-700">
                                  {inj.label}
                                </td>
                                <td className="p-1">
                                  <input
                                    type="date"
                                    value={inj.datum}
                                    onChange={(e) =>
                                      updateBlock(block.pos, (b) => ({
                                        ...b,
                                        injektionRows: b.injektionRows.map((row, idx) =>
                                          idx === rIdx
                                            ? { ...row, datum: e.target.value }
                                            : row
                                        ),
                                      }))
                                    }
                                    className="w-full h-9 px-1.5 text-xs font-mono bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                  />
                                </td>
                                <td className="p-1">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={inj.mengeKg}
                                    onChange={(e) =>
                                      updateBlock(block.pos, (b) => ({
                                        ...b,
                                        injektionRows: b.injektionRows.map((row, idx) =>
                                          idx === rIdx
                                            ? { ...row, mengeKg: e.target.value }
                                            : row
                                        ),
                                      }))
                                    }
                                    placeholder="kg"
                                    className="w-full h-9 px-2 text-xs font-mono text-right bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                  />
                                </td>
                                <td className="p-1">
                                  <input
                                    type="text"
                                    value={inj.druck}
                                    onChange={(e) =>
                                      updateBlock(block.pos, (b) => ({
                                        ...b,
                                        injektionRows: b.injektionRows.map((row, idx) =>
                                          idx === rIdx
                                            ? { ...row, druck: e.target.value }
                                            : row
                                        ),
                                      }))
                                    }
                                    placeholder="bar"
                                    className="w-full h-9 px-2 text-xs font-mono text-center bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                  />
                                </td>
                                <td className="p-1">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={inj.gruppenH}
                                    onChange={(e) =>
                                      updateBlock(block.pos, (b) => ({
                                        ...b,
                                        injektionRows: b.injektionRows.map((row, idx) =>
                                          idx === rIdx
                                            ? { ...row, gruppenH: e.target.value }
                                            : row
                                        ),
                                      }))
                                    }
                                    placeholder="h"
                                    className="w-full h-9 px-2 text-xs font-mono text-center bg-slate-50/50 focus:bg-white border border-slate-200 rounded"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Einbauten */}
                    <div className="lg:col-span-5 border border-slate-200 rounded-md overflow-hidden flex flex-col">
                      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-800">
                        Einbauten (Nachinjektionsschläuche / Gewebesack)
                      </div>
                      <div className="p-3.5 space-y-3 text-xs flex-1">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={block.primaerSchlauch}
                            onChange={(e) =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                primaerSchlauch: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-800"
                          />
                          <span className="font-medium text-slate-800">
                            Primär - Injektionsschlauch
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={block.nachinjektionsschlauchAnzahl}
                            onChange={(e) =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                nachinjektionsschlauchAnzahl: e.target.value,
                              }))
                            }
                            placeholder="0"
                            aria-label="Anzahl Nachinjektionsschläuche"
                            className="w-16 h-9 px-2 text-xs font-mono text-center bg-white border border-slate-300 rounded"
                          />
                          <span className="font-medium text-slate-800">
                            x Nachinjektionsschlauch
                          </span>
                        </div>

                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={block.ringleitung}
                            onChange={(e) =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                ringleitung: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-800"
                          />
                          <span className="font-medium text-slate-800">
                            Ringleitung
                          </span>
                        </label>

                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={block.mitGewebesack}
                            onChange={(e) =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                mitGewebesack: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-800"
                          />
                          <span className="font-medium text-slate-800">
                            mit Gewebesack
                          </span>
                        </label>

                        <div className="pt-1">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Ankertyp=
                          </label>
                          <input
                            type="text"
                            value={block.ankertyp}
                            onChange={(e) =>
                              updateBlock(block.pos, (b) => ({
                                ...b,
                                ankertyp: e.target.value,
                              }))
                            }
                            placeholder="z.B. GEWI 32 / R51"
                            className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
