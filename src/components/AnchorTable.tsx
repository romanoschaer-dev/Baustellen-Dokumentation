import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Calendar,
  ListOrdered,
  Plus,
  Minus,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  ChevronRight,
} from 'lucide-react';
import { AnchorRow, GroundRange } from '../types/protocol';
import {
  formatDateDE,
  formatNeigung,
  formatNumber,
  getRangesTotal,
  getRowGroundSum,
  hasAnyRangeInput,
  hasInvalidRange,
  incrementAnchorNumber,
  isRowFilled,
  parseDecimal,
  stripDegree,
} from '../utils/calculations';

interface AnchorTableProps {
  protocolId: string;
  rows: AnchorRow[];
  onChangeRow: (pos: number, key: keyof AnchorRow, value: string) => void;
  onChangeRanges: (
    pos: number,
    key: 'bloeckeRanges' | 'betonRanges',
    ranges: GroundRange[]
  ) => void;
  onFillMissingFromAbove: (pos: number) => void;
  onCopyToAllExceptDateAndNr: (sourcePos: number, onlyEmpty: boolean) => void;
  onCopyDateToAll: (sourcePos: number, onlyEmpty: boolean) => void;
  onFillConsecutiveNumbers: (sourcePos: number) => void;
  onClearRow: (pos: number) => void;
  canUndoBulk: boolean;
  onUndoBulk: () => void;
}

interface RangeCellEditorProps {
  pos: number;
  label: string;
  ranges: GroundRange[];
  placeholderRanges?: GroundRange[];
  mobileSize?: boolean;
  onChange: (ranges: GroundRange[]) => void;
}

const RangeCellEditor: React.FC<RangeCellEditorProps> = ({
  pos,
  label,
  ranges,
  placeholderRanges,
  mobileSize = false,
  onChange,
}) => {
  const total = getRangesTotal(ranges);
  const invalid = hasInvalidRange(ranges);

  const updateRange = (idx: number, field: 'von' | 'bis', val: string) => {
    const next = ranges.map((r, i) => (i === idx ? { ...r, [field]: val } : r));
    onChange(next);
  };

  const addRange = () => {
    onChange([...ranges, { von: '', bis: '' }]);
  };

  const removeRange = (idx: number) => {
    if (ranges.length <= 1) {
      onChange([{ von: '', bis: '' }]);
      return;
    }
    onChange(ranges.filter((_, i) => i !== idx));
  };

  const inputHeight = mobileSize ? 'h-11 text-sm flex-1 min-w-0' : 'h-8 w-12 text-xs';
  const btnSize = mobileSize ? 'w-10 h-11' : 'w-6 h-8';

  return (
    <div className="space-y-1.5">
      {ranges.map((range, idx) => {
        const phVon = placeholderRanges?.[idx]?.von?.trim() || 'von';
        const phBis = placeholderRanges?.[idx]?.bis?.trim() || 'bis';

        return (
          <div key={idx} className="flex items-center gap-1">
            <input
              type="text"
              inputMode="decimal"
              value={range.von}
              onChange={(e) => updateRange(idx, 'von', e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  range.von.trim() === '' &&
                  placeholderRanges?.[idx]?.von?.trim()
                ) {
                  e.preventDefault();
                  updateRange(idx, 'von', placeholderRanges[idx].von);
                }
              }}
              placeholder={phVon}
              aria-label={`Anker ${pos} ${label} Bereich ${idx + 1} von Meter`}
              className={`${inputHeight} px-1.5 font-mono tabular-nums text-right bg-white/80 border rounded focus:bg-white focus:outline-none focus:border-blue-700 text-slate-900 placeholder:text-slate-400 ${
                invalid ? 'border-amber-400' : 'border-slate-200 hover:border-slate-300'
              }`}
            />
            <span className="text-slate-400 text-xs select-none">–</span>
            <input
              type="text"
              inputMode="decimal"
              value={range.bis}
              onChange={(e) => updateRange(idx, 'bis', e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  range.bis.trim() === '' &&
                  placeholderRanges?.[idx]?.bis?.trim()
                ) {
                  e.preventDefault();
                  updateRange(idx, 'bis', placeholderRanges[idx].bis);
                }
              }}
              placeholder={phBis}
              aria-label={`Anker ${pos} ${label} Bereich ${idx + 1} bis Meter`}
              className={`${inputHeight} px-1.5 font-mono tabular-nums text-right bg-white/80 border rounded focus:bg-white focus:outline-none focus:border-blue-700 text-slate-900 placeholder:text-slate-400 ${
                invalid ? 'border-amber-400' : 'border-slate-200 hover:border-slate-300'
              }`}
            />
            {idx === 0 ? (
              <button
                type="button"
                onClick={addRange}
                title={`Weiteren ${label}-Bereich hinzufügen`}
                aria-label={`Weiteren ${label}-Bereich für Anker ${pos} hinzufügen`}
                className={`${btnSize} flex items-center justify-center text-slate-500 hover:text-blue-800 border border-transparent hover:border-slate-200 rounded transition-colors shrink-0`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => removeRange(idx)}
                title="Bereich entfernen"
                aria-label={`Bereich ${idx + 1} entfernen`}
                className={`${btnSize} flex items-center justify-center text-slate-500 hover:text-red-700 border border-transparent hover:border-slate-200 rounded transition-colors shrink-0`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
      {total > 0 && (
        <div
          className={`text-[11px] font-mono tabular-nums text-slate-600 text-right ${
            mobileSize ? 'pr-11' : 'pr-6'
          }`}
        >
          = {formatNumber(total)} m
        </div>
      )}
    </div>
  );
};

function canSuggestFromAbove(row: AnchorRow, aboveRow: AnchorRow | null): boolean {
  if (!aboveRow) return false;
  return Boolean(
    (row.datum.trim() === '' && aboveRow.datum.trim() !== '') ||
      (row.nr.trim() === '' && aboveRow.nr.trim() !== '') ||
      (stripDegree(row.neigung) === '' && stripDegree(aboveRow.neigung) !== '') ||
      (row.totaleLaenge.trim() === '' && aboveRow.totaleLaenge.trim() !== '') ||
      (row.freieLaenge.trim() === '' && aboveRow.freieLaenge.trim() !== '') ||
      (row.lockergestein.trim() === '' && aboveRow.lockergestein.trim() !== '') ||
      (row.fels.trim() === '' && aboveRow.fels.trim() !== '') ||
      (!hasAnyRangeInput(row.bloeckeRanges) && hasAnyRangeInput(aboveRow.bloeckeRanges)) ||
      (!hasAnyRangeInput(row.betonRanges) && hasAnyRangeInput(aboveRow.betonRanges)) ||
      (row.gruppenstunden.trim() === '' && aboveRow.gruppenstunden.trim() !== '') ||
      (row.kuemix.trim() === '' && aboveRow.kuemix.trim() !== '')
  );
}

function buildSuggestionPreview(aboveRow: AnchorRow): string {
  const parts: string[] = [];
  if (aboveRow.nr.trim()) {
    parts.push(`Nr. ${incrementAnchorNumber(aboveRow.nr, 1)}`);
  }
  if (aboveRow.datum.trim()) {
    parts.push(formatDateDE(aboveRow.datum));
  }
  if (stripDegree(aboveRow.neigung)) {
    parts.push(formatNeigung(aboveRow.neigung));
  }
  if (aboveRow.totaleLaenge.trim()) {
    parts.push(`${aboveRow.totaleLaenge} m`);
  }
  if (aboveRow.kuemix.trim()) {
    parts.push(`${aboveRow.kuemix} kg Kümix`);
  }
  return parts.join(' · ');
}

export const AnchorTable: React.FC<AnchorTableProps> = ({
  protocolId,
  rows,
  onChangeRow,
  onChangeRanges,
  onFillMissingFromAbove,
  onCopyToAllExceptDateAndNr,
  onCopyDateToAll,
  onFillConsecutiveNumbers,
  onClearRow,
  canUndoBulk,
  onUndoBulk,
}) => {
  const [selectedSourcePos, setSelectedSourcePos] = useState<number>(1);
  const [onlyEmptyTarget, setOnlyEmptyTarget] = useState<boolean>(false);
  const [expandedMobilePos, setExpandedMobilePos] = useState<number | null>(() => {
    const firstEmpty = rows.find((r) => !isRowFilled(r));
    return firstEmpty ? firstEmpty.pos : 1;
  });
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    const firstEmpty = rows.find((r) => !isRowFilled(r));
    const initialPos = firstEmpty ? firstEmpty.pos : 1;
    setSelectedSourcePos(initialPos);
    setExpandedMobilePos(initialPos);
  }, [protocolId]);

  const openMobilePosition = (pos: number) => {
    setExpandedMobilePos(pos);
    setSelectedSourcePos(pos);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const el = cardRefs.current[pos];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    });
  };

  const filledCount = rows.filter(isRowFilled).length;
  const sourceRow = rows.find((r) => r.pos === selectedSourcePos) || rows[0];
  const sourceHasCopyableData = Boolean(
    stripDegree(sourceRow.neigung) ||
      parseDecimal(sourceRow.totaleLaenge) > 0 ||
      parseDecimal(sourceRow.freieLaenge) > 0 ||
      parseDecimal(sourceRow.lockergestein) > 0 ||
      parseDecimal(sourceRow.fels) > 0 ||
      hasAnyRangeInput(sourceRow.bloeckeRanges) ||
      hasAnyRangeInput(sourceRow.betonRanges) ||
      parseDecimal(sourceRow.kuemix) > 0
  );

  const hasAnyDate = Boolean(
    sourceRow.datum.trim() || rows.some((r) => r.datum.trim())
  );

  const activeRow = rows.find((r) => r.pos === selectedSourcePos) || rows[0];
  const activeAboveRow =
    selectedSourcePos > 1 ? rows[selectedSourcePos - 2] ?? null : null;
  const activeHasSuggestions = canSuggestFromAbove(activeRow, activeAboveRow);

  const acceptSingleSuggestion = (
    row: AnchorRow,
    aboveRow: AnchorRow | null,
    key: keyof AnchorRow
  ) => {
    if (!aboveRow) return;
    const current = String(row[key] ?? '').trim();
    if (current !== '') return;

    if (key === 'nr') {
      if (aboveRow.nr.trim()) {
        onChangeRow(row.pos, 'nr', incrementAnchorNumber(aboveRow.nr, 1));
      }
      return;
    }
    if (key === 'neigung') {
      const deg = stripDegree(aboveRow.neigung);
      if (deg) onChangeRow(row.pos, 'neigung', deg);
      return;
    }
    const upperVal = String(aboveRow[key] ?? '');
    if (upperVal.trim()) {
      onChangeRow(row.pos, key, upperVal);
    }
  };

  return (
    <section
      aria-label="Ankerprotokoll Einträge (16 Positionen)"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Table Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            Anker-Einträge (1–16)
          </h3>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
            {filledCount} / 16 erfasst
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <label htmlFor="source-pos-select" className="whitespace-nowrap">
              Vorlage:
            </label>
            <select
              id="source-pos-select"
              value={selectedSourcePos}
              onChange={(e) => setSelectedSourcePos(Number(e.target.value))}
              className="h-10 md:h-9 px-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
            >
              {rows.map((r) => (
                <option key={r.pos} value={r.pos}>
                  Pos. {r.pos}
                  {r.nr ? ` (Nr. ${r.nr})` : ''}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 min-h-[40px] md:min-h-[36px] text-xs text-slate-600 cursor-pointer select-none px-1.5">
            <input
              type="checkbox"
              checked={onlyEmptyTarget}
              onChange={(e) => setOnlyEmptyTarget(e.target.checked)}
              className="w-4 h-4 md:w-3.5 md:h-3.5 rounded border-slate-300 text-blue-800 focus:ring-blue-700"
            />
            <span className="whitespace-nowrap">Nur leere Zeilen</span>
          </label>

          <button
            type="button"
            disabled={!hasAnyDate}
            onClick={() => onCopyDateToAll(selectedSourcePos, onlyEmptyTarget)}
            className="inline-flex items-center gap-1.5 h-10 md:h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400 transition-colors whitespace-nowrap shrink-0"
            title="Übernimmt das Datum der Vorlage-Zeile (oder ersten Zeile mit Datum) für alle Anker."
          >
            <Calendar className="w-3.5 h-3.5" />
            Datum für alle
          </button>

          <button
            type="button"
            onClick={() => onFillConsecutiveNumbers(selectedSourcePos)}
            className="inline-flex items-center gap-1.5 h-10 md:h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            title="Nummeriert alle 16 Anker fortlaufend (beginnend bei Startwert von Pos. 1 oder Vorlage-Zeile, Standard 1–16)."
          >
            <ListOrdered className="w-3.5 h-3.5" />
            Nr. fortlaufend
          </button>

          <button
            type="button"
            disabled={!sourceHasCopyableData}
            onClick={() =>
              onCopyToAllExceptDateAndNr(selectedSourcePos, onlyEmptyTarget)
            }
            className="inline-flex items-center gap-1.5 h-10 md:h-9 px-3 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
            title="Übernimmt Neigung, Längen, Bodenbeschaffenheit, Gruppenstunden und Kümix von der gewählten Position — Datum und Nr. bleiben unverändert."
          >
            <Copy className="w-3.5 h-3.5" />
            Werte für alle (ohne Datum &amp; Nr.)
          </button>

          {canUndoBulk && (
            <button
              type="button"
              onClick={onUndoBulk}
              className="inline-flex items-center gap-1.5 h-10 md:h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Rückgängig
            </button>
          )}
        </div>
      </div>

      {/* Contextual Upper-Row Suggestion Banner (Desktop & Tablet) */}
      {activeAboveRow && activeHasSuggestions && (
        <div className="hidden md:flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-blue-50/70 border-b border-blue-100 text-xs">
          <div className="flex items-center gap-2 text-slate-700 min-w-0">
            <ArrowUpToLine className="w-3.5 h-3.5 text-blue-800 shrink-0" />
            <span className="font-medium text-slate-900 shrink-0">
              Vorschlag für Pos. {activeRow.pos} aus Pos. {activeAboveRow.pos}:
            </span>
            <span className="font-mono text-slate-600 truncate">
              {buildSuggestionPreview(activeAboveRow)}
            </span>
            <span className="text-slate-400 hidden xl:inline">
              (Tipp: Enter in leerem Feld übernimmt einzelnen Wert)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onFillMissingFromAbove(activeRow.pos)}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-blue-900 bg-white border border-blue-200 rounded-md hover:bg-blue-100/60 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
            Werte aus Pos. {activeAboveRow.pos} übernehmen
          </button>
        </div>
      )}

      {/* MOBILE VIEW: Touch-Friendly 16-Card Accordion (< md) */}
      <div className="md:hidden divide-y divide-slate-200">
        {rows.map((row) => {
          const filled = isRowFilled(row);
          const aboveRow = row.pos > 1 ? rows[row.pos - 2] ?? null : null;
          const hasSuggestions = canSuggestFromAbove(row, aboveRow);
          const isExpanded = expandedMobilePos === row.pos;
          const totalM = parseDecimal(row.totaleLaenge);
          const groundSum = getRowGroundSum(row);
          const hasMismatch =
            (totalM > 0 || groundSum > 0) && Math.abs(groundSum - totalM) > 0.01;
          const hasRangeErr =
            hasInvalidRange(row.bloeckeRanges) || hasInvalidRange(row.betonRanges);
          const suggestedNr =
            aboveRow && aboveRow.nr.trim()
              ? incrementAnchorNumber(aboveRow.nr, 1)
              : '';
          const bloeckeTotal = getRangesTotal(row.bloeckeRanges);
          const betonTotal = getRangesTotal(row.betonRanges);

          return (
            <div
              key={row.pos}
              ref={(el) => {
                cardRefs.current[row.pos] = el;
              }}
              className={`scroll-mt-16 ${isExpanded ? 'bg-blue-50/20' : 'bg-white'}`}
            >
              {/* Mobile Accordion Header */}
              <button
                type="button"
                onClick={() => {
                  if (isExpanded) {
                    setExpandedMobilePos(null);
                  } else {
                    openMobilePosition(row.pos);
                  }
                }}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-mono font-semibold text-slate-700 shrink-0">
                    {row.pos}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{row.nr.trim() ? `Anker Nr. ${row.nr}` : `Position ${row.pos}`}</span>
                      {!filled && (
                        <span className="text-xs font-normal text-slate-400">· Leer</span>
                      )}
                      {(hasMismatch || hasRangeErr) && (
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums truncate mt-0.5">
                      {filled ? (
                        <>
                          {row.datum ? formatDateDE(row.datum) : 'Kein Datum'}
                          {stripDegree(row.neigung) && ` · ${formatNeigung(row.neigung)}`}
                          {row.totaleLaenge && ` · ${row.totaleLaenge} m`}
                          {row.kuemix && ` · ${row.kuemix} kg`}
                        </>
                      ) : aboveRow && hasSuggestions ? (
                        <span className="text-blue-800 font-sans">
                          Vorschlag aus Pos. {aboveRow.pos} verfügbar
                        </span>
                      ) : (
                        <span className="font-sans">Antippen zum Ausfüllen</span>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                )}
              </button>

              {/* Mobile Accordion Body */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-slate-100">
                  {aboveRow && hasSuggestions && (
                    <button
                      type="button"
                      onClick={() => onFillMissingFromAbove(row.pos)}
                      className="w-full min-h-[44px] px-3 py-2 flex items-center justify-center gap-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                    >
                      <ArrowUpToLine className="w-4 h-4 shrink-0" />
                      <span>
                        Vorschlag aus Pos. {aboveRow.pos} übernehmen (
                        {buildSuggestionPreview(aboveRow)})
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    {/* Datum */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor={`mob-datum-${row.pos}`}
                          className="text-xs font-medium text-slate-700"
                        >
                          Datum
                        </label>
                        {row.datum.trim() === '' && aboveRow?.datum.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              onChangeRow(row.pos, 'datum', aboveRow.datum)
                            }
                            className="text-[11px] font-medium text-blue-800 hover:underline"
                          >
                            ↑ {formatDateDE(aboveRow.datum)}
                          </button>
                        )}
                      </div>
                      <input
                        id={`mob-datum-${row.pos}`}
                        type="date"
                        value={row.datum}
                        onChange={(e) => onChangeRow(row.pos, 'datum', e.target.value)}
                        className="w-full h-11 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Nr. */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor={`mob-nr-${row.pos}`}
                          className="text-xs font-medium text-slate-700"
                        >
                          Anker Nr.
                        </label>
                        {row.nr.trim() === '' && suggestedNr && (
                          <button
                            type="button"
                            onClick={() => onChangeRow(row.pos, 'nr', suggestedNr)}
                            className="text-[11px] font-mono font-medium text-blue-800 hover:underline"
                          >
                            ↑ {suggestedNr}
                          </button>
                        )}
                      </div>
                      <input
                        id={`mob-nr-${row.pos}`}
                        type="text"
                        value={row.nr}
                        onChange={(e) => onChangeRow(row.pos, 'nr', e.target.value)}
                        placeholder={suggestedNr || 'Nr.'}
                        className="w-full h-11 px-3 text-sm font-mono font-semibold bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Neigung with fixed ° */}
                    <div>
                      <label
                        htmlFor={`mob-neigung-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Neigung
                      </label>
                      <div className="relative flex items-center">
                        <input
                          id={`mob-neigung-${row.pos}`}
                          type="text"
                          inputMode="decimal"
                          value={stripDegree(row.neigung)}
                          onChange={(e) =>
                            onChangeRow(
                              row.pos,
                              'neigung',
                              stripDegree(e.target.value)
                            )
                          }
                          placeholder={
                            aboveRow && stripDegree(aboveRow.neigung)
                              ? stripDegree(aboveRow.neigung)
                              : '90'
                          }
                          className="w-full h-11 pl-3 pr-7 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute right-3 text-sm font-mono text-slate-500 pointer-events-none select-none"
                        >
                          °
                        </span>
                      </div>
                    </div>

                    {/* Totale Länge */}
                    <div>
                      <label
                        htmlFor={`mob-total-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Totale Länge (m)
                      </label>
                      <input
                        id={`mob-total-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.totaleLaenge}
                        onChange={(e) =>
                          onChangeRow(row.pos, 'totaleLaenge', e.target.value)
                        }
                        placeholder={aboveRow?.totaleLaenge || '0.0'}
                        className={`w-full h-11 px-3 text-sm font-mono tabular-nums text-right bg-white border rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 ${
                          hasMismatch
                            ? 'border-amber-400 text-amber-800 font-semibold'
                            : 'border-slate-300'
                        }`}
                      />
                    </div>

                    {/* Freie Länge */}
                    <div>
                      <label
                        htmlFor={`mob-freie-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Freie Länge (m)
                      </label>
                      <input
                        id={`mob-freie-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.freieLaenge}
                        onChange={(e) =>
                          onChangeRow(row.pos, 'freieLaenge', e.target.value)
                        }
                        placeholder={aboveRow?.freieLaenge || '0.0'}
                        className="w-full h-11 px-3 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Gruppenstunden */}
                    <div>
                      <label
                        htmlFor={`mob-std-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Gruppenstunden (h)
                      </label>
                      <input
                        id={`mob-std-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.gruppenstunden}
                        onChange={(e) =>
                          onChangeRow(row.pos, 'gruppenstunden', e.target.value)
                        }
                        placeholder={aboveRow?.gruppenstunden || '0'}
                        className="w-full h-11 px-3 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Lockergestein */}
                    <div>
                      <label
                        htmlFor={`mob-locker-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Lockergestein (m) <span className="font-mono text-slate-400">///</span>
                      </label>
                      <input
                        id={`mob-locker-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.lockergestein}
                        onChange={(e) =>
                          onChangeRow(row.pos, 'lockergestein', e.target.value)
                        }
                        placeholder={aboveRow?.lockergestein || '0'}
                        className="w-full h-11 px-3 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Fels */}
                    <div>
                      <label
                        htmlFor={`mob-fels-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Fels (m) <span className="font-mono text-slate-400">X</span>
                      </label>
                      <input
                        id={`mob-fels-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.fels}
                        onChange={(e) => onChangeRow(row.pos, 'fels', e.target.value)}
                        placeholder={aboveRow?.fels || '0'}
                        className="w-full h-11 px-3 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {/* Blöcke / Findlinge */}
                    <div className="col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-md">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-medium text-slate-700">
                          Blöcke / Findlinge (von–bis m){' '}
                          <span className="font-mono text-slate-400">0</span>
                        </span>
                        {bloeckeTotal > 0 && (
                          <span className="text-xs font-mono text-slate-600">
                            {formatNumber(bloeckeTotal)} m
                          </span>
                        )}
                      </div>
                      <RangeCellEditor
                        pos={row.pos}
                        label="Findling/Block"
                        ranges={row.bloeckeRanges}
                        placeholderRanges={aboveRow?.bloeckeRanges}
                        mobileSize
                        onChange={(next) =>
                          onChangeRanges(row.pos, 'bloeckeRanges', next)
                        }
                      />
                    </div>

                    {/* Beton */}
                    <div className="col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-md">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-medium text-slate-700">
                          Beton (von–bis m){' '}
                          <span className="font-mono text-slate-400">=</span>
                        </span>
                        {betonTotal > 0 && (
                          <span className="text-xs font-mono text-slate-600">
                            {formatNumber(betonTotal)} m
                          </span>
                        )}
                      </div>
                      <RangeCellEditor
                        pos={row.pos}
                        label="Beton"
                        ranges={row.betonRanges}
                        placeholderRanges={aboveRow?.betonRanges}
                        mobileSize
                        onChange={(next) =>
                          onChangeRanges(row.pos, 'betonRanges', next)
                        }
                      />
                    </div>

                    {/* Kümix */}
                    <div className="col-span-2">
                      <label
                        htmlFor={`mob-kuemix-${row.pos}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Injektionsgut / Kümix (kg)
                      </label>
                      <input
                        id={`mob-kuemix-${row.pos}`}
                        type="text"
                        inputMode="decimal"
                        value={row.kuemix}
                        onChange={(e) => onChangeRow(row.pos, 'kuemix', e.target.value)}
                        placeholder={aboveRow?.kuemix || '0'}
                        className="w-full h-11 px-3 text-sm font-mono tabular-nums font-semibold text-right bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                      />
                    </div>
                  </div>

                  {(hasMismatch || hasRangeErr) && (
                    <div className="flex items-start gap-2 p-2.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {hasRangeErr
                          ? 'Bitte gültigen Von–Bis Bereich angeben (Bis muss grösser als Von sein).'
                          : `Baugrund-Summe (${formatNumber(groundSum)} m) weicht von Totaler Länge (${formatNumber(totalM)} m) ab.`}
                      </span>
                    </div>
                  )}

                  {/* Mobile Card Action Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      {filled && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onCopyToAllExceptDateAndNr(row.pos, onlyEmptyTarget)
                            }
                            className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-blue-800 bg-white border border-slate-300 rounded-md hover:bg-blue-50 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Für alle
                          </button>
                          <button
                            type="button"
                            onClick={() => onClearRow(row.pos)}
                            className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-red-700 bg-white border border-slate-300 rounded-md hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Leeren
                          </button>
                        </>
                      )}
                    </div>

                    {row.pos < 16 && (
                      <button
                        type="button"
                        onClick={() => openMobilePosition(row.pos + 1)}
                        className="inline-flex items-center gap-1 h-10 px-3 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors ml-auto"
                      >
                        Nächster (Pos. {row.pos + 1})
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* DESKTOP VIEW: Scrollable 16-Row Data Grid (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[1220px]">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-2 text-center w-10 border-r border-slate-200">
                Pos.
              </th>
              <th className="py-2.5 px-2 w-[132px] border-r border-slate-200">
                Datum
              </th>
              <th className="py-2.5 px-2 w-[74px] border-r border-slate-200">
                Nr.
              </th>
              <th className="py-2.5 px-2 w-[78px] border-r border-slate-200">
                Neigung
              </th>
              <th className="py-2.5 px-2 w-[84px] text-right border-r border-slate-200">
                Totale Länge (m)
              </th>
              <th className="py-2.5 px-2 w-[84px] text-right border-r border-slate-200">
                Freie Länge (m)
              </th>
              <th className="py-2.5 px-2 w-[86px] text-right border-r border-slate-200 bg-slate-100/60">
                Lockergest. (m){' '}
                <span className="font-mono text-slate-400">///</span>
              </th>
              <th className="py-2.5 px-2 w-[74px] text-right border-r border-slate-200 bg-slate-100/60">
                Fels (m) <span className="font-mono text-slate-400">X</span>
              </th>
              <th className="py-2.5 px-2 w-[144px] border-r border-slate-200 bg-slate-100/60">
                Blöcke / Findl. (von–bis m){' '}
                <span className="font-mono text-slate-400">0</span>
              </th>
              <th className="py-2.5 px-2 w-[144px] border-r border-slate-200 bg-slate-100/60">
                Beton (von–bis m){' '}
                <span className="font-mono text-slate-400">=</span>
              </th>
              <th className="py-2.5 px-2 w-[72px] text-right border-r border-slate-200">
                Gr.-Std (h)
              </th>
              <th className="py-2.5 px-2 w-[82px] text-right border-r border-slate-200">
                Kümix (kg)
              </th>
              <th className="py-2.5 px-2 w-[104px] text-center">Aktion</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 text-xs">
            {rows.map((row) => {
              const filled = isRowFilled(row);
              const aboveRow = row.pos > 1 ? rows[row.pos - 2] ?? null : null;
              const rowHasSuggestions = canSuggestFromAbove(row, aboveRow);
              const totalM = parseDecimal(row.totaleLaenge);
              const groundSum = getRowGroundSum(row);
              const hasMismatch =
                (totalM > 0 || groundSum > 0) &&
                Math.abs(groundSum - totalM) > 0.01;
              const hasRangeErr =
                hasInvalidRange(row.bloeckeRanges) ||
                hasInvalidRange(row.betonRanges);
              const isSelectedSource = selectedSourcePos === row.pos;

              const suggestedNr =
                aboveRow && aboveRow.nr.trim()
                  ? incrementAnchorNumber(aboveRow.nr, 1)
                  : '';
              const aboveNeigungClean = aboveRow ? stripDegree(aboveRow.neigung) : '';

              return (
                <tr
                  key={row.pos}
                  onFocus={() => setSelectedSourcePos(row.pos)}
                  className={`align-top transition-colors ${
                    isSelectedSource
                      ? 'bg-blue-50/40'
                      : row.pos % 2 === 0
                      ? 'bg-slate-50/35 hover:bg-slate-50'
                      : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  {/* Pos */}
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">
                    {row.pos}
                  </td>

                  {/* Datum */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="date"
                      value={row.datum}
                      onChange={(e) => onChangeRow(row.pos, 'datum', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.datum.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'datum');
                        }
                      }}
                      title={
                        row.datum.trim() === '' && aboveRow?.datum.trim()
                          ? `Enter drücken für ${formatDateDE(aboveRow.datum)}`
                          : undefined
                      }
                      aria-label={`Anker ${row.pos} Datum`}
                      className="w-full h-8 px-1.5 text-xs font-mono tabular-nums bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900"
                    />
                  </td>

                  {/* Nr. */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="text"
                      value={row.nr}
                      onChange={(e) => onChangeRow(row.pos, 'nr', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.nr.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'nr');
                        }
                      }}
                      placeholder={suggestedNr || 'Nr.'}
                      aria-label={`Anker ${row.pos} Nummer`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums font-semibold bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Neigung with fixed ° */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={stripDegree(row.neigung)}
                        onChange={(e) =>
                          onChangeRow(row.pos, 'neigung', stripDegree(e.target.value))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && stripDegree(row.neigung) === '') {
                            e.preventDefault();
                            acceptSingleSuggestion(row, aboveRow, 'neigung');
                          }
                        }}
                        placeholder={aboveNeigungClean || '90'}
                        aria-label={`Anker ${row.pos} Neigung in Grad`}
                        className="w-full h-8 pl-2 pr-5 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 text-xs font-mono text-slate-500 pointer-events-none select-none"
                      >
                        °
                      </span>
                    </div>
                  </td>

                  {/* Totale Länge */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.totaleLaenge}
                      onChange={(e) =>
                        onChangeRow(row.pos, 'totaleLaenge', e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.totaleLaenge.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'totaleLaenge');
                        }
                      }}
                      placeholder={aboveRow?.totaleLaenge || '0.0'}
                      aria-label={`Anker ${row.pos} Totale Länge in Metern`}
                      className={`w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400 ${
                        hasMismatch ? 'text-amber-700 font-semibold' : ''
                      }`}
                    />
                  </td>

                  {/* Freie Länge */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.freieLaenge}
                      onChange={(e) =>
                        onChangeRow(row.pos, 'freieLaenge', e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.freieLaenge.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'freieLaenge');
                        }
                      }}
                      placeholder={aboveRow?.freieLaenge || '0.0'}
                      aria-label={`Anker ${row.pos} Freie Ankerlänge in Metern`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Lockergestein */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200 bg-slate-50/40">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.lockergestein}
                      onChange={(e) =>
                        onChangeRow(row.pos, 'lockergestein', e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.lockergestein.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'lockergestein');
                        }
                      }}
                      placeholder={aboveRow?.lockergestein || '0'}
                      aria-label={`Anker ${row.pos} Lockergestein in Metern`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Fels */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200 bg-slate-50/40">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.fels}
                      onChange={(e) => onChangeRow(row.pos, 'fels', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.fels.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'fels');
                        }
                      }}
                      placeholder={aboveRow?.fels || '0'}
                      aria-label={`Anker ${row.pos} Fels in Metern`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Blöcke / Findlinge (von-bis) */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200 bg-slate-50/40">
                    <RangeCellEditor
                      pos={row.pos}
                      label="Findling/Block"
                      ranges={row.bloeckeRanges}
                      placeholderRanges={aboveRow?.bloeckeRanges}
                      onChange={(next) =>
                        onChangeRanges(row.pos, 'bloeckeRanges', next)
                      }
                    />
                  </td>

                  {/* Beton (von-bis) */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200 bg-slate-50/40">
                    <RangeCellEditor
                      pos={row.pos}
                      label="Beton"
                      ranges={row.betonRanges}
                      placeholderRanges={aboveRow?.betonRanges}
                      onChange={(next) =>
                        onChangeRanges(row.pos, 'betonRanges', next)
                      }
                    />
                  </td>

                  {/* Gruppenstunden */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.gruppenstunden}
                      onChange={(e) =>
                        onChangeRow(row.pos, 'gruppenstunden', e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.gruppenstunden.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'gruppenstunden');
                        }
                      }}
                      placeholder={aboveRow?.gruppenstunden || '0'}
                      aria-label={`Anker ${row.pos} Gruppenstunden`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Kümix */}
                  <td className="py-1.5 px-1.5 border-r border-slate-200">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.kuemix}
                      onChange={(e) =>
                        onChangeRow(row.pos, 'kuemix', e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && row.kuemix.trim() === '') {
                          e.preventDefault();
                          acceptSingleSuggestion(row, aboveRow, 'kuemix');
                        }
                      }}
                      placeholder={aboveRow?.kuemix || '0'}
                      aria-label={`Anker ${row.pos} Kümix in kg`}
                      className="w-full h-8 px-2 text-xs font-mono tabular-nums font-medium text-right bg-transparent border border-transparent hover:border-slate-300 focus:bg-white focus:border-blue-700 focus:outline-none rounded text-slate-900 placeholder:text-slate-400"
                    />
                  </td>

                  {/* Actions */}
                  <td className="py-1.5 px-1.5 text-center">
                    <div className="inline-flex items-center justify-center gap-0.5">
                      {(hasMismatch || hasRangeErr) && (
                        <span
                          className="inline-flex items-center justify-center w-7 h-7 text-amber-700"
                          title={
                            hasRangeErr
                              ? 'Bitte gültigen Von–Bis Bereich angeben (Bis muss grösser als Von sein)'
                              : `Baugrund-Summe (${formatNumber(groundSum)} m) weicht von Totaler Länge (${formatNumber(totalM)} m) ab`
                          }
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {rowHasSuggestions && aboveRow && (
                        <button
                          type="button"
                          onClick={() => onFillMissingFromAbove(row.pos)}
                          title={`Fehlende Werte aus Pos. ${aboveRow.pos} übernehmen`}
                          aria-label={`Fehlende Werte aus Pos. ${aboveRow.pos} in Pos. ${row.pos} übernehmen`}
                          className="inline-flex items-center justify-center w-7 h-7 text-blue-800 hover:bg-blue-50 rounded transition-colors"
                        >
                          <ArrowUpToLine className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {filled && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onCopyToAllExceptDateAndNr(row.pos, onlyEmptyTarget)
                            }
                            title="Werte dieser Zeile auf alle Anker übernehmen (ausser Datum & Nr.)"
                            aria-label={`Werte von Position ${row.pos} auf alle übernehmen`}
                            className="inline-flex items-center justify-center w-7 h-7 text-blue-800 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onClearRow(row.pos)}
                            title={`Zeile ${row.pos} leeren`}
                            aria-label={`Zeile ${row.pos} leeren`}
                            className="inline-flex items-center justify-center w-7 h-7 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Subtle Table Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 text-xs text-slate-500">
        <span>
          Baugrund: <strong className="font-mono text-slate-700">///</strong> Lockergestein ·{' '}
          <strong className="font-mono text-slate-700">X</strong> Fels ·{' '}
          <strong className="font-mono text-slate-700">0</strong> Blöcke / Findlinge (von–bis m) ·{' '}
          <strong className="font-mono text-slate-700">=</strong> Beton (von–bis m)
        </span>
        {rows.some((r) => {
          const t = parseDecimal(r.totaleLaenge);
          const g = getRowGroundSum(r);
          return (
            ((t > 0 || g > 0) && Math.abs(g - t) > 0.01) ||
            hasInvalidRange(r.bloeckeRanges) ||
            hasInvalidRange(r.betonRanges)
          );
        }) && (
          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            Bitte markierte Baugrund-Werte bzw. Von–Bis Bereiche prüfen.
          </span>
        )}
      </div>
    </section>
  );
};
