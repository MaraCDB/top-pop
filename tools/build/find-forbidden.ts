export interface BuiltFile {
  name: string;
  text: string;
  bytes: number;
}

const MAX_TOTAL_BYTES = 5 * 1024 * 1024;
const FORBIDDEN_WORDS = ['top-pop:preview', 'ZodError'];
const QUOTE = '["\'`]';
const NOT_QUOTE = '[^"\'`>]';
const OTHER_SITE = String.raw`(?:(?:https?|wss?):|//[\w-]+\.[\w-])[^\s<>);\\` + '"\'`]*';
const ASSIGNED = String.raw`${QUOTE}?\s*[=:,]\s*\\?`;
const EXTERNAL_LOADS = [
  String.raw`\b(?:src|srcset|poster)${ASSIGNED}${QUOTE}?${OTHER_SITE}`,
  String.raw`\bsrcset${ASSIGNED}${QUOTE}${NOT_QUOTE}*?[\s,]${OTHER_SITE}`,
  String.raw`<link\b[^>]*?\shref\s*=\s*${QUOTE}?${OTHER_SITE}`,
  String.raw`(?:url\(|@import)\s*\\?${QUOTE}?${OTHER_SITE}`,
  String.raw`\b(?:fetch|import|importScripts|sendBeacon|Worker|SharedWorker|EventSource|WebSocket)\(\s*${QUOTE}${OTHER_SITE}`,
  String.raw`\b(?:import|export)\b[^;()=]*?\bfrom\s*${QUOTE}${OTHER_SITE}`,
  String.raw`(?<!@)\bimport\s*${QUOTE}${OTHER_SITE}`,
].map((source) => new RegExp(source));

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
