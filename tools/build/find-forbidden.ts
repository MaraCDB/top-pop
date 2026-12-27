export interface BuiltFile {
  name: string;
  text: string;
  bytes: number;
}

const MAX_TOTAL_BYTES = 5 * 1024 * 1024;
const FORBIDDEN_WORDS = ['top-pop:preview', 'ZodError'];
const EXTERNAL_LOADS = [
  /\bsrc\s*=\s*["'`]?https?:[^"'`\s>]*/,
  /<link\b[^>]*?\shref\s*=\s*["']?https?:[^"'\s>]*/,
  /(?:url\(|@import)\s*["']?https?:[^"')\s;]*/,
  /\b(?:fetch|import)\(\s*["'`]https?:[^"'`)]*/,
];

/**
 * Returns what the published files must not hold, one message in Italian for each problem: the preview of the author, the library of the sheet check, a file that the page would load from another site, or more than 5 MB in all. A link that the player has to press is not a load.
 */
export function findForbidden(files: BuiltFile[]): string[] {
  const problems = files.flatMap(({ name, text }) => [
    ...FORBIDDEN_WORDS.filter((word) => text.includes(word)).map((word) => `${name}: contiene "${word}"`),
    ...EXTERNAL_LOADS.flatMap((pattern) => text.match(pattern)?.[0] ?? []).map((load) => `${name}: carica un file da un altro sito (${load})`),
  ]);
  const total = files.reduce((sum, { bytes }) => sum + bytes, 0);
  if (total > MAX_TOTAL_BYTES) problems.push(`In tutto ${total} byte: il limite è ${MAX_TOTAL_BYTES} (5 MB).`);
  return problems;
}
