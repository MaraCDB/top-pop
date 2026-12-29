import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const gameFolder = join(root, 'public/flower-shop');

describe('the copy of the flower shop game', () => {
  it('comes from the same commit as its bridge', () => {
    const { commit } = JSON.parse(readFileSync(join(gameFolder, 'VERSION.json'), 'utf8')) as { commit: string };
    const [firstLine] = readFileSync(join(root, 'src/flower-shop/flower-shop-bridge.ts'), 'utf8').split('\n');
    const bridgeCommit = /^\/\/ Copied from fiori ([0-9a-f]{7,40}):/.exec(firstLine)?.[1];

    expect(bridgeCommit).toBeTruthy();
    expect(commit.startsWith(bridgeCommit!)).toBe(true);
  });

  it('has its page and the pictures of all the plants', () => {
    expect(existsSync(join(gameFolder, 'index.html'))).toBe(true);
    const pictures = readdirSync(join(gameFolder, 'flowers'));
    expect(pictures).toHaveLength(120);
    expect(pictures.filter((name) => !name.endsWith('.svg'))).toEqual([]);
  });
});
