import { crc32, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { decodePng, encodePng, readPngSize, type Picture } from './png';

const picture: Picture = {
  width: 3,
  height: 2,
  pixels: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 12, 34, 56, 78, 200, 100, 50, 25, 1, 2, 3, 4]),
};

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const [length, check] = [data.length, crc32(body)].map((value) => {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
  });
  return Buffer.concat([length, body, check]);
}

function writeByHand(rows: number[], kind = [8, 6, 0, 0, 0]): Buffer {
  const data = deflateSync(Buffer.from(rows));
  const header = Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, ...kind]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('tEXt', Buffer.from('note')),
    chunk('IDAT', data.subarray(0, 5)),
    chunk('IDAT', data.subarray(5)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('the PNG files', () => {
  it('come back as they were written', () => {
    expect(decodePng(encodePng(picture))).toEqual(picture);
  });

  it.each([
    ['none', 0, [50, 60, 70, 80, 90, 100, 110, 120]],
    ['left', 1, [50, 60, 70, 80, 40, 40, 40, 40]],
    ['above', 2, [40, 40, 40, 40, 40, 40, 40, 40]],
    ['average', 3, [45, 50, 55, 60, 40, 40, 40, 40]],
    ['nearest', 4, [40, 40, 40, 40, 40, 40, 40, 40]],
  ])('are read with the filter %s, in more than one part', (_, filter, row) => {
    const first = [10, 20, 30, 40, 50, 60, 70, 80];
    const { width, height, pixels } = decodePng(writeByHand([0, ...first, filter, ...row]));
    expect([width, height]).toEqual([2, 2]);
    expect([...pixels.subarray(0, 8)]).toEqual(first);
    expect([...pixels.subarray(8)]).toEqual([50, 60, 70, 80, 90, 100, 110, 120]);
  });

  it('tell their size, and other files have none', () => {
    expect(readPngSize(encodePng(picture))).toEqual({ width: 3, height: 2 });
    expect(readPngSize(Buffer.from('<!doctype html><html lang="it"><head></head></html>'))).toBeNull();
    expect(readPngSize(new Uint8Array())).toBeNull();
  });

  it('are refused when they are of another kind', () => {
    expect(() => decodePng(Buffer.from('logo'))).toThrow('non è un PNG');
    expect(() => decodePng(writeByHand([], [8, 2, 0, 0, 0]))).toThrow('8 bit');
    expect(() => decodePng(writeByHand([], [8, 6, 0, 0, 1]))).toThrow('interlacciato');
  });
});
