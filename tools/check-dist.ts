import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findForbidden } from './build/find-forbidden';
import { findInstallProblems } from './build/find-install-problems';

const distFolder = fileURLToPath(new URL('../dist', import.meta.url));

const files = readdirSync(distFolder, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => {
    const path = join(entry.parentPath, entry.name);
    const content = readFileSync(path);
    return { name: relative(distFolder, path).replaceAll('\\', '/'), content, text: content.toString('utf8'), bytes: content.byteLength };
  });

const problems = [...findForbidden(files), ...findInstallProblems(new Map(files.map(({ name, content }) => [name, content])), process.env.PUBLISH_BASE_PATH ?? '/')];

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`File costruiti con errori: ${problems.length}.`);
  process.exitCode = 1;
} else {
  console.log(`File costruiti a posto: ${files.length} file, ${files.reduce((sum, { bytes }) => sum + bytes, 0)} byte.`);
}
