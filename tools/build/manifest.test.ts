import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ADDRESS = 'https://lab.maramelchiori.it/top-pop/manifest.json';
const manifest = JSON.parse(readFileSync(join(import.meta.dirname, '../../public/manifest.json'), 'utf8')) as {
  id: string;
  start_url: string;
  scope: string;
  icons: { src: string }[];
  [member: string]: unknown;
};

describe('the manifest of the game', () => {
  it('stays under the address of the game, and not of the whole Lab', () => {
    const addresses = [new URL(manifest.id, new URL(ADDRESS).origin), ...[manifest.start_url, manifest.scope, ...manifest.icons.map(({ src }) => src)].map((address) => new URL(address, ADDRESS))];
    for (const { href } of addresses) expect(href).toMatch(/^https:\/\/lab\.maramelchiori\.it\/top-pop\//);
    expect(new URL(manifest.scope, ADDRESS).pathname).toBe('/top-pop/');
  });

  it('keeps the whole name and leaves the fallback and the orientation to the phone', () => {
    expect(manifest).toMatchObject({ name: 'Top Pop Ville', short_name: 'Top Pop Ville', lang: 'it', display: 'fullscreen' });
    expect(manifest).not.toHaveProperty('display_override');
    expect(manifest).not.toHaveProperty('orientation');
  });
});
