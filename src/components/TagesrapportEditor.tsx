import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  Baustelle,
  MaterialEntry,
  Sparte,
  Tagesrapport,
  WorkHourRow,
} from '../types/protocol';
import { computeTagesrapportTotals, formatNumber } from '../utils/calculations';
import {
  buildWorkRowsForSparte,
  createEmptyMaterialRow,
  createEmptyWorkRow,
  normalizeSlotArray,
  SPARTEN_LIST,
} from '../utils/sparten';

interface TagesrapportEditorProps {
  baustelle: Baustelle;
  rapport: Tagesrapport;
  onUpdate: (updater: (prev: Tagesrapport) => Tagesrapport) => void;
  onOpenTagesrapportSummary?: () => void;
}

export const TagesrapportEditor: React.FC<TagesrapportEditorProps> = ({
  baustelle,
  rapport,
  onUpdate,
  onOpenTagesrapportSummary,
}) => {
  const [mobileGroupTab, setMobileGroupTab] = useState<'personal' | 'maschinen'>('personal');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(
    rapport.ausgefuehrteArbeiten[0]?.id ?? null
  );
  const [pinnedPersonalByRapport, setPinnedPersonalByRapport] = useState<
    Record<string, number[]>
  >({});
  const [pinnedMaschinenByRapport, setPinnedMaschinenByRapport] = useState<
    Record<string, number[]>
  >({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const totals = computeTagesrapportTotals(rapport);

  const usedPersonalIndices = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => i).filter(
        (idx) =>
          (rapport.personalNames[idx] ?? '').trim() !== '' ||
          rapport.ausgefuehrteArbeiten.some(
            (r) => (r.hours[idx] ?? '').trim() !== ''
          ) ||
          rapport.regiearbeiten.some((r) => (r.hours[idx] ?? '').trim() !== '')
      ),
    [rapport.personalNames, rapport.ausgefuehrteArbeiten, rapport.regiearbeiten]
  );

  const usedMaschinenIndices = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => i).filter(
        (idx) =>
          (rapport.maschinenNames[idx] ?? '').trim() !== '' ||
          rapport.ausgefuehrteArbeiten.some(
            (r) => (r.hours[7 + idx] ?? '').trim() !== ''
          ) ||
          rapport.regiearbeiten.some(
            (r) => (r.hours[7 + idx] ?? '').trim() !== ''
          )
      ),
    [rapport.maschinenNames, rapport.ausgefuehrteArbeiten, rapport.regiearbeiten]
  );

  const visiblePersonalIndices = useMemo(() => {
    const pinned = pinnedPersonalByRapport[rapport.id] ?? [];
    return Array.from(new Set([...usedPersonalIndices, ...pinned])).sort(
      (a, b) => a - b
    );
  }, [usedPersonalIndices, pinnedPersonalByRapport, rapport.id]);

  const visibleMaschinenIndices = useMemo(() => {
    const pinned = pinnedMaschinenByRapport[rapport.id] ?? [];
    return Array.from(new Set([...usedMaschinenIndices, ...pinned])).sort(
      (a, b) => a - b
    );
  }, [usedMaschinenIndices, pinnedMaschinenByRapport, rapport.id]);

  const pinPersonalSlot = (idx: number) => {
    setPinnedPersonalByRapport((prev) => {
      const existing = prev[rapport.id] ?? [];
      if (existing.includes(idx)) return prev;
      return { ...prev, [rapport.id]: [...existing, idx] };
    });
  };

  const pinMaschinenSlot = (idx: number) => {
    setPinnedMaschinenByRapport((prev) => {
      const existing = prev[rapport.id] ?? [];
      if (existing.includes(idx)) return prev;
      return { ...prev, [rapport.id]: [...existing, idx] };
    });
  };

  const handleAddPersonalSlot = () => {
    const nextIdx = Array.from({ length: 7 }, (_, i) => i).find(
      (idx) => !visiblePersonalIndices.includes(idx)
    );
    if (nextIdx !== undefined) {
      pinPersonalSlot(nextIdx);
    }
  };

  const handleAddMaschinenSlot = () => {
    const nextIdx = Array.from({ length: 8 }, (_, i) => i).find(
      (idx) => !visibleMaschinenIndices.includes(idx)
    );
    if (nextIdx !== undefined) {
      pinMaschinenSlot(nextIdx);
    }
  };

  const handleHideEmptyPersonalSlot = (idx: number) => {
    if (usedPersonalIndices.includes(idx)) return;
    setPinnedPersonalByRapport((prev) => ({
      ...prev,
      [rapport.id]: (prev[rapport.id] ?? []).filter((i) => i !== idx),
    }));
  };

  const handleHideEmptyMaschinenSlot = (idx: number) => {
    if (usedMaschinenIndices.includes(idx)) return;
    setPinnedMaschinenByRapport((prev) => ({
      ...prev,
      [rapport.id]: (prev[rapport.id] ?? []).filter((i) => i !== idx),
    }));
  };

  const handleToggleMobileCard = (rowId: string) => {
    setExpandedRowId((prev) => {
      const next = prev === rowId ? null : rowId;
      if (next) {
        window.setTimeout(() => {
          cardRefs.current[next]?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 50);
      }
      return next;
    });
  };

  const handleSparteChange = (nextSparte: Sparte) => {
    const hasAnyHours =
      rapport.ausgefuehrteArbeiten.some((r) => r.hours.some((h) => h.trim() !== '')) ||
      rapport.regiearbeiten.some((r) => r.hours.some((h) => h.trim() !== ''));

    onUpdate((prev) => {
      if (!hasAnyHours) {
        return {
          ...prev,
          sparte: nextSparte,
          ausgefuehrteArbeiten: buildWorkRowsForSparte(
            nextSparte,
            'ausgefuehrteArbeiten'
          ),
          regiearbeiten: buildWorkRowsForSparte(nextSparte, 'regiearbeiten'),
        };
      }
      return {
        ...prev,
        sparte: nextSparte,
      };
    });
  };

  const handleReloadSparteLabels = () => {
    onUpdate((prev) => {
      const templateArbeit = buildWorkRowsForSparte(
        prev.sparte,
        'ausgefuehrteArbeiten'
      );
      const templateRegie = buildWorkRowsForSparte(prev.sparte, 'regiearbeiten');

      const mergedArbeit = templateArbeit.map((tpl, idx) => ({
        ...tpl,
        hours: prev.ausgefuehrteArbeiten[idx]?.hours ?? tpl.hours,
      }));
      const mergedRegie = templateRegie.map((tpl, idx) => ({
        ...tpl,
        hours: prev.regiearbeiten[idx]?.hours ?? tpl.hours,
      }));

      return {
        ...prev,
        ausgefuehrteArbeiten: mergedArbeit,
        regiearbeiten: mergedRegie,
      };
    });
  };

  const handleApplyBaustelleDefaults = () => {
    setPinnedPersonalByRapport((prev) => {
      const next = { ...prev };
      delete next[rapport.id];
      return next;
    });
    setPinnedMaschinenByRapport((prev) => {
      const next = { ...prev };
      delete next[rapport.id];
      return next;
    });
    onUpdate((prev) => ({
      ...prev,
      personalNames: normalizeSlotArray(baustelle.defaultPersonal, 7),
      maschinenNames: normalizeSlotArray(baustelle.defaultMaschinen, 8),
      polierBohrmeister: baustelle.bohrmeister || prev.polierBohrmeister,
    }));
  };

  const updateWorkRowLabel = (
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    idx: number,
    label: string
  ) => {
    onUpdate((prev) => ({
      ...prev,
      [section]: prev[section].map((row, i) =>
        i === idx ? { ...row, label } : row
      ),
    }));
  };

  const updateWorkRowHour = (
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    rowIdx: number,
    colIdx: number,
    value: string
  ) => {
    onUpdate((prev) => ({
      ...prev,
      [section]: prev[section].map((row, i) => {
        if (i !== rowIdx) return row;
        const nextHours = [...row.hours];
        nextHours[colIdx] = value;
        return { ...row, hours: nextHours };
      }),
    }));
  };

  const addWorkRow = (section: 'ausgefuehrteArbeiten' | 'regiearbeiten') => {
    onUpdate((prev) => ({
      ...prev,
      [section]: [
        ...prev[section],
        createEmptyWorkRow(`${section}-${Date.now()}`),
      ],
    }));
  };

  const removeWorkRow = (
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    idx: number
  ) => {
    onUpdate((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== idx),
    }));
  };

  const updateMaterialField = (
    idx: number,
    key: keyof MaterialEntry,
    value: string
  ) => {
    onUpdate((prev) => ({
      ...prev,
      materialeingang: prev.materialeingang.map((m, i) =>
        i === idx ? { ...m, [key]: value } : m
      ),
    }));
  };

  const addMaterialRow = () => {
    onUpdate((prev) => ({
      ...prev,
      materialeingang: [
        ...prev.materialeingang,
        createEmptyMaterialRow(`mat-${Date.now()}`),
      ],
    }));
  };

  const removeMaterialRow = (idx: number) => {
    onUpdate((prev) => ({
      ...prev,
      materialeingang: prev.materialeingang.filter((_, i) => i !== idx),
    }));
  };

  const renderDesktopSection = (
    title: string,
    subtitle: string | undefined,
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    rows: WorkHourRow[],
    colSums: number[],
    totalLabel: string
  ) => {
    const personalSpan = Math.max(1, visiblePersonalIndices.length);
    const maschinenSpan = Math.max(1, visibleMaschinenIndices.length);
    const canAddPersonal = visiblePersonalIndices.length < 7;
    const canAddMaschinen = visibleMaschinenIndices.length < 8;

    return (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            {subtitle && (
              <span className="text-xs text-slate-500">{subtitle}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {section === 'ausgefuehrteArbeiten' && (
              <>
                <button
                  type="button"
                  disabled={!canAddPersonal}
                  onClick={handleAddPersonalSlot}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-900 bg-emerald-100/80 border border-emerald-300 rounded hover:bg-emerald-200/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Personal hinzufügen
                </button>
                <button
                  type="button"
                  disabled={!canAddMaschinen}
                  onClick={handleAddMaschinenSlot}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-950 bg-amber-100/80 border border-amber-300 rounded hover:bg-amber-200/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Gerät hinzufügen
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => addWorkRow(section)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-950 pl-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Zeile hinzufügen
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            {section === 'ausgefuehrteArbeiten' ? (
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-800">
                  <th className="w-[260px] min-w-[220px] px-3 py-2 text-left font-semibold border-r border-slate-300">
                    Tätigkeit
                  </th>
                  <th
                    colSpan={personalSpan}
                    className="px-2 py-1.5 text-center font-semibold border-r-2 border-slate-400 bg-emerald-100 text-emerald-950"
                  >
                    Personal mit Namen ({visiblePersonalIndices.length}/7)
                  </th>
                  <th
                    colSpan={maschinenSpan}
                    className="px-2 py-1.5 text-center font-semibold bg-amber-100 text-amber-950"
                  >
                    Maschinen / Geräte ({visibleMaschinenIndices.length}/8)
                  </th>
                  <th className="w-8 bg-slate-100" />
                </tr>
                <tr className="bg-slate-50 border-b border-slate-300">
                  <th className="px-3 py-1.5 text-left text-[11px] font-medium text-slate-500 border-r border-slate-300">
                    Bezeichnung (editierbar)
                  </th>

                  {visiblePersonalIndices.length === 0 ? (
                    <th className="p-1.5 text-center border-r-2 border-slate-400 bg-emerald-50/80 min-w-[140px]">
                      <button
                        type="button"
                        onClick={handleAddPersonalSlot}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 hover:text-emerald-950"
                      >
                        <Plus className="w-3 h-3" />
                        Personal hinzufügen
                      </button>
                    </th>
                  ) : (
                    visiblePersonalIndices.map((idx, posInList) => {
                      const name = rapport.personalNames[idx] ?? '';
                      const isEmptySlot = !usedPersonalIndices.includes(idx);
                      const isLastPersonal =
                        posInList === visiblePersonalIndices.length - 1;
                      return (
                        <th
                          key={`p-${idx}`}
                          className={`p-1 min-w-[92px] bg-emerald-100/70 ${
                            isLastPersonal
                              ? 'border-r-2 border-slate-400'
                              : 'border-r border-emerald-200'
                          }`}
                        >
                          <div className="flex items-center gap-0.5">
                            <input
                              type="text"
                              value={name}
                              onFocus={() => pinPersonalSlot(idx)}
                              onChange={(e) => {
                                const val = e.target.value;
                                pinPersonalSlot(idx);
                                onUpdate((prev) => {
                                  const next = [...prev.personalNames];
                                  next[idx] = val;
                                  return { ...prev, personalNames: next };
                                });
                              }}
                              placeholder={`Personal ${idx + 1}`}
                              title={`Personal ${idx + 1}`}
                              className="w-full h-7 px-1.5 text-[11px] text-center font-medium bg-emerald-50 focus:bg-white border border-emerald-300 rounded text-slate-900 placeholder:text-emerald-700/60 focus:outline-none focus:border-emerald-700"
                            />
                            {isEmptySlot && (
                              <button
                                type="button"
                                onClick={() => handleHideEmptyPersonalSlot(idx)}
                                className="p-0.5 text-emerald-700/70 hover:text-red-700 rounded shrink-0"
                                title="Leeres Feld ausblenden"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </th>
                      );
                    })
                  )}

                  {visibleMaschinenIndices.length === 0 ? (
                    <th className="p-1.5 text-center border-r border-slate-200 bg-amber-50/80 min-w-[140px]">
                      <button
                        type="button"
                        onClick={handleAddMaschinenSlot}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-900 hover:text-amber-950"
                      >
                        <Plus className="w-3 h-3" />
                        Gerät hinzufügen
                      </button>
                    </th>
                  ) : (
                    visibleMaschinenIndices.map((idx) => {
                      const name = rapport.maschinenNames[idx] ?? '';
                      const isEmptySlot = !usedMaschinenIndices.includes(idx);
                      return (
                        <th
                          key={`m-${idx}`}
                          className="p-1 border-r border-amber-200 min-w-[92px] bg-amber-100/70"
                        >
                          <div className="flex items-center gap-0.5">
                            <input
                              type="text"
                              value={name}
                              onFocus={() => pinMaschinenSlot(idx)}
                              onChange={(e) => {
                                const val = e.target.value;
                                pinMaschinenSlot(idx);
                                onUpdate((prev) => {
                                  const next = [...prev.maschinenNames];
                                  next[idx] = val;
                                  return { ...prev, maschinenNames: next };
                                });
                              }}
                              placeholder={`Gerät ${idx + 1}`}
                              title={`Maschine / Gerät ${idx + 1}`}
                              className="w-full h-7 px-1.5 text-[11px] text-center font-medium bg-amber-50 focus:bg-white border border-amber-300 rounded text-slate-900 placeholder:text-amber-800/60 focus:outline-none focus:border-amber-700"
                            />
                            {isEmptySlot && (
                              <button
                                type="button"
                                onClick={() => handleHideEmptyMaschinenSlot(idx)}
                                className="p-0.5 text-amber-800/70 hover:text-red-700 rounded shrink-0"
                                title="Leeres Feld ausblenden"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </th>
                      );
                    })
                  )}
                  <th className="w-8 bg-slate-50" />
                </tr>
              </thead>
            ) : (
              <thead>
                <tr className="border-b border-slate-300 text-[11px]">
                  <th className="w-[260px] min-w-[220px] px-3 py-1.5 text-left font-medium text-slate-600 border-r border-slate-300 bg-slate-50">
                    Regie-Position (editierbar)
                  </th>
                  {visiblePersonalIndices.length === 0 ? (
                    <th className="px-2 py-1.5 text-center font-medium text-emerald-800 border-r-2 border-slate-400 bg-emerald-100/80 min-w-[140px]">
                      Personal
                    </th>
                  ) : (
                    visiblePersonalIndices.map((idx, posInList) => {
                      const isLastPersonal =
                        posInList === visiblePersonalIndices.length - 1;
                      return (
                        <th
                          key={`rp-${idx}`}
                          className={`px-2 py-1.5 text-center font-semibold text-emerald-950 bg-emerald-100/80 min-w-[92px] truncate ${
                            isLastPersonal
                              ? 'border-r-2 border-slate-400'
                              : 'border-r border-emerald-200'
                          }`}
                        >
                          {rapport.personalNames[idx]?.trim() || `Personal ${idx + 1}`}
                        </th>
                      );
                    })
                  )}
                  {visibleMaschinenIndices.length === 0 ? (
                    <th className="px-2 py-1.5 text-center font-medium text-amber-900 border-r border-slate-200 bg-amber-100/80 min-w-[140px]">
                      Maschinen / Geräte
                    </th>
                  ) : (
                    visibleMaschinenIndices.map((idx) => (
                      <th
                        key={`rm-${idx}`}
                        className="px-2 py-1.5 text-center font-semibold text-amber-950 bg-amber-100/80 border-r border-amber-200 min-w-[92px] truncate"
                      >
                        {rapport.maschinenNames[idx]?.trim() || `Gerät ${idx + 1}`}
                      </th>
                    ))
                  )}
                  <th className="w-8 bg-slate-50" />
                </tr>
              </thead>
            )}

            <tbody className="divide-y divide-slate-200">
              {rows.map((row, rowIdx) => (
                <tr key={row.id} className="hover:bg-slate-50/40">
                  <td className="w-[260px] min-w-[220px] p-1 border-r border-slate-300 bg-white">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        updateWorkRowLabel(section, rowIdx, e.target.value)
                      }
                      placeholder="Tätigkeit eintragen..."
                      className="w-full h-8 px-2 text-xs bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-blue-700 rounded text-slate-900 focus:outline-none"
                    />
                  </td>

                  {visiblePersonalIndices.length === 0 ? (
                    <td className="p-1 text-center text-emerald-700/50 border-r-2 border-slate-400 bg-emerald-50/60">
                      —
                    </td>
                  ) : (
                    visiblePersonalIndices.map((idx, posInList) => {
                      const isLastPersonal =
                        posInList === visiblePersonalIndices.length - 1;
                      return (
                        <td
                          key={`c-p-${idx}`}
                          className={`p-1 min-w-[92px] bg-emerald-50/75 ${
                            isLastPersonal
                              ? 'border-r-2 border-slate-400'
                              : 'border-r border-emerald-200/80'
                          }`}
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.hours[idx] ?? ''}
                            onFocus={() => pinPersonalSlot(idx)}
                            onChange={(e) => {
                              pinPersonalSlot(idx);
                              updateWorkRowHour(section, rowIdx, idx, e.target.value);
                            }}
                            aria-label={`${row.label || 'Zeile'} ${
                              rapport.personalNames[idx]?.trim() || `Personal ${idx + 1}`
                            }`}
                            className="w-full h-8 px-1 text-xs font-mono tabular-nums text-center bg-emerald-100/65 hover:bg-emerald-100 focus:bg-white border border-emerald-300/90 focus:border-emerald-700 rounded text-slate-900 focus:outline-none"
                          />
                        </td>
                      );
                    })
                  )}

                  {visibleMaschinenIndices.length === 0 ? (
                    <td className="p-1 text-center text-amber-700/50 border-r border-slate-200 bg-amber-50/60">
                      —
                    </td>
                  ) : (
                    visibleMaschinenIndices.map((idx) => {
                      const colIdx = 7 + idx;
                      return (
                        <td
                          key={`c-m-${idx}`}
                          className="p-1 border-r border-amber-200/80 min-w-[92px] bg-amber-50/75"
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.hours[colIdx] ?? ''}
                            onFocus={() => pinMaschinenSlot(idx)}
                            onChange={(e) => {
                              pinMaschinenSlot(idx);
                              updateWorkRowHour(section, rowIdx, colIdx, e.target.value);
                            }}
                            aria-label={`${row.label || 'Zeile'} ${
                              rapport.maschinenNames[idx]?.trim() || `Gerät ${idx + 1}`
                            }`}
                            className="w-full h-8 px-1 text-xs font-mono tabular-nums text-center bg-amber-100/65 hover:bg-amber-100 focus:bg-white border border-amber-300/90 focus:border-amber-700 rounded text-slate-900 focus:outline-none"
                          />
                        </td>
                      );
                    })
                  )}

                  <td className="w-8 text-center p-1 bg-white">
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeWorkRow(section, rowIdx)}
                        className="p-1 text-slate-400 hover:text-red-700 rounded"
                        title="Zeile entfernen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr className="bg-slate-100 border-t-2 border-slate-300 font-semibold">
                <td className="px-3 py-2 text-right text-xs text-slate-900 border-r border-slate-300">
                  {totalLabel}
                </td>
                {visiblePersonalIndices.length === 0 ? (
                  <td className="px-1 py-2 text-center font-mono text-xs text-emerald-800/60 border-r-2 border-slate-400 bg-emerald-100/70">
                    —
                  </td>
                ) : (
                  visiblePersonalIndices.map((idx, posInList) => {
                    const sum = colSums[idx] ?? 0;
                    const isLastPersonal =
                      posInList === visiblePersonalIndices.length - 1;
                    return (
                      <td
                        key={`sum-p-${idx}`}
                        className={`px-1 py-2 text-center font-mono tabular-nums text-xs text-emerald-950 bg-emerald-100/80 ${
                          isLastPersonal
                            ? 'border-r-2 border-slate-400'
                            : 'border-r border-emerald-200'
                        }`}
                      >
                        {sum > 0 ? formatNumber(sum) : '—'}
                      </td>
                    );
                  })
                )}

                {visibleMaschinenIndices.length === 0 ? (
                  <td className="px-1 py-2 text-center font-mono text-xs text-amber-800/60 border-r border-slate-200 bg-amber-100/70">
                    —
                  </td>
                ) : (
                  visibleMaschinenIndices.map((idx) => {
                    const sum = colSums[7 + idx] ?? 0;
                    return (
                      <td
                        key={`sum-m-${idx}`}
                        className="px-1 py-2 text-center font-mono tabular-nums text-xs text-amber-950 bg-amber-100/80 border-r border-amber-200"
                      >
                        {sum > 0 ? formatNumber(sum) : '—'}
                      </td>
                    );
                  })
                )}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  const renderMobileSection = (
    title: string,
    section: 'ausgefuehrteArbeiten' | 'regiearbeiten',
    rows: WorkHourRow[],
    totalPersonal: number,
    totalMaschinen: number
  ) => {
    const isPersonalTab = mobileGroupTab === 'personal';
    const indices = isPersonalTab ? visiblePersonalIndices : visibleMaschinenIndices;
    const names = isPersonalTab ? rapport.personalNames : rapport.maschinenNames;
    const offset = isPersonalTab ? 0 : 7;

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            <span className="text-emerald-800 font-semibold">
              P: {formatNumber(totalPersonal)} h
            </span>{' '}
            ·{' '}
            <span className="text-amber-800 font-semibold">
              M: {formatNumber(totalMaschinen)} h
            </span>
          </span>
        </div>

        <div className="space-y-2">
          {rows.map((row, rowIdx) => {
            const isOpen = expandedRowId === row.id;
            const rowSum = indices.reduce(
              (acc, idx) =>
                acc +
                (parseFloat((row.hours[offset + idx] ?? '').replace(',', '.')) || 0),
              0
            );

            return (
              <div
                key={row.id}
                ref={(el) => {
                  cardRefs.current[row.id] = el;
                }}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-16"
              >
                <button
                  type="button"
                  onClick={() => handleToggleMobileCard(row.id)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left min-h-[44px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className="text-xs font-medium text-slate-900 truncate">
                      {row.label || `Freie Zeile ${rowIdx + 1}`}
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                    {rowSum > 0 ? `${formatNumber(rowSum)} h` : '—'}
                  </span>
                </button>

                {isOpen && (
                  <div
                    className={`px-3.5 pb-3.5 pt-2 border-t border-slate-200 space-y-3 ${
                      isPersonalTab ? 'bg-emerald-50/40' : 'bg-amber-50/40'
                    }`}
                  >
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Tätigkeit
                      </label>
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) =>
                          updateWorkRowLabel(section, rowIdx, e.target.value)
                        }
                        placeholder="Tätigkeit eintragen..."
                        className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-md"
                      />
                    </div>

                    {indices.length === 0 ? (
                      <div className="text-xs text-slate-600 py-1">
                        {isPersonalTab
                          ? 'Noch kein Personal hinzugefügt.'
                          : 'Noch kein Gerät hinzugefügt.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {indices.map((idx) => {
                          const colIdx = offset + idx;
                          const slotName = names[idx] ?? '';
                          const prefix = isPersonalTab ? 'Personal' : 'Gerät';
                          return (
                            <div key={colIdx}>
                              <label className="block text-[11px] font-medium text-slate-700 mb-1 truncate">
                                {slotName.trim() || `${prefix} ${idx + 1}`}
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={row.hours[colIdx] ?? ''}
                                onFocus={() =>
                                  isPersonalTab
                                    ? pinPersonalSlot(idx)
                                    : pinMaschinenSlot(idx)
                                }
                                onChange={(e) => {
                                  if (isPersonalTab) {
                                    pinPersonalSlot(idx);
                                  } else {
                                    pinMaschinenSlot(idx);
                                  }
                                  updateWorkRowHour(
                                    section,
                                    rowIdx,
                                    colIdx,
                                    e.target.value
                                  );
                                }}
                                placeholder="0"
                                className={`w-full h-11 px-3 text-sm font-mono tabular-nums rounded-md border focus:bg-white focus:outline-none ${
                                  isPersonalTab
                                    ? 'bg-emerald-100/70 border-emerald-300 focus:border-emerald-700'
                                    : 'bg-amber-100/70 border-amber-300 focus:border-amber-700'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => addWorkRow(section)}
          className="w-full inline-flex items-center justify-center gap-1.5 h-10 text-xs font-medium text-blue-800 bg-white border border-dashed border-slate-300 rounded-md"
        >
          <Plus className="w-3.5 h-3.5" />
          Zeile hinzufügen
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Metadata Header Card */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Tagesrapport Nr. {rapport.nummer}
            </h2>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <select
              value={rapport.sparte}
              onChange={(e) => handleSparteChange(e.target.value as Sparte)}
              aria-label="Sparte wählen"
              className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-700"
            >
              {SPARTEN_LIST.map((sp) => (
                <option key={sp} value={sp}>
                  Sparte: {sp}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReloadSparteLabels}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              title="Tätigkeiten-Vorlage der gewählten Sparte laden (Stunden bleiben erhalten)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sparten-Vorlage laden
            </button>
            <button
              type="button"
              onClick={handleApplyBaustelleDefaults}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 hover:text-blue-950"
              title="Standard-Personal & -Maschinen aus den Baustellen-Stammdaten laden"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Baustellen-Standards übernehmen
            </button>
          </div>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Datum
            </label>
            <input
              type="date"
              value={rapport.datum}
              onChange={(e) =>
                onUpdate((prev) => ({ ...prev, datum: e.target.value }))
              }
              className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Arbeitszeit Vormittag (von – bis)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={rapport.vormittagVon}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, vormittagVon: e.target.value }))
                }
                placeholder="07:00"
                className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
              <span className="text-xs text-slate-500">bis</span>
              <input
                type="text"
                value={rapport.vormittagBis}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, vormittagBis: e.target.value }))
                }
                placeholder="12:00"
                className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Arbeitszeit Nachmittag (von – bis)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={rapport.nachmittagVon}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, nachmittagVon: e.target.value }))
                }
                placeholder="13:00"
                className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
              <span className="text-xs text-slate-500">bis</span>
              <input
                type="text"
                value={rapport.nachmittagBis}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, nachmittagBis: e.target.value }))
                }
                placeholder="17:00"
                className="w-full h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Wetter / Temperatur
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={rapport.wetter}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, wetter: e.target.value }))
                }
                placeholder="z.B. sonnig"
                className="w-full h-10 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
              <input
                type="text"
                value={rapport.temperatur}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, temperatur: e.target.value }))
                }
                placeholder="14°C"
                className="w-24 h-10 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700 shrink-0"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Desktop Grids */}
      <div className="hidden md:block space-y-5">
        {renderDesktopSection(
          'Ausgeführte Arbeiten',
          'Namen und Maschinen können für diesen Tagesrapport individuell angepasst werden.',
          'ausgefuehrteArbeiten',
          rapport.ausgefuehrteArbeiten,
          totals.arbeitCols,
          'Total'
        )}

        {renderDesktopSection(
          'Regiearbeiten',
          '(bei Regiearbeiten unbedingt Unterschrift des Auftraggebers einholen)',
          'regiearbeiten',
          rapport.regiearbeiten,
          totals.regieCols,
          'Total Regie'
        )}
      </div>

      {/* Mobile Tabs & Accordions */}
      <div className="md:hidden space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMobileGroupTab('personal')}
              className={`h-10 rounded-md text-xs font-semibold border transition-colors ${
                mobileGroupTab === 'personal'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-200'
              }`}
            >
              Personal ({visiblePersonalIndices.length}/7)
            </button>
            <button
              type="button"
              onClick={() => setMobileGroupTab('maschinen')}
              className={`h-10 rounded-md text-xs font-semibold border transition-colors ${
                mobileGroupTab === 'maschinen'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-950 border-amber-200'
              }`}
            >
              Maschinen ({visibleMaschinenIndices.length}/8)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(mobileGroupTab === 'personal'
              ? visiblePersonalIndices
              : visibleMaschinenIndices
            ).map((idx) => {
              const isPersonal = mobileGroupTab === 'personal';
              const slotName = isPersonal
                ? rapport.personalNames[idx] ?? ''
                : rapport.maschinenNames[idx] ?? '';
              const isEmptySlot = isPersonal
                ? !usedPersonalIndices.includes(idx)
                : !usedMaschinenIndices.includes(idx);

              return (
                <div key={idx} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={slotName}
                    onFocus={() =>
                      isPersonal ? pinPersonalSlot(idx) : pinMaschinenSlot(idx)
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (isPersonal) {
                        pinPersonalSlot(idx);
                      } else {
                        pinMaschinenSlot(idx);
                      }
                      onUpdate((prev) => {
                        if (isPersonal) {
                          const next = [...prev.personalNames];
                          next[idx] = val;
                          return { ...prev, personalNames: next };
                        }
                        const next = [...prev.maschinenNames];
                        next[idx] = val;
                        return { ...prev, maschinenNames: next };
                      });
                    }}
                    placeholder={`${isPersonal ? 'Personal' : 'Gerät'} ${idx + 1}`}
                    className={`w-full h-10 px-2.5 text-xs rounded border focus:bg-white focus:outline-none ${
                      isPersonal
                        ? 'bg-emerald-50 border-emerald-300 focus:border-emerald-700'
                        : 'bg-amber-50 border-amber-300 focus:border-amber-700'
                    }`}
                  />
                  {isEmptySlot && (
                    <button
                      type="button"
                      onClick={() =>
                        isPersonal
                          ? handleHideEmptyPersonalSlot(idx)
                          : handleHideEmptyMaschinenSlot(idx)
                      }
                      className="p-1.5 text-slate-400 hover:text-red-700 shrink-0"
                      title="Leeres Feld ausblenden"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={
              mobileGroupTab === 'personal'
                ? visiblePersonalIndices.length >= 7
                : visibleMaschinenIndices.length >= 8
            }
            onClick={
              mobileGroupTab === 'personal'
                ? handleAddPersonalSlot
                : handleAddMaschinenSlot
            }
            className={`w-full inline-flex items-center justify-center gap-1.5 h-9 text-xs font-medium rounded border disabled:opacity-40 transition-colors ${
              mobileGroupTab === 'personal'
                ? 'bg-emerald-100/80 text-emerald-900 border-emerald-300'
                : 'bg-amber-100/80 text-amber-950 border-amber-300'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {mobileGroupTab === 'personal'
              ? 'Personal hinzufügen'
              : 'Gerät hinzufügen'}
          </button>
        </div>

        {renderMobileSection(
          'Ausgeführte Arbeiten',
          'ausgefuehrteArbeiten',
          rapport.ausgefuehrteArbeiten,
          totals.arbeitPersonalSum,
          totals.arbeitMaschinenSum
        )}

        {renderMobileSection(
          'Regiearbeiten',
          'regiearbeiten',
          rapport.regiearbeiten,
          totals.regiePersonalSum,
          totals.regieMaschinenSum
        )}
      </div>

      {/* Betriebs h & Notizen */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
            Ende / Anfang Baustelle Betriebs h !
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Bohrgerät
              </label>
              <input
                type="text"
                value={rapport.betriebsStdBohrgeraet}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    betriebsStdBohrgeraet: e.target.value,
                  }))
                }
                placeholder="z.B. 1245 / 1253"
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hydr. Bagger
              </label>
              <input
                type="text"
                value={rapport.betriebsStdHydrBagger}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    betriebsStdHydrBagger: e.target.value,
                  }))
                }
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Betonpumpe
              </label>
              <input
                type="text"
                value={rapport.betriebsStdBetonpumpe}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    betriebsStdBetonpumpe: e.target.value,
                  }))
                }
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Kompressor
              </label>
              <input
                type="text"
                value={rapport.betriebsStdKompressor}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    betriebsStdKompressor: e.target.value,
                  }))
                }
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-900 mb-1.5">
            Notizen
          </label>
          <textarea
            rows={3}
            value={rapport.notizen}
            onChange={(e) =>
              onUpdate((prev) => ({ ...prev, notizen: e.target.value }))
            }
            placeholder="Besondere Vorkommnisse, Begründung für Wartezeiten, Absprachen..."
            className="w-full p-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
          />
        </div>
      </section>

      {/* Materialeingang */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Materialeingang</h3>
          <button
            type="button"
            onClick={addMaterialRow}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-950"
          >
            <Plus className="w-3.5 h-3.5" />
            Materialzeile hinzufügen
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs min-w-[780px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                <th className="px-2 py-2 text-left font-semibold">Materialeingang</th>
                <th className="px-2 py-2 text-left font-semibold w-32">Lieferschein-Nr</th>
                <th className="px-2 py-2 text-left font-semibold w-20">Einheit</th>
                <th className="px-2 py-2 text-left font-semibold w-24">Menge</th>
                <th className="px-2 py-2 text-left font-semibold">Lieferant</th>
                <th className="px-2 py-2 text-left font-semibold">Transport durch</th>
                <th className="px-2 py-2 text-left font-semibold">Bemerkung</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rapport.materialeingang.map((mat, idx) => (
                <tr key={mat.id}>
                  {(
                    [
                      'material',
                      'lieferscheinNr',
                      'einheit',
                      'menge',
                      'lieferant',
                      'transportDurch',
                      'bemerkung',
                    ] as Array<keyof MaterialEntry>
                  ).map((field) => (
                    <td key={field} className="p-1">
                      <input
                        type="text"
                        value={mat[field]}
                        onChange={(e) =>
                          updateMaterialField(idx, field, e.target.value)
                        }
                        className="w-full h-9 px-2 text-xs bg-slate-50/50 focus:bg-white border border-slate-200 focus:border-blue-700 rounded"
                      />
                    </td>
                  ))}
                  <td className="p-1 text-center">
                    {rapport.materialeingang.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMaterialRow(idx)}
                        className="p-1 text-slate-400 hover:text-red-700"
                        title="Materialzeile entfernen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stunden-Übersicht & Baustellen-Zusammenfassung */}
      <section className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">
            Personalstunden (dieser Rapport):
          </span>
          <span className="font-mono tabular-nums">
            Ausgeführt: <strong>{formatNumber(totals.arbeitPersonalSum)} h</strong>
          </span>
          <span className="font-mono tabular-nums">
            Regie: <strong>{formatNumber(totals.regiePersonalSum)} h</strong>
          </span>
          <span className="font-mono tabular-nums text-blue-900 font-bold">
            Total: {formatNumber(totals.arbeitPersonalSum + totals.regiePersonalSum)} h
          </span>
        </div>

        {onOpenTagesrapportSummary && (
          <button
            type="button"
            onClick={onOpenTagesrapportSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Tagesrapporte zusammenfassen (Positionen & Personen)
          </button>
        )}
      </section>
    </div>
  );
};
