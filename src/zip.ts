/**
 * Minimal, dependency-free ZIP archive writer.
 *
 * Uses the "store" (no compression) method, which keeps the implementation
 * small and avoids pulling in a deflate implementation. This is fully valid
 * per the ZIP spec and every major unzip tool (including VS Code's own
 * extension installer) supports it.
 */

export type ZipEntry = {
  path: string;
  data: Uint8Array | string;
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toBytes(input: Uint8Array | string): Uint8Array {
  return typeof input === "string" ? new TextEncoder().encode(input) : input;
}

/** DOS date/time encoding for the ZIP local/central headers (fixed epoch is fine here). */
const DOS_TIME = 0;
const DOS_DATE = ((1980 - 1980) << 9) | (1 << 5) | 1;

function writeUint32LE(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value, true);
}
function writeUint16LE(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value, true);
}

/** Builds a ZIP archive (Uint8Array) from a flat list of entries. */
export function createZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const fileChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const data = toBytes(entry.data);
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    writeUint32LE(lv, 0, 0x04034b50); // local file header signature
    writeUint16LE(lv, 4, 20); // version needed
    writeUint16LE(lv, 6, 0); // flags
    writeUint16LE(lv, 8, 0); // compression: store
    writeUint16LE(lv, 10, DOS_TIME);
    writeUint16LE(lv, 12, DOS_DATE);
    writeUint32LE(lv, 14, crc);
    writeUint32LE(lv, 18, data.length); // compressed size
    writeUint32LE(lv, 22, data.length); // uncompressed size
    writeUint16LE(lv, 26, nameBytes.length);
    writeUint16LE(lv, 28, 0); // extra field length
    localHeader.set(nameBytes, 30);

    fileChunks.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    writeUint32LE(cv, 0, 0x02014b50); // central directory header signature
    writeUint16LE(cv, 4, 20); // version made by
    writeUint16LE(cv, 6, 20); // version needed
    writeUint16LE(cv, 8, 0); // flags
    writeUint16LE(cv, 10, 0); // compression: store
    writeUint16LE(cv, 12, DOS_TIME);
    writeUint16LE(cv, 14, DOS_DATE);
    writeUint32LE(cv, 16, crc);
    writeUint32LE(cv, 20, data.length);
    writeUint32LE(cv, 24, data.length);
    writeUint16LE(cv, 28, nameBytes.length);
    writeUint16LE(cv, 30, 0); // extra field length
    writeUint16LE(cv, 32, 0); // comment length
    writeUint16LE(cv, 34, 0); // disk number start
    writeUint16LE(cv, 36, 0); // internal attributes
    writeUint32LE(cv, 38, 0); // external attributes
    writeUint32LE(cv, 42, offset); // relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);

    offset += localHeader.length + data.length;
  }

  const centralStart = offset;
  let centralSize = 0;
  for (const chunk of centralChunks) centralSize += chunk.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  writeUint32LE(ev, 0, 0x06054b50); // end of central directory signature
  writeUint16LE(ev, 4, 0); // disk number
  writeUint16LE(ev, 6, 0); // disk with central directory
  writeUint16LE(ev, 8, entries.length); // entries on this disk
  writeUint16LE(ev, 10, entries.length); // total entries
  writeUint32LE(ev, 12, centralSize);
  writeUint32LE(ev, 16, centralStart);
  writeUint16LE(ev, 20, 0); // comment length

  const total =
    fileChunks.reduce((sum, c) => sum + c.length, 0) +
    centralSize +
    endRecord.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of fileChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(endRecord, pos);

  return out;
}
