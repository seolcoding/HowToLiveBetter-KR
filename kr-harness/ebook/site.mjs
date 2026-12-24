// 웹판(GitHub Pages)을 dist-kr/site/에 만든다. 외부 스크립트·글꼴·CDN 없이 정적 파일만.
// 용법: node kr-harness/ebook/site.mjs [출력 폴더]   기본 dist-kr/site
//   index.html      웹 한 페이지판: 표제부, 읽는 법, 찾기·고르기, 차례, 모든 절, 판권. 앵커 #chNN, #chNN-eM
//   chNN.html       절마다 한 페이지. 이미 공개된 주소(chNN.html#eM)와 검색 엔진을 위해 남긴다. 근거를 펼친 채 보인다
//   404.html, assets/reader.css, assets/reader.js, assets/og.png, .nojekyll, robots.txt, sitemap.xml
import { writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { DIST, SITE, ROOT, HERE, esc, readKrBook, renderChapter, logSummary, readAsset, fileSize, kb } from './lib.mjs';
import { shell, topbar, footer, chapterHtml, shortTitle } from './html.mjs';
import { onePage } from './page.mjs';
import { SUBTITLE } from './front.mjs';

const OUT = resolve(ROOT, process.argv[2] ?? resolve(DIST, 'site'));
const book = readKrBook();
const pageOf = ch => `${ch.id}.html`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(resolve(OUT, 'assets'), { recursive: true });
const files = [];
const put = (name, data) => { files.push(name); writeFileSync(join(OUT, name), data); };
put('assets/reader.css', readAsset('reader.css'));
put('assets/reader.js', readAsset('reader.js'));
put('.nojekyll', '');
const og = resolve(HERE, 'assets/og.png');
if (existsSync(og)) { copyFileSync(og, join(OUT, 'assets/og.png')); files.push('assets/og.png'); }
const common = { cssHref: 'assets/reader.css', scriptHref: 'assets/reader.js', bookTitle: book.title, ogImage: existsSync(og) ? `${SITE}assets/og.png` : undefined };

put('index.html', shell({
  ...common, title: `${book.title}: ${SUBTITLE}`, url: SITE,
  description: `목숨, 돈, 시간, 자유를 지키는 선택 ${book.entryCount}가지. 무엇을 들이고 무엇을 얻는지, 근거는 얼마나 단단한지 항목마다 적었습니다. 한국의 법·제도·통계로 고쳐 쓴 비공식 한국어판.`,
  body: onePage(book),
}));

const chapterHref = (ch, hash) => `${pageOf(ch)}${hash ? '#' + hash : ''}`;
for (const ch of book.ready) ch.rendered = renderChapter(ch, book, { chapterHref, contentsHref: 'index.html#contents' });
book.ready.forEach((ch, i) => {
  const prev = book.ready[i - 1], next = book.ready[i + 1];
  put(pageOf(ch), shell({
    ...common, title: `${ch.title} - ${shortTitle(book)} 제${ch.num}절`, url: `${SITE}${pageOf(ch)}`, ogType: 'article',
    description: `${shortTitle(book)} 제${ch.num}절 「${ch.title}」 ${ch.entries.length}항목. ${ch.rendered.entries.slice(0, 3).map(e => e.titleText).join(' / ')}`.slice(0, 200),
    body: `${topbar(book, { home: 'index.html', search: 'index.html#search', contents: 'index.html#contents' })}
<main id="main" class="page" tabindex="-1">
<div class="col" style="margin:0 auto">
${chapterHtml(ch, { h: 1, open: true })}
<nav class="pager" aria-label="앞뒤 절">
${prev ? `<a href="${pageOf(prev)}" rel="prev">앞 절<br>${prev.num}. ${esc(prev.title)}</a>` : '<span></span>'}
${next ? `<a href="${pageOf(next)}" rel="next">다음 절<br>${next.num}. ${esc(next.title)}</a>` : '<a href="index.html#contents">차례로</a>'}
</nav>
${footer(book)}
</div>
</main>`,
  }));
});

// 404. 어느 경로에서 열려도 깨지지 않게 스타일을 인라인으로 넣고 링크는 절대 주소로 쓴다.
put('404.html', shell({
  bookTitle: book.title, css: readAsset('reader.css'), title: `찾는 페이지가 없습니다 - ${shortTitle(book)}`, description: '찾는 페이지가 없습니다.',
  body: `${topbar(book, { home: SITE, search: `${SITE}#search`, contents: `${SITE}#contents` })}
<main id="main" class="page" tabindex="-1"><div class="col" style="margin:4rem auto">
<h1>찾는 페이지가 없습니다</h1>
<p>주소가 바뀌었을 수 있습니다. <a href="${SITE}#contents">차례</a>에서 다시 찾아 주세요.</p>
</div></main>`,
}));
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...book.ready.map(pageOf)].map(p => `<url><loc>${SITE}${p}</loc><lastmod>${book.stamp.slice(0, 10)}</lastmod></url>`).join('\n')}
</urlset>
`);

logSummary('site', book);
console.log(`[site] 생성: ${OUT} — 파일 ${files.length}개, ${kb(files.reduce((n, f) => n + fileSize(join(OUT, f)), 0))}, 한 페이지판 ${kb(fileSize(join(OUT, 'index.html')))}`);
