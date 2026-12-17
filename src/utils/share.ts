import { Baustelle, Protocol, SpuelbohrProtocol, Tagesrapport } from '../types/protocol';

export interface ProjectSharePayload {
  type: 'ankerprotokoll_project_v1';
  sentAt: string;
  baustelle: Baustelle;
  protocols: Protocol[];
  tagesrapporte?: Tagesrapport[];
  spuelbohrProtocols?: SpuelbohrProtocol[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressString(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    await writer.write(encoded);
    await writer.close();
    const buffer = await new Response(cs.readable).arrayBuffer();
    return `gz.${bytesToBase64Url(new Uint8Array(buffer))}`;
  }
  return `raw.${bytesToBase64Url(encoded)}`;
}

async function decompressString(token: string): Promise<string> {
  if (token.startsWith('gz.') && typeof DecompressionStream !== 'undefined') {
    const bytes = base64UrlToBytes(token.slice(3));
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    await writer.write(new Uint8Array(bytes));
    await writer.close();
    const buffer = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder().decode(buffer);
  }
  if (token.startsWith('raw.')) {
    const bytes = base64UrlToBytes(token.slice(4));
    return new TextDecoder().decode(bytes);
  }
  // Legacy raw fallback
  const bytes = base64UrlToBytes(token);
  return new TextDecoder().decode(bytes);
}

export function buildProjectSharePayload(
  baustelle: Baustelle,
  siteProtocols: Protocol[],
  options: {
    includeProtocols: boolean;
    includeSignature: boolean;
    tagesrapporte?: Tagesrapport[];
    spuelbohrProtocols?: SpuelbohrProtocol[];
  }
): ProjectSharePayload {
  const cleanSite: Baustelle = {
    ...baustelle,
    bohrmeisterUnterschrift: options.includeSignature
      ? baustelle.bohrmeisterUnterschrift
      : undefined,
  };

  const cleanProtocols: Protocol[] = options.includeProtocols
    ? siteProtocols.map((p) => ({
        ...p,
        header: {
          ...p.header,
          bohrmeisterUnterschrift: options.includeSignature
            ? p.header.bohrmeisterUnterschrift
            : undefined,
        },
      }))
    : [];

  const cleanTagesrapporte: Tagesrapport[] = options.includeProtocols
    ? options.tagesrapporte ?? []
    : [];

  const cleanSpuelbohr: SpuelbohrProtocol[] = options.includeProtocols
    ? (options.spuelbohrProtocols ?? []).map((p) => ({
        ...p,
        header: {
          ...p.header,
          bohrmeisterUnterschrift: options.includeSignature
            ? p.header.bohrmeisterUnterschrift
            : undefined,
        },
      }))
    : [];

  return {
    type: 'ankerprotokoll_project_v1',
    sentAt: new Date().toISOString(),
    baustelle: cleanSite,
    protocols: cleanProtocols,
    tagesrapporte: cleanTagesrapporte,
    spuelbohrProtocols: cleanSpuelbohr,
  };
}

export async function createShareUrl(payload: ProjectSharePayload): Promise<string> {
  const json = JSON.stringify(payload);
  const token = await compressString(json);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#projekt=${token}`;
}

export async function parseShareUrlHash(
  hash: string
): Promise<ProjectSharePayload | null> {
  if (!hash || !hash.includes('projekt=')) return null;
  try {
    const clean = hash.startsWith('#') ? hash.slice(1) : hash;
    const params = new URLSearchParams(clean);
    const token = params.get('projekt');
    if (!token) return null;
    const json = await decompressString(token);
    const parsed = JSON.parse(json) as ProjectSharePayload;
    if (
      parsed?.type === 'ankerprotokoll_project_v1' &&
      parsed.baustelle &&
      Array.isArray(parsed.protocols)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function downloadProjectShareFile(payload: ProjectSharePayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const ktr = (payload.baustelle.ktr || 'KTR').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const name = (payload.baustelle.projekt || 'Projekt')
    .replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g, '_')
    .slice(0, 40);
  a.href = url;
  a.download = `Projekt_${ktr}_${name}.anker.json`;
  a.click();
  URL.revokeObjectURL(url);
}
