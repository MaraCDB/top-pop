import { describe, expect, it } from 'vitest';
import { findForbidden } from './find-forbidden';

const file = (name: string, text: string, bytes = text.length) => ({ name, text, bytes });

describe('findForbidden', () => {
  it('stays silent on what the game publishes', () => {
    expect(
      findForbidden([
        file('assets/index.js', 'const a = h(`a`, { href: `https://lab.maramelchiori.it/` });'),
        file('assets/site.js', 'const site = h(`a`, { href: `https://${name}/`, target: `_blank` });'),
        file('index.html', '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'%3E" /><script src="/top-pop/assets/index.js"></script>'),
        file('assets/index.css', 'a{background:url(data:image/png;base64,AAAA)}@font-face{src:url(/assets/font.woff2)}'),
        file('assets/svg.js', 'document.createElementNS(`http://www.w3.org/2000/svg`, `svg`); fetch(`/sheets.json`); new URL(`http://example.test`)'),
        file('assets/own.js', 'h(`img`,{src:`/top-pop/assets/a.png`,srcset:`a.png 1x, b.png 2x`}); new Worker(new URL(`assets/w.js`,import.meta.url)); import{a}from"./a.js"; fetch(`//`)'),
        file('assets/words.js', 'throw Error(`copied from the page, see https://example.test`); const link = `//example.test`'),
      ]),
    ).toEqual([]);
  });

  it.each([
    ['the preview', 'localStorage.getItem(`top-pop:preview`)', 'top-pop:preview'],
    ['the library of the sheet check', 'class ZodError extends Error {}', 'ZodError'],
    ['a script from another site', '<script src="https://cdn.example/a.js"></script>', 'altro sito'],
    ['a style sheet from another site', '<link rel="stylesheet" href="https://fonts.example/a.css">', 'altro sito'],
    ['an image set by script', 'image.src=`https://cdn.example/a.png`', 'altro sito'],
    ['a font from another site', '@font-face{src:url("https://fonts.example/a.woff2")}', 'altro sito'],
    ['an imported style sheet', '@import "https://fonts.example/a.css";', 'altro sito'],
    ['a request to another site', 'fetch("https://api.example/x")', 'altro sito'],
    ['a module from another site', 'import(`http://cdn.example/a.js`)', 'altro sito'],
    ['an image in minified markup', 'h(`img`,{src:`https://cdn.example/a.png`})', 'altro sito'],
    ['an attribute set by name', "image.setAttribute('src','https://cdn.example/a.png')", 'altro sito'],
    ['a later image of a set', '<img srcset="a.png 1x, https://cdn.example/b.png 2x">', 'altro sito'],
    ['a script without quotes or protocol', '<script src=//cdn.example/a.js></script>', 'altro sito'],
    ['a request without protocol', 'fetch("//api.example/x")', 'altro sito'],
    ['a picture without protocol', 'a{background:url(//cdn.example/a.png)}', 'altro sito'],
    ['a worker from another site', 'new Worker(`https://cdn.example/w.js`)', 'altro sito'],
    ['a script for a worker', "importScripts('https://cdn.example/w.js')", 'altro sito'],
    ['a static module', 'import{a}from"https://cdn.example/a.js";', 'altro sito'],
    ['a module for its effects', 'import"https://cdn.example/a.js";', 'altro sito'],
    ['a stream of events', "new EventSource('https://api.example/e')", 'altro sito'],
    ['a socket', 'new WebSocket(`wss://api.example/e`)', 'altro sito'],
    ['a message sent on leaving', 'navigator.sendBeacon("https://api.example/e")', 'altro sito'],
  ])('reports %s', (_, text, expected) => {
    const problems = findForbidden([file('a.js', text)]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(expected);
  });

  it('reports more than 5 MB in all', () => {
    const half = 3 * 1024 * 1024;
    expect(findForbidden([file('a.js', '', half), file('b.js', '', half)])).toEqual([expect.stringContaining('5 MB')]);
    expect(findForbidden([file('a.js', '', 5 * 1024 * 1024)])).toEqual([]);
  });
});
