import { describe, expect, it } from 'vitest';
import { findInstallProblems } from './find-install-problems';
import { encodePng } from './png';

const BASE = '/top-pop/';
const png = (size: number) => encodePng({ width: size, height: size, pixels: new Uint8Array(size * size * 4) });
const text = (content: string) => Buffer.from(content);
const page = (base: string) => text(`<link rel="icon" href="data:," /><link rel="manifest" href="${base}manifest.json" /><link rel="apple-touch-icon" href="${base}icons/apple.png" />`);
const manifest = (...icons: unknown[]) => text(JSON.stringify({ icons }));
const small = { src: 'icons/small.png', sizes: '4x4' };

function published(changes: Record<string, Uint8Array | null> = {}) {
  const files: Record<string, Uint8Array | null> = { 'index.html': page(BASE), 'manifest.json': manifest(small), 'icons/small.png': png(4), 'icons/apple.png': png(3), ...changes };
  return new Map(Object.entries(files).filter((entry): entry is [string, Uint8Array] => entry[1] !== null));
}

describe('findInstallProblems', () => {
  it.each([BASE, '/'])('stays silent when everything is there, under %s', (base) => {
    expect(findInstallProblems(published({ 'index.html': page(base) }), base)).toEqual([]);
  });

  it.each([
    ['a page without links', { 'index.html': text('<title>Gioco</title>') }, ['manca il collegamento "manifest"', 'manca il collegamento "apple-touch-icon"']],
    ['links that leave the address of the game', { 'index.html': page('/') }, ['"/icons/apple.png" non comincia con /top-pop/', '"/manifest.json" non comincia con /top-pop/']],
    ['a manifest that is not there', { 'manifest.json': null }, ['manca il file manifest.json']],
    ['a manifest that cannot be read', { 'manifest.json': text('<!doctype html>') }, ['manifest.json: JSON non valido']],
    ['a manifest without icons', { 'manifest.json': text('{}') }, ['manifest.json: nessuna icona']],
    ['an icon that is not there', { 'icons/small.png': null }, ['manifest.json: manca il file icons/small.png']],
    ['an icon outside the game', { 'manifest.json': manifest({ ...small, src: '/icons/small.png' }) }, ['"/icons/small.png" non comincia con /top-pop/']],
    ['an icon that is a page', { 'icons/small.png': text('<!doctype html>') }, ['icons/small.png: non è un PNG']],
    ['an icon of another size', { 'icons/small.png': png(5) }, ['icons/small.png: misura 5x5, dichiarata 4x4']],
    ['an iPhone icon that is not there', { 'icons/apple.png': null }, ['index.html: manca il file icons/apple.png']],
  ])('finds %s', (_, changes, expected) => {
    const problems = findInstallProblems(published(changes), BASE);
    expect(problems).toHaveLength(expected.length);
    expected.forEach((message, index) => expect(problems[index]).toContain(message));
  });
});
