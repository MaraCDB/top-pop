import { readPngSize } from './png';

interface DeclaredIcon {
  src?: string;
  sizes?: string;
}

const ANY_SITE = 'https://site.invalid';
const PAGE = 'index.html';
const LINK_NAMES = ['manifest', 'apple-touch-icon'] as const;

function findLink(page: string, name: string): string | null {
  const tag = page.match(/<link\b[^>]*>/g)?.find((link) => link.includes(`rel="${name}"`));
  return tag?.match(/\shref="([^"]*)"/)?.[1] ?? null;
}

/**
 * Returns what would stop a phone from installing the published game, one message in Italian for each problem. `files` holds the published files by name, and `base` is the address the game is published under: the server answers with the page of the game also for a file that is not there, so only a look at the files finds what is missing.
 */
export function findInstallProblems(files: ReadonlyMap<string, Uint8Array>, base: string): string[] {
  const textOf = (name: string) => Buffer.from(files.get(name) ?? []).toString('utf8');
  const problems: string[] = [];

  function findFile(label: string, address: string): string | null {
    const { pathname } = new URL(address, ANY_SITE);
    const name = pathname.startsWith(base) ? pathname.slice(base.length) : null;
    if (name === null) problems.push(`${label}: "${address}" non comincia con ${base}`);
    else if (!files.has(name)) problems.push(`${label}: manca il file ${name}`);
    else return name;
    return null;
  }

  function checkIcon(label: string, address: string, sizes: string | null): void {
    const name = findFile(label, address);
    if (name === null) return;
    const size = readPngSize(files.get(name)!);
    if (!size) problems.push(`${name}: non è un PNG`);
    else if (sizes !== null && sizes !== `${size.width}x${size.height}`) problems.push(`${name}: misura ${size.width}x${size.height}, dichiarata ${sizes}`);
  }

  const [manifestLink, touchIconLink] = LINK_NAMES.map((name) => {
    const link = findLink(textOf(PAGE), name);
    if (link === null) problems.push(`${PAGE}: manca il collegamento "${name}"`);
    return link;
  });
  if (touchIconLink !== null) checkIcon(PAGE, touchIconLink, null);

  const manifest = manifestLink === null ? null : findFile(PAGE, manifestLink);
  if (manifestLink === null || manifest === null) return problems;
  let icons: DeclaredIcon[];
  try {
    icons = (JSON.parse(textOf(manifest)) as { icons?: DeclaredIcon[] }).icons ?? [];
  } catch {
    return [...problems, `${manifest}: JSON non valido`];
  }
  if (icons.length === 0) problems.push(`${manifest}: nessuna icona`);
  for (const { src = '', sizes = '' } of icons) checkIcon(manifest, new URL(src, new URL(manifestLink, ANY_SITE)).pathname, sizes);
  return problems;
}
