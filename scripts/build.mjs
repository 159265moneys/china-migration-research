import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import MarkdownIt from 'markdown-it';
import { parseHTML } from 'linkedom';

const source = await readFile(new URL('../source.md', import.meta.url));
const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const { document } = parseHTML(`<main>${md.render(source.toString('utf8'))}</main>`);
const article = document.querySelector('main');
const title = article.querySelector('h1').textContent;
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const chapters = [];
article.querySelector('h1').id = 'document-title';
article.querySelector('h1').setAttribute('tabindex', '-1');
for (const heading of article.querySelectorAll('h2, h3')) {
  if (heading.tagName === 'H2') {
    heading.id = `chapter-${String(chapters.length + 1).padStart(2, '0')}`;
    chapters.push({ id: heading.id, title: heading.textContent, topics: [] });
  } else {
    const chapter = chapters.at(-1);
    heading.id = `${chapter.id}-topic-${chapter.topics.length + 1}`;
    chapter.topics.push({ id: heading.id, title: heading.textContent });
  }
}
for (const table of article.querySelectorAll('table')) {
  const headers = [...table.querySelectorAll('thead th')].map((cell) => cell.textContent);
  table.classList.add(headers[0] === '年' ? 'timeline-table' : 'reference-table');
  for (const header of table.querySelectorAll('th')) header.setAttribute('scope', 'col');
  const statusIndex = headers.indexOf('判定');
  if (statusIndex >= 0) {
    for (const row of table.querySelectorAll('tbody tr')) {
      const cell = row.children[statusIndex];
      cell.classList.add('status-cell');
      cell.innerHTML = cell.innerHTML.replace(/^(確認済み|要注意)/, (word) => `<span class="verdict ${word === '確認済み' ? 'confirmed' : 'caution'}">${word}</span>`);
    }
  }
  const wrapper = document.createElement('div');
  wrapper.className = 'table-scroll';
  wrapper.setAttribute('tabindex', '0');
  wrapper.setAttribute('role', 'region');
  let heading = table.previousElementSibling;
  while (heading && !/^H[23]$/.test(heading.tagName)) heading = heading.previousElementSibling;
  if (heading) wrapper.setAttribute('aria-labelledby', heading.id);
  table.before(wrapper);
  wrapper.append(table);
}
for (const link of article.querySelectorAll('a[href]')) {
  if (/^https?:/.test(link.getAttribute('href'))) {
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  }
}

const icon = (name) => {
  const paths = {
    book: '<path d="M3 4.5h6a4 4 0 0 1 3 1.3 4 4 0 0 1 3-1.3h6v15h-6a4 4 0 0 0-3 1.3 4 4 0 0 0-3-1.3H3z"/><path d="M12 6v14"/>',
    menu: '<path d="M5 6h14M5 12h14M5 18h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    file: '<path d="M14 3H5v18h14V8z"/><path d="M14 3v5h5M8 12h8M8 16h6"/>',
    print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/><path d="M16 11h1"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
};
const toc = chapters.map((chapter) => `<li class="toc-chapter" data-chapter="${chapter.id}"><a class="chapter-link" href="#${chapter.id}">${escape(chapter.title)}</a>${chapter.topics.length ? `<ul class="topic-list">${chapter.topics.map((topic) => `<li><a href="#${topic.id}">${escape(topic.title)}</a></li>`).join('')}</ul>` : ''}</li>`).join('\n');

const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#192735">
  <title>${escape(title)}</title>
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:type" content="article">
  <link rel="icon" type="image/svg+xml" href="./favicon.svg">
  <link rel="stylesheet" href="./styles.css">
  <script src="./site.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#document-title">本文へ</a>
  <aside class="sidebar" id="sidebar" aria-label="目次">
    <div class="sidebar-heading"><a class="brand" href="#document-title">${icon('book')}<span>調査資料</span></a><button class="icon-button close-menu" type="button" aria-label="目次を閉じる">${icon('close')}</button></div>
    <div class="toc-caption">目次</div>
    <nav class="toc" aria-label="章"><ul>${toc}</ul></nav>
    <a class="source-link" href="./source.md" download="在日中国人と日中関係_調査資料.md">${icon('file')}<span>原文</span></a>
  </aside>
  <button class="scrim" type="button" aria-label="目次を閉じる" tabindex="-1" hidden></button>
  <div class="reading-area">
    <header class="toolbar">
      <button class="toc-toggle" type="button" aria-controls="sidebar" aria-expanded="false">${icon('menu')}<span>目次</span></button>
      <span class="current-chapter" aria-hidden="true">${escape(chapters[0].title)}</span>
      <div class="toolbar-actions"><a class="icon-button" href="./source.md" download="在日中国人と日中関係_調査資料.md" aria-label="原文をダウンロード" title="原文">${icon('file')}</a><button class="icon-button print-button" type="button" aria-label="印刷" title="印刷">${icon('print')}</button></div>
      <div class="progress-track" aria-hidden="true"><div class="progress-fill"></div></div>
    </header>
    <main id="main"><article id="document" aria-labelledby="document-title">${article.innerHTML}</article></main>
  </div>
</body>
</html>
`;

const out = new URL('../docs/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('index.html', out), html);
await writeFile(new URL('.nojekyll', out), '');
await writeFile(new URL('source.md', out), source);
for (const file of ['styles.css', 'site.js', 'favicon.svg']) await copyFile(new URL(`../assets/${file}`, import.meta.url), new URL(file, out));
const integrity = {
  sha256: createHash('sha256').update(source).digest('hex'),
  bytes: source.length,
  characters: [...source.toString('utf8')].length,
  chapters: chapters.length,
  topics: chapters.reduce((n, c) => n + c.topics.length, 0),
  tables: article.querySelectorAll('table').length,
  links: article.querySelectorAll('a[href]').length,
};
await writeFile(new URL('../content-integrity.json', import.meta.url), JSON.stringify(integrity, null, 2) + '\n');
console.log(JSON.stringify(integrity, null, 2));
