import React, { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Baustelle, Sparte, Tagesrapport } from '../types/protocol';
import {
  computeTagesrapportePositionSummary,
  computeTagesrapportTotals,
  formatDateDE,
  formatNumber,
  TagesrapportPositionRow,
} from '../utils/calculations';

interface TagesrapportSummaryModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  tagesrapporte: Tagesrapport[];
  onClose: () => void;
  onSelectTagesrapport: (rapportId: string) => void;
  onDownloadPdf: (
    filteredRapporte: Tagesrapport[],
    filterLabel: string,
    includeZeroRows: boolean
  ) => void;
}

export const TagesrapportSummaryModal: React.FC<TagesrapportSummaryModalProps> = ({
  isOpen,
  baustelle,
  tagesrapporte,
  onClose,
  onSelectTagesrapport,
  onDownloadPdf,
}) => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'persons' | 'rapporte'>('matrix');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [sparteFilter, setSparteFilter] = useState<string>('ALL');
  const [includeZeroRows, setIncludeZeroRows] = useState(false);

  const availableSparten = useMemo(() => {
    const set = new Set<Sparte>();
    tagesrapporte.forEach((t) => set.add(t.sparte));
    return Array.from(set);
  }, [tagesrapporte]);

  const filteredRapporte = useMemo(() => {
    return [...tagesrapporte]
      .filter((t) => {
        if (statusFilter === 'open' && t.abgeschlossenAt) return false;
        if (statusFilter === 'closed' && !t.abgeschlossenAt) return false;
        if (sparteFilter !== 'ALL' && t.sparte !== sparteFilter) return false;
        return true;
      })
      .sort((a, b) => a.nummer - b.nummer);
  }, [tagesrapporte, statusFilter, sparteFilter]);

  const summary = useMemo(
    () => computeTagesrapportePositionSummary(filteredRapporte),
    [filteredRapporte]
  );

  if (!isOpen) return null;

  const visibleArbeitRows = includeZeroRows
    ? summary.arbeitPositions
    : summary.arbeitPositions.filter((r) => r.totalHours > 0);
  const visibleRegieRows = includeZeroRows
    ? summary.regiePositions
    : summary.regiePositions.filter((r) => r.totalHours > 0);

  const filterLabelParts: string[] = [];
  if (statusFilter === 'open') filterLabelParts.push('Nur offene Rapporte');
  else if (statusFilter === 'closed') filterLabelParts.push('Nur abgeschlossene Rapporte');
  else filterLabelParts.push('Alle Tagesrapporte');
  if (sparteFilter !== 'ALL') filterLabelParts.push(`Sparte: ${sparteFilter}`);
  const filterDescription = filterLabelParts.join(' · ');

  const activePositionsCount =
    summary.arbeitPositions.filter((r) => r.totalHours > 0).length +
    summary.regiePositions.filter((r) => r.totalHours > 0).length;

  const renderDesktopSectionRows = (
    title: string,
    rows: TagesrapportPositionRow[],
    subtotalLabel: string,
    getPersonSubtotal: (personKey: string) => number,
    sectionTotal: number
  ) => {
    if (rows.length === 0) return null;

    return (
      <>
        <tr className="bg-slate-200/80 border-y border-slate-300">
          <td
            colSpan={summary.persons.length + 2}
            className="py-2 px-3 text-xs font-bold uppercase tracking-wide text-slate-800 sticky left-0 bg-slate-200/80"
          >
            {title}
          </td>
        </tr>
        {rows.map((row) => (
          <tr key={`${row.section}-${row.key}`} className="hover:bg-blue-50/40 transition-colors">
            <td className="py-2 px-3 text-xs font-medium text-slate-900 border-r border-slate-200 sticky left-0 bg-white">
              <div className="truncate max-w-[280px]" title={row.label}>
                {row.label}
              </div>
              {sparteFilter === 'ALL' && availableSparten.length > 1 && (
                <div className="text-[10px] text-slate-400 truncate">
                  {row.sparten.join(', ')}
                </div>
              )}
            </td>
            {summary.persons.map((person) => {
              const val = row.hoursByPerson[person.key] ?? 0;
              return (
                <td
                  key={person.key}
                  className={`py-2 px-2.5 text-right font-mono tabular-nums text-xs border-r border-slate-200 ${
                    val > 0 ? 'text-slate-900 font-medium' : 'text-slate-300'
                  }`}
                >
                  {val > 0 ? formatNumber(val) : '—'}
                </td>
              );
            })}
            <td className="py-2 px-3 text-right font-mono tabular-nums text-xs font-bold text-slate-900 bg-slate-50/70">
              {formatNumber(row.totalHours)} h
            </td>
          </tr>
        ))}
        <tr className="bg-slate-100 border-t border-b-2 border-slate-300 font-semibold">
          <td className="py-2 px-3 text-xs text-slate-800 border-r border-slate-300 sticky left-0 bg-slate-100">
            {subtotalLabel}
          </td>
          {summary.persons.map((person) => {
            const val = getPersonSubtotal(person.key);
            return (
              <td
                key={person.key}
                className="py-2 px-2.5 text-right font-mono tabular-nums text-xs text-slate-900 border-r border-slate-200"
              >
                {val > 0 ? formatNumber(val) : '—'}
              </td>
            );
          })}
          <td className="py-2 px-3 text-right font-mono tabular-nums text-xs font-bold text-slate-950 bg-slate-200/70">
            {formatNumber(sectionTotal)} h
          </td>
        </tr>
      </>
    );
  };

  const renderMobilePositionCards = (
    title: string,
    rows: TagesrapportPositionRow[],
    sectionTotal: number
  ) => {
    if (rows.length === 0) return null;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">{title}</h3>
          <span className="text-xs font-mono font-semibold text-slate-900">
            {formatNumber(sectionTotal)} h
          </span>
        </div>
        <div className="space-y-2">
          {rows.map((row) => {
            const activePersons = summary.persons.filter(
              (p) => (row.hoursByPerson[p.key] ?? 0) > 0
            );
            return (
              <div
                key={`m-${row.section}-${row.key}`}
                className="border border-slate-200 rounded-lg bg-white p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900">{row.label}</div>
                  <span className="text-xs font-mono font-bold text-blue-900 shrink-0">
                    {formatNumber(row.totalHours)} h
                  </span>
                </div>
                {activePersons.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-100">
                    {activePersons.map((p) => (
                      <div
                        key={p.key}
                        className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-slate-50 text-[11px]"
                      >
                        <span className="text-slate-700 truncate">{p.name}</span>
                        <span className="font-mono font-semibold text-slate-900 shrink-0">
                          {formatNumber(row.hoursByPerson[p.key] ?? 0)} h
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">Keine Stunden erfasst</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tr-summary-title"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <h2
              id="tr-summary-title"
              className="text-base sm:text-lg font-semibold text-slate-900"
            >
              Zusammenfassung Tagesrapporte
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {baustelle.projekt} · <span className="font-mono">KTR {baustelle.ktr}</span> ·{' '}
              {filteredRapporte.length}{' '}
              {filteredRapporte.length === 1 ? 'Tagesrapport' : 'Tagesrapporte'} · Stunden nach
              Position & Person
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={filteredRapporte.length === 0 || summary.grandTotalHours === 0}
              onClick={() =>
                onDownloadPdf(filteredRapporte, filterDescription, includeZeroRows)
              }
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Zusammenfassung als </span>PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors"
              aria-label="Zusammenfassung schliessen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Tabs Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'matrix'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Positionen × Personen
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('persons')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'persons'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pro Person ({summary.persons.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rapporte')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'rapporte'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tagesrapporte ({filteredRapporte.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'open' | 'closed')
              }
              aria-label="Status filtern"
              className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-700"
            >
              <option value="all">Status: Alle</option>
              <option value="open">Nur offene</option>
              <option value="closed">Nur abgeschlossene</option>
            </select>

            {availableSparten.length > 1 && (
              <select
                value={sparteFilter}
                onChange={(e) => setSparteFilter(e.target.value)}
                aria-label="Sparte filtern"
                className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-700"
              >
                <option value="ALL">Alle Sparten</option>
                {availableSparten.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            )}

            {activeTab === 'matrix' && (
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none pl-1">
                <input
                  type="checkbox"
                  checked={includeZeroRows}
                  onChange={(e) => setIncludeZeroRows(e.target.checked)}
                  className="rounded border-slate-300 text-blue-800 focus:ring-blue-700"
                />
                Leere Positionen (0 h)
              </label>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/40">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">
                Gesamtstunden Personal
              </div>
              <div className="text-lg font-mono font-bold text-blue-900 mt-0.5 tabular-nums">
                {formatNumber(summary.grandTotalHours)} h
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">
                Ausgeführte Arbeiten
              </div>
              <div className="text-lg font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {formatNumber(summary.totalArbeitHours)} h
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Regiearbeiten</div>
              <div className="text-lg font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {formatNumber(summary.totalRegieHours)} h
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">
                Personen / Positionen
              </div>
              <div className="text-lg font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {summary.persons.length} Pers. · {activePositionsCount} Pos.
              </div>
            </div>
          </div>

          {filteredRapporte.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
              Keine Tagesrapporte für den gewählten Filter vorhanden.
            </div>
          ) : summary.persons.length === 0 && !includeZeroRows ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
              In den ausgewählten Tagesrapporten wurden noch keine Personalstunden erfasst.
            </div>
          ) : activeTab === 'matrix' ? (
            <>
              {/* Desktop / Tablet Matrix Table */}
              <div className="hidden md:block bg-white border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b-2 border-slate-300 text-slate-800">
                        <th className="py-2.5 px-3 text-left font-semibold border-r border-slate-300 min-w-[220px] sticky left-0 bg-slate-100 z-10">
                          Position / Tätigkeit
                        </th>
                        {summary.persons.map((person) => (
                          <th
                            key={person.key}
                            className="py-2.5 px-2.5 text-right font-semibold border-r border-slate-200 min-w-[96px] whitespace-nowrap"
                          >
                            {person.name}
                          </th>
                        ))}
                        <th className="py-2.5 px-3 text-right font-bold min-w-[90px] bg-slate-200/70 whitespace-nowrap">
                          Total (h)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {renderDesktopSectionRows(
                        'Ausgeführte Arbeiten',
                        visibleArbeitRows,
                        'Total Ausgeführte Arbeiten',
                        (key) =>
                          summary.persons.find((p) => p.key === key)?.arbeitHours ?? 0,
                        summary.totalArbeitHours
                      )}
                      {renderDesktopSectionRows(
                        'Regiearbeiten',
                        visibleRegieRows,
                        'Total Regiearbeiten',
                        (key) =>
                          summary.persons.find((p) => p.key === key)?.regieHours ?? 0,
                        summary.totalRegieHours
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#d9d9d9] border-t-2 border-slate-800 font-bold text-slate-950">
                        <td className="py-2.5 px-3 text-xs border-r border-slate-400 sticky left-0 bg-[#d9d9d9]">
                          GESAMTTOTAL ALLE POSITIONEN
                        </td>
                        {summary.persons.map((person) => (
                          <td
                            key={person.key}
                            className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs border-r border-slate-400"
                          >
                            {formatNumber(person.totalHours)} h
                          </td>
                        ))}
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sm bg-slate-300">
                          {formatNumber(summary.grandTotalHours)} h
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Mobile Position Cards */}
              <div className="md:hidden space-y-5">
                {renderMobilePositionCards(
                  'Ausgeführte Arbeiten',
                  visibleArbeitRows,
                  summary.totalArbeitHours
                )}
                {renderMobilePositionCards(
                  'Regiearbeiten',
                  visibleRegieRows,
                  summary.totalRegieHours
                )}

                {summary.persons.length > 0 && (
                  <div className="bg-slate-800 text-white rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>GESAMTTOTAL PRO PERSON</span>
                      <span className="font-mono text-sm">
                        {formatNumber(summary.grandTotalHours)} h
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-700">
                      {summary.persons.map((p) => (
                        <div
                          key={`mt-${p.key}`}
                          className="flex items-center justify-between gap-1.5 text-[11px] bg-slate-700/60 px-2 py-1 rounded"
                        >
                          <span className="truncate">{p.name}</span>
                          <span className="font-mono font-semibold shrink-0">
                            {formatNumber(p.totalHours)} h
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : activeTab === 'persons' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summary.persons.map((person) => {
                const arbeitItems = summary.arbeitPositions
                  .map((pos) => ({
                    label: pos.label,
                    hours: pos.hoursByPerson[person.key] ?? 0,
                  }))
                  .filter((item) => item.hours > 0);
                const regieItems = summary.regiePositions
                  .map((pos) => ({
                    label: pos.label,
                    hours: pos.hoursByPerson[person.key] ?? 0,
                  }))
                  .filter((item) => item.hours > 0);

                return (
                  <div
                    key={person.key}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {person.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Ausgeführt: {formatNumber(person.arbeitHours)} h · Regie:{' '}
                          {formatNumber(person.regieHours)} h
                        </div>
                      </div>
                      <div className="text-base font-mono font-bold text-blue-900 tabular-nums">
                        {formatNumber(person.totalHours)} h
                      </div>
                    </div>

                    <div className="p-3 space-y-3 text-xs">
                      {arbeitItems.length > 0 && (
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                            Ausgeführte Arbeiten
                          </div>
                          <div className="divide-y divide-slate-100 border border-slate-100 rounded">
                            {arbeitItems.map((item) => (
                              <div
                                key={item.label}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5"
                              >
                                <span className="text-slate-700 truncate">{item.label}</span>
                                <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                                  {formatNumber(item.hours)} h
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {regieItems.length > 0 && (
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                            Regiearbeiten
                          </div>
                          <div className="divide-y divide-slate-100 border border-slate-100 rounded">
                            {regieItems.map((item) => (
                              <div
                                key={item.label}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5"
                              >
                                <span className="text-slate-700 truncate">{item.label}</span>
                                <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                                  {formatNumber(item.hours)} h
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Tagesrapport</th>
                      <th className="py-2.5 px-3">Datum</th>
                      <th className="py-2.5 px-3">Sparte</th>
                      <th className="py-2.5 px-3">Personal</th>
                      <th className="py-2.5 px-3 text-right">Ausgeführt</th>
                      <th className="py-2.5 px-3 text-right">Regie</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRapporte.map((tr) => {
                      const t = computeTagesrapportTotals(tr);
                      const rowTotal = t.arbeitPersonalSum + t.regiePersonalSum;
                      const names = tr.personalNames.map((n) => n.trim()).filter(Boolean);

                      return (
                        <tr
                          key={tr.id}
                          onClick={() => {
                            onSelectTagesrapport(tr.id);
                            onClose();
                          }}
                          className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                        >
                          <td className="py-2.5 px-3 font-semibold text-blue-800 whitespace-nowrap">
                            TR Nr. {tr.nummer}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                            {tr.datum ? formatDateDE(tr.datum) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{tr.sparte}</td>
                          <td className="py-2.5 px-3 text-slate-600 truncate max-w-[220px]">
                            {names.length > 0 ? names.join(', ') : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {formatNumber(t.arbeitPersonalSum)} h
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {formatNumber(t.regiePersonalSum)} h
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatNumber(rowTotal)} h
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span
                              className={`text-[11px] font-medium ${
                                tr.abgeschlossenAt ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {tr.abgeschlossenAt ? 'Abgeschlossen' : 'Offen'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500">
            Alle Tagesrapporte werden nach Positionsbezeichnung & Mitarbeitername summiert.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Schliessen
          </button>
        </div>
      </div>
    </div>
  );
};
