/**
 * Content-type sniffing by magic bytes.
 *
 * A client-supplied `Content-Type` header is attacker-controlled, so an upload
 * allowlist built on it alone is decorative — anyone can label a `.html` or a
 * polyglot script as `image/png`. We read the first bytes of the actual file
 * and only accept it if the real signature is on the allowlist AND agrees with
 * the declared type.
 */

export interface SignatureCheck {
  ok: boolean;
  detectedMime: string | null;
  reason?: string;
}

interface Signature {
  mime: string;
  extensions: string[];
  /** Byte pattern; `null` entries are wildcards. */
  magic: (number | null)[];
  offset?: number;
}

const SIGNATURES: Signature[] = [
  { mime: 'image/jpeg', extensions: ['.jpg', '.jpeg'], magic: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', extensions: ['.png'], magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/gif', extensions: ['.gif'], magic: [0x47, 0x49, 0x46, 0x38] },
  {
    mime: 'image/webp',
    extensions: ['.webp'],
    // "RIFF" .... "WEBP"
    magic: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50],
  },
  { mime: 'application/pdf', extensions: ['.pdf'], magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  // ISO-BMFF (mp4/m4v): "ftyp" box at offset 4.
  { mime: 'video/mp4', extensions: ['.mp4', '.m4v'], magic: [0x66, 0x74, 0x79, 0x70], offset: 4 },
  { mime: 'audio/mpeg', extensions: ['.mp3'], magic: [0x49, 0x44, 0x33] }, // ID3 tag
  { mime: 'audio/mpeg', extensions: ['.mp3'], magic: [0xff, 0xfb] }, // raw MPEG frame
  {
    mime: 'audio/wav',
    extensions: ['.wav'],
    magic: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x41, 0x56, 0x45],
  },
  { mime: 'audio/ogg', extensions: ['.ogg', '.oga'], magic: [0x4f, 0x67, 0x67, 0x53] },
  { mime: 'video/webm', extensions: ['.webm'], magic: [0x1a, 0x45, 0xdf, 0xa3] },
];

/** MIME types a reporter is permitted to attach as evidence. */
export const ALLOWED_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
];

export const ALLOWED_EXTENSIONS: readonly string[] = SIGNATURES.flatMap((s) => s.extensions);

const matches = (buffer: Buffer, sig: Signature): boolean => {
  const offset = sig.offset ?? 0;
  if (buffer.length < offset + sig.magic.length) return false;
  return sig.magic.every((byte, i) => byte === null || buffer[offset + i] === byte);
};

export const detectMimeType = (buffer: Buffer): string | null => {
  const hit = SIGNATURES.find((sig) => matches(buffer, sig));
  return hit ? hit.mime : null;
};

/** Browsers disagree on a handful of aliases; treat these as the same thing. */
const COMPATIBLE: Record<string, string[]> = {
  'image/jpg': ['image/jpeg'],
  'audio/mp3': ['audio/mpeg'],
  'audio/x-wav': ['audio/wav'],
  'audio/wave': ['audio/wav'],
  'video/quicktime': ['video/mp4'],
  'application/octet-stream': [...ALLOWED_MIME_TYPES],
};

const isCompatible = (declared: string, detected: string): boolean =>
  (COMPATIBLE[declared] ?? []).includes(detected);

/**
 * `declaredMime` and `extension` come from the client and are only used to
 * cross-check the sniffed type — never to grant access on their own.
 */
export const verifyFileSignature = (
  buffer: Buffer,
  declaredMime: string,
  extension: string,
): SignatureCheck => {
  const detectedMime = detectMimeType(buffer);

  if (!detectedMime) {
    return { ok: false, detectedMime: null, reason: 'File type could not be recognised.' };
  }
  if (!ALLOWED_MIME_TYPES.includes(detectedMime)) {
    return { ok: false, detectedMime, reason: `Files of type ${detectedMime} are not accepted.` };
  }
  if (!ALLOWED_EXTENSIONS.includes(extension.toLowerCase())) {
    return { ok: false, detectedMime, reason: `The extension ${extension} is not accepted.` };
  }
  // A file whose real content disagrees with its label is exactly the disguise
  // case we are defending against, so reject rather than silently correcting.
  if (declaredMime && declaredMime !== detectedMime && !isCompatible(declaredMime, detectedMime)) {
    return {
      ok: false,
      detectedMime,
      reason: 'The file contents do not match the declared file type.',
    };
  }
  return { ok: true, detectedMime };
};

/**
 * Strips path separators and control characters from a client-supplied name.
 * Filtering by code point rather than a regex keeps the intent obvious and
 * avoids embedding literal control characters in source.
 */
export const sanitiseFileName = (name: string): string => {
  const cleaned = Array.from(name)
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code > 31 && code !== 127;
    })
    .join('')
    .replace(/[/\\]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 200)
    .trim();

  return cleaned || 'evidence';
};
