import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import MarkdownIt from 'markdown-it';
import { parseHTML } from 'linkedom';

const source = await readFile(new URL('../source.md', import.meta.url));
const download = await readFile(new URL('../docs/source.md', import.meta.url));
assert.ok(source.equals(download), 'The downloadable Markdown must be byte-identical.');
const expectedHTML = new MarkdownIt({ html: false, linkify: false, typographer: false }).render(source.toString('utf8'));
const expected = parseHTML(`<article>${expectedHTML}</article>`).document.querySelector('article');
const doc = parseHTML(await readFile(new URL('../docs/index.html', import.meta.url), 'utf8')).document;
const actual = doc.querySelector('article');
const normalize = (text) => text.replace(/\s+/gu, ' ').trim();
assert.equal(normalize(actual.textContent), normalize(expected.textContent), 'All rendered document text must remain unchanged.');
for (const selector of ['h1', 'h2', 'h3', 'p', 'li', 'th', 'td', 'a[href]']) {
  const extract = (root) => [...root.querySelectorAll(selector)].map((node) => ({ text: normalize(node.textContent), href: node.getAttribute('href') }));
  assert.deepEqual(extract(actual), extract(expected), `Content and order changed for ${selector}.`);
}
const ids = [...doc.querySelectorAll('[id]')].map((node) => node.id);
assert.equal(ids.length, new Set(ids).size, 'Duplicate IDs');
for (const link of doc.querySelectorAll('a[href^="#"]')) assert.ok(doc.getElementById(link.getAttribute('href').slice(1)), 'Broken local anchor');
const integrity = JSON.parse(await readFile(new URL('../content-integrity.json', import.meta.url), 'utf8'));
assert.equal(integrity.sha256, createHash('sha256').update(source).digest('hex'));
console.log(`Verified unchanged text, ${integrity.links} links, ${integrity.tables} tables, all navigation anchors, and the original Markdown bytes.`);
