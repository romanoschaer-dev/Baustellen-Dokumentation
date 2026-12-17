import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { Baustelle, Sparte } from '../types/protocol';
import { normalizeSlotArray, SPARTEN_LIST } from '../utils/sparten';
import { SignaturePad } from './SignaturePad';

export interface BaustelleFormValues {
  projekt: string;
  ktr: string;
  firma: string;
  bauteil: string;
  baufuehrer: string;
  bohrgeraet: string;
  injektionspumpe: string;
  bohrmeister: string;
  bohrmeisterUnterschrift: string;
  bohrkroneDurchmesser: string;
  tragglied: string;
  bohrzweck: string;
  defaultSparte: Sparte;
  defaultPersonal: string[];
  defaultMaschinen: string[];
}

interface BaustelleModalProps {
  isOpen: boolean;
  editingBaustelle: Baustelle | null;
  onClose: () => void;
  onSave: (values: BaustelleFormValues) => void;
}

const emptyForm: BaustelleFormValues = {
  projekt: '',
  ktr: '',
  firma: 'Ghelma AG Spezialtiefbau',
  bauteil: '',
  baufuehrer: '',
  bohrgeraet: '',
  injektionspumpe: '',
  bohrmeister: '',
  bohrmeisterUnterschrift: '',
  bohrkroneDurchmesser: '',
  tragglied: '',
  bohrzweck: '',
  defaultSparte: 'Anker',
  defaultPersonal: Array.from({ length: 7 }, () => ''),
  defaultMaschinen: Array.from({ length: 8 }, () => ''),
};

export const BaustelleModal: React.FC<BaustelleModalProps> = ({
  isOpen,
  editingBaustelle,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<BaustelleFormValues>(emptyForm);
  const [error, setError] = useState<string>('');
  const [showTagesrapportDefaults, setShowTagesrapportDefaults] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBaustelle) {
      setForm({
        projekt: editingBaustelle.projekt,
        ktr: editingBaustelle.ktr,
        firma: editingBaustelle.firma || 'Ghelma AG Spezialtiefbau',
        bauteil: editingBaustelle.bauteil || '',
        baufuehrer: editingBaustelle.baufuehrer || '',
        bohrgeraet: editingBaustelle.bohrgeraet,
        injektionspumpe: editingBaustelle.injektionspumpe,
        bohrmeister: editingBaustelle.bohrmeister,
        bohrmeisterUnterschrift: editingBaustelle.bohrmeisterUnterschrift || '',
        bohrkroneDurchmesser: editingBaustelle.bohrkroneDurchmesser,
        tragglied: editingBaustelle.tragglied,
        bohrzweck: editingBaustelle.bohrzweck,
        defaultSparte: editingBaustelle.defaultSparte || 'Anker',
        defaultPersonal: normalizeSlotArray(editingBaustelle.defaultPersonal, 7),
        defaultMaschinen: normalizeSlotArray(editingBaustelle.defaultMaschinen, 8),
      });
    } else {
      setForm({
        ...emptyForm,
        defaultPersonal: Array.from({ length: 7 }, () => ''),
        defaultMaschinen: Array.from({ length: 8 }, () => ''),
      });
    }
    setError('');
  }, [isOpen, editingBaustelle]);

  if (!isOpen) return null;

  const updateField = (
    key: Exclude<keyof BaustelleFormValues, 'defaultPersonal' | 'defaultMaschinen' | 'defaultSparte'>,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const updatePersonalSlot = (idx: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.defaultPersonal];
      next[idx] = value;
      return { ...prev, defaultPersonal: next };
    });
  };

  const updateMaschinenSlot = (idx: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.defaultMaschinen];
      next[idx] = value;
      return { ...prev, defaultMaschinen: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const required: Array<[Exclude<keyof BaustelleFormValues, 'defaultPersonal' | 'defaultMaschinen' | 'defaultSparte'>, string]> = [
      ['projekt', 'Projektname'],
      ['ktr', 'KTR-Nummer'],
      ['bohrgeraet', 'Bohrgerät'],
      ['injektionspumpe', 'Injektionspumpe'],
      ['bohrmeister', 'Bohrmeister'],
      ['bohrkroneDurchmesser', 'Bohrkronendurchmesser'],
      ['tragglied', 'Tragglied'],
      ['bohrzweck', 'Bohrzweck'],
    ];

    const missing = required
      .filter(([key]) => !form[key].trim())
      .map(([, label]) => label);

    if (missing.length > 0) {
      setError(`Bitte alle Pflichtfelder ausfüllen: ${missing.join(', ')}`);
      return;
    }

    onSave({
      ...form,
      projekt: form.projekt.trim(),
      ktr: form.ktr.trim(),
      firma: form.firma.trim() || 'Ghelma AG Spezialtiefbau',
      bauteil: form.bauteil.trim() || form.bohrzweck.trim(),
      baufuehrer: form.baufuehrer.trim(),
      bohrgeraet: form.bohrgeraet.trim(),
      injektionspumpe: form.injektionspumpe.trim(),
      bohrmeister: form.bohrmeister.trim(),
      bohrmeisterUnterschrift: form.bohrmeisterUnterschrift,
      bohrkroneDurchmesser: form.bohrkroneDurchmesser.trim(),
      tragglied: form.tragglied.trim(),
      bohrzweck: form.bohrzweck.trim(),
      defaultSparte: form.defaultSparte,
      defaultPersonal: form.defaultPersonal.map((s) => s.trim()),
      defaultMaschinen: form.defaultMaschinen.map((s) => s.trim()),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="baustelle-modal-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="baustelle-modal-title" className="text-lg font-semibold text-slate-900">
              {editingBaustelle ? 'Baustelle bearbeiten' : 'Neue Baustelle eröffnen'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stammdaten und Standardwerte werden automatisch für neue Bohrprotokolle und Tagesrapporte übernommen.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700"
            aria-label="Dialog schliessen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Projektname <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.projekt}
                onChange={(e) => updateField('projekt', e.target.value)}
                placeholder="z.B. Uetendorf, Umbau Hohlengasse 2"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                KTR-Nummer <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.ktr}
                onChange={(e) => updateField('ktr', e.target.value)}
                placeholder="z.B. 51006"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bohrgerät <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.bohrgeraet}
                onChange={(e) => updateField('bohrgeraet', e.target.value)}
                placeholder="z.B. BB7000"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Injektionspumpe <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.injektionspumpe}
                onChange={(e) => updateField('injektionspumpe', e.target.value)}
                placeholder="z.B. Mungg"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bohrmeister <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.bohrmeister}
                onChange={(e) => updateField('bohrmeister', e.target.value)}
                placeholder="z.B. Cruz Pinto Victor"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bohrkronendurchmesser (Ø) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.bohrkroneDurchmesser}
                onChange={(e) => updateField('bohrkroneDurchmesser', e.target.value)}
                placeholder="z.B. 114mm"
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tragglied <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.tragglied}
                onChange={(e) => updateField('tragglied', e.target.value)}
                placeholder="z.B. R51/15"
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bohrzweck <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={form.bohrzweck}
                onChange={(e) => updateField('bohrzweck', e.target.value)}
                placeholder="z.B. Anker oder Mikropfahl"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bauteil (optional)
              </label>
              <input
                type="text"
                value={form.bauteil}
                onChange={(e) => updateField('bauteil', e.target.value)}
                placeholder="Standard: wie Bohrzweck"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bauführer (optional)
              </label>
              <input
                type="text"
                value={form.baufuehrer}
                onChange={(e) => updateField('baufuehrer', e.target.value)}
                placeholder="Name Bauführer"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Unternehmen
              </label>
              <input
                type="text"
                value={form.firma}
                onChange={(e) => updateField('firma', e.target.value)}
                placeholder="Ghelma AG Spezialtiefbau"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          {/* Standardwerte für Tagesrapporte */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTagesrapportDefaults((prev) => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Standardwerte für Tagesrapporte (Personal, Maschinen & Sparte)
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Werden bei jedem neuen Tagesrapport vorbelegt und können dort jederzeit angepasst werden.
                </div>
              </div>
              {showTagesrapportDefaults ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showTagesrapportDefaults && (
              <div className="p-4 space-y-4 bg-white border-t border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Standard-Sparte
                  </label>
                  <select
                    value={form.defaultSparte}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        defaultSparte: e.target.value as Sparte,
                      }))
                    }
                    className="w-full sm:w-72 h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                  >
                    {SPARTEN_LIST.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-700">
                      Standard-Personal (bis zu 7 Namen)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {form.defaultPersonal.map((name, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={name}
                          onChange={(e) => updatePersonalSlot(idx, e.target.value)}
                          placeholder={`Personal ${idx + 1}`}
                          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-700">
                      Standard-Maschinen (bis zu 8 Typen)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {form.defaultMaschinen.map((name, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={name}
                          onChange={(e) => updateMaschinenSlot(idx, e.target.value)}
                          placeholder={`Maschine ${idx + 1}`}
                          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <SignaturePad
              value={form.bohrmeisterUnterschrift}
              onChange={(dataUrl) => updateField('bohrmeisterUnterschrift', dataUrl)}
              label="Unterschrift Bohrmeister / Polier (wird in alle Protokolle & Tagesrapporte übernommen)"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              {editingBaustelle ? 'Änderungen speichern' : 'Baustelle eröffnen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
