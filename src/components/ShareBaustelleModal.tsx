import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Mail,
  Send,
  Share2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Baustelle, Protocol, SpuelbohrProtocol, Tagesrapport } from '../types/protocol';
import {
  buildProjectSharePayload,
  createShareUrl,
  downloadProjectShareFile,
} from '../utils/share';

interface ShareBaustelleModalProps {
  isOpen: boolean;
  baustelle: Baustelle;
  protocols: Protocol[];
  tagesrapporte: Tagesrapport[];
  spuelbohrProtocols: SpuelbohrProtocol[];
  onClose: () => void;
}

export const ShareBaustelleModal: React.FC<ShareBaustelleModalProps> = ({
  isOpen,
  baustelle,
  protocols,
  tagesrapporte,
  spuelbohrProtocols,
  onClose,
}) => {
  const [includeProtocols, setIncludeProtocols] = useState(true);
  const [includeSignature, setIncludeSignature] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const hasSignature = Boolean(
    baustelle.bohrmeisterUnterschrift ||
      protocols.some((p) => p.header.bohrmeisterUnterschrift)
  );

  const totalDocsCount =
    protocols.length + tagesrapporte.length + spuelbohrProtocols.length;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsGenerating(true);
    setCopied(false);

    const payload = buildProjectSharePayload(baustelle, protocols, {
      includeProtocols,
      includeSignature,
      tagesrapporte,
      spuelbohrProtocols,
    });

    createShareUrl(payload)
      .then((url) => {
        if (active) {
          setShareUrl(url);
        }
      })
      .finally(() => {
        if (active) {
          setIsGenerating(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    isOpen,
    baustelle,
    protocols,
    tagesrapporte,
    spuelbohrProtocols,
    includeProtocols,
    includeSignature,
  ]);

  if (!isOpen) return null;

  const isVeryLongUrl = shareUrl.length > 16000;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: `Baustellen-Rapportierung: ${baustelle.projekt} (KTR ${baustelle.ktr})`,
        text: `Baustelle "${baustelle.projekt}" (KTR ${baustelle.ktr}) öffnen:`,
        url: shareUrl,
      });
    } catch {
      // User cancelled native share
    }
  };

  const handleDownloadFile = () => {
    const payload = buildProjectSharePayload(baustelle, protocols, {
      includeProtocols,
      includeSignature,
      tagesrapporte,
      spuelbohrProtocols,
    });
    downloadProjectShareFile(payload);
  };

  const mailtoSubject = encodeURIComponent(
    `Ankerprotokoll Baustelle: ${baustelle.projekt} (KTR ${baustelle.ktr})`
  );
  const mailtoBody = encodeURIComponent(
    `Hallo,\n\nhier ist die Baustelle "${baustelle.projekt}" (KTR ${baustelle.ktr}) für das Ankerprotokoll.\n\nLink auf dem Smartphone oder Tablet öffnen:\n${shareUrl}\n`
  );
  const mailtoHref = `mailto:?subject=${mailtoSubject}&body=${mailtoBody}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-site-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <h2
              id="share-site-title"
              className="text-base sm:text-lg font-semibold text-slate-900 truncate"
            >
              Projekt an Mitarbeiter senden
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {baustelle.projekt} · <span className="font-mono">KTR {baustelle.ktr}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors shrink-0"
            aria-label="Dialog schliessen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Senden Sie die erfasste Baustelle direkt aus dem Büro an einen Mitarbeiter auf der
            Baustelle. Beim Öffnen des Links oder der Projekt-Datei wird das Projekt lokal auf
            dem Gerät übernommen.
          </p>

          {/* Project preview card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500">Bohrgerät:</span>{' '}
              <span className="font-medium text-slate-900">{baustelle.bohrgeraet || '—'}</span>
            </div>
            <div>
              <span className="text-slate-500">Injektionspumpe:</span>{' '}
              <span className="font-medium text-slate-900">
                {baustelle.injektionspumpe || '—'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Bohrmeister:</span>{' '}
              <span className="font-medium text-slate-900">{baustelle.bohrmeister || '—'}</span>
            </div>
            <div>
              <span className="text-slate-500">Tragglied / Krone:</span>{' '}
              <span className="font-mono font-medium text-slate-900">
                {baustelle.tragglied || '—'} · {baustelle.bohrkroneDurchmesser || '—'}
              </span>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={includeProtocols}
                onChange={(e) => setIncludeProtocols(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-800 focus:ring-blue-700"
              />
              <span className="text-slate-800 font-medium">
                Bestehende Dokumente mitsenden ({totalDocsCount})
              </span>
            </label>

            {hasSignature && (
              <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-800 focus:ring-blue-700"
                />
                <span className="text-slate-800 font-medium">
                  Bohrmeister-Unterschrift mitsenden
                </span>
              </label>
            )}
          </div>

          {/* Link section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="share-url-input"
                className="text-xs font-semibold text-slate-800"
              >
                Projekt-Link (z.B. für WhatsApp, Teams oder E-Mail)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {isGenerating ? 'Wird erstellt...' : `${shareUrl.length} Zeichen`}
              </span>
            </div>

            <div className="flex items-stretch gap-2">
              <input
                id="share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 h-11 px-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-blue-700"
              />
              <button
                type="button"
                disabled={!shareUrl || isGenerating}
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 h-11 px-4 text-xs font-medium text-white bg-blue-800 rounded-md hover:bg-blue-900 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Kopiert' : 'Link kopieren'}
              </button>
            </div>

            {isVeryLongUrl && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Der Link ist aufgrund vieler Daten oder der Unterschrift sehr lang. Falls Ihr
                  Messenger den Link kürzt, senden Sie bitte die Projekt-Datei (.anker.json).
                </span>
              </div>
            )}
          </div>

          {/* Direct send buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {canNativeShare && (
              <button
                type="button"
                disabled={!shareUrl || isGenerating}
                onClick={handleNativeShare}
                className="inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-blue-800" />
                Über Gerät teilen (WhatsApp / Mail)
              </button>
            )}

            <a
              href={isVeryLongUrl ? undefined : mailtoHref}
              onClick={(e) => {
                if (!shareUrl || isVeryLongUrl) {
                  e.preventDefault();
                }
              }}
              aria-disabled={!shareUrl || isVeryLongUrl}
              className={`inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${
                !shareUrl || isVeryLongUrl
                  ? 'text-slate-400 bg-slate-100 border-slate-200 pointer-events-none'
                  : 'text-slate-800 bg-white border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Mail className="w-4 h-4 text-slate-600" />
              Per E-Mail-Link senden
            </a>

            <button
              type="button"
              onClick={handleDownloadFile}
              className={`inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap ${
                canNativeShare ? 'sm:col-span-2' : ''
              }`}
            >
              <FileDown className="w-4 h-4 text-slate-600" />
              Als Projekt-Datei herunterladen (.anker.json)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <Send className="w-3.5 h-3.5" />
            Mitarbeiter öffnet den Link oder lädt die Datei über «Datei laden»
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Schliessen
          </button>
        </div>
      </div>
    </div>
  );
};
