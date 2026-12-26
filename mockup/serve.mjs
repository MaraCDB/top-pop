import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const files = { '/': ['index.html', 'text/html'], '/main.js': ['main.js', 'text/javascript'], '/kit.js': ['kit.js', 'text/javascript'], '/city.js': ['city.js', 'text/javascript'], '/fps.js': ['fps.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
createServer(async (request, response) => {
  const entry = files[request.url.split('?')[0]];
  if (!entry) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': `${entry[1]}; charset=utf-8`, 'cache-control': 'no-store' });
  response.end(await readFile(new URL(entry[0], root)));
}).listen(4173, process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1');
