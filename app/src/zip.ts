// Minimal ZIP reader — just enough for Office Open XML (docx/xlsx):
// stored + deflate entries, looked up by exact name. No dependencies:
// inflation uses the platform's DecompressionStream.
export class ZipError extends Error {}

function u16(view: DataView, off: number): number {
  return view.getUint16(off, true);
}

function u32(view: DataView, off: number): number {
  return view.getUint32(off, true);
}

function decodeName(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new ZipError("zip decompression (DecompressionStream) is not available in this webview");
  }
  const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(
    new DecompressionStream("deflate-raw"),
  );
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Extract a subset of entries from a ZIP archive.
 * @param data whole .zip/.docx/.xlsx file
 * @param want called per entry name; return true to inflate it
 */
export async function unzipEntries(
  data: Uint8Array,
  want: (name: string) => boolean,
): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  if (data.length < 22) throw new ZipError("not a zip file (too small)");
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  // Locate End Of Central Directory (scan last 64KB + 22).
  const EOCD = 0x06054b50;
  let eocd = -1;
  const scanFrom = Math.max(0, data.length - 65557);
  for (let i = data.length - 22; i >= scanFrom; i--) {
    if (u32(view, i) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ZipError("not a zip file (EOCD not found)");
  const cdCount = u16(view, eocd + 10);
  let cdOff = u32(view, eocd + 16);

  const CEN = 0x02014b50;
  const LOC = 0x04034b50;
  for (let n = 0; n < cdCount; n++) {
    if (u32(view, cdOff) !== CEN) throw new ZipError("zip central directory is corrupt");
    const method = u16(view, cdOff + 10);
    const compSize = u32(view, cdOff + 20);
    const nameLen = u16(view, cdOff + 28);
    const extraLen = u16(view, cdOff + 30);
    const commentLen = u16(view, cdOff + 32);
    const localOff = u32(view, cdOff + 42);
    const name = decodeName(data.subarray(cdOff + 46, cdOff + 46 + nameLen));
    cdOff += 46 + nameLen + extraLen + commentLen;

    if (!want(name)) continue;
    if (u32(view, localOff) !== LOC) throw new ZipError(`zip local header missing for ${name}`);
    const locNameLen = u16(view, localOff + 26);
    const locExtraLen = u16(view, localOff + 28);
    const start = localOff + 30 + locNameLen + locExtraLen;
    const raw = data.subarray(start, start + compSize);
    if (method === 0) {
      out.set(name, raw.slice());
    } else if (method === 8) {
      out.set(name, await inflateRaw(raw));
    } else {
      throw new ZipError(`unsupported zip compression method ${method} for ${name}`);
    }
  }
  return out;
}
