import { crc32, deflateSync, inflateSync } from 'node:zlib';

export interface Picture {
  width: number;
  height: number;
  pixels: Uint8Array;
}

export const CHANNELS = 4;

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HEADER_BYTES = 13;
const FIRST_CHUNK = SIGNATURE.length;
const RGBA_8_BIT = [8, 6, 0, 0, 0];
const PAETH = 4;

function nearestOf(left: number, above: number, corner: number): number {
  const guess = left + above - corner;
  const [toLeft, toAbove, toCorner] = [Math.abs(guess - left), Math.abs(guess - above), Math.abs(guess - corner)];
  if (toLeft <= toAbove && toLeft <= toCorner) return left;
  return toAbove <= toCorner ? above : corner;
}

const PREDICTIONS: ((left: number, above: number, corner: number) => number)[] = [
  () => 0,
  (left) => left,
  (_, above) => above,
  (left, above) => Math.floor((left + above) / 2),
  nearestOf,
];

function predict(filter: number, pixels: Uint8Array, index: number, column: number, rowBytes: number): number {
  const left = column >= CHANNELS ? pixels[index - CHANNELS] : 0;
  const above = index >= rowBytes ? pixels[index - rowBytes] : 0;
  const corner = column >= CHANNELS && index >= rowBytes ? pixels[index - rowBytes - CHANNELS] : 0;
  return PREDICTIONS[filter](left, above, corner);
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const framed = Buffer.alloc(body.length + 8);
  framed.writeUInt32BE(data.length, 0);
  body.copy(framed, 4);
  framed.writeUInt32BE(crc32(body), body.length + 4);
  return framed;
}

/**
 * Returns the width and the height written in a PNG file, or null when the content is something else.
 */
export function readPngSize(file: Uint8Array): { width: number; height: number } | null {
  const bytes = Buffer.from(file);
  const isPng = bytes.length >= FIRST_CHUNK + 8 + HEADER_BYTES && bytes.subarray(0, FIRST_CHUNK).equals(SIGNATURE) && bytes.toString('latin1', FIRST_CHUNK + 4, FIRST_CHUNK + 8) === 'IHDR';
  return isPng ? { width: bytes.readUInt32BE(FIRST_CHUNK + 8), height: bytes.readUInt32BE(FIRST_CHUNK + 12) } : null;
}

/**
 * Reads a PNG file into rows of red, green, blue and alpha. It reads only the kind of the logo: 8 bits, with transparency, not interlaced.
 */
export function decodePng(file: Uint8Array): Picture {
  const size = readPngSize(file);
  if (!size) throw new Error('Il file non è un PNG.');
  const bytes = Buffer.from(file);
  if (!bytes.subarray(FIRST_CHUNK + 16, FIRST_CHUNK + 8 + HEADER_BYTES).equals(Buffer.from(RGBA_8_BIT))) {
    throw new Error('Serve un PNG a 8 bit con trasparenza e non interlacciato.');
  }

  const data: Buffer[] = [];
  let position = FIRST_CHUNK;
  while (position < bytes.length) {
    const length = bytes.readUInt32BE(position);
    if (bytes.toString('latin1', position + 4, position + 8) === 'IDAT') data.push(bytes.subarray(position + 8, position + 8 + length));
    position += length + 12;
  }

  const rows = inflateSync(Buffer.concat(data));
  const rowBytes = size.width * CHANNELS;
  const pixels = new Uint8Array(rowBytes * size.height);
  for (let index = 0; index < pixels.length; index += 1) {
    const row = Math.floor(index / rowBytes);
    const filter = rows[row * (rowBytes + 1)];
    pixels[index] = rows[index + row + 1] + predict(filter, pixels, index, index % rowBytes, rowBytes);
  }
  return { ...size, pixels };
}

/**
 * Writes a picture as a PNG file.
 */
export function encodePng({ width, height, pixels }: Picture): Buffer {
  const header = Buffer.alloc(HEADER_BYTES);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set(RGBA_8_BIT, 8);

  const rowBytes = width * CHANNELS;
  const rows = Buffer.alloc((rowBytes + 1) * height);
  for (let index = 0; index < pixels.length; index += 1) {
    const row = Math.floor(index / rowBytes);
    rows[row * (rowBytes + 1)] = PAETH;
    rows[index + row + 1] = pixels[index] - predict(PAETH, pixels, index, index % rowBytes, rowBytes);
  }
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
