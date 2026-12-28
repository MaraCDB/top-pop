import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { drawIcon } from './build/icons';
import { decodePng, encodePng } from './build/png';

const SUN = [0xff, 0xc6, 0x29] as const;
const ICONS = [
  { name: 'icon-192', size: 192, isMaskable: false },
  { name: 'icon-512', size: 512, isMaskable: false },
  { name: 'icon-maskable-512', size: 512, isMaskable: true },
  { name: 'apple-touch-icon', size: 180, isMaskable: false },
];

const pathOf = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));
const logo = decodePng(readFileSync(pathOf('../assets/logo-TopPop.png')));

for (const { name, ...shape } of ICONS) {
  const file = encodePng(drawIcon(logo, shape, SUN));
  writeFileSync(pathOf(`../public/icons/${name}.png`), file);
  console.log(`${name}.png: ${shape.size}x${shape.size}, ${file.byteLength} byte.`);
}
