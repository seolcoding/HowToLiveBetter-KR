// book-kr/의 공개(✅) 절을 EPUB 3 한 권으로 묶는다.
// 용법: node kr-harness/ebook/epub.mjs [출력 경로]   기본 dist-kr/HowToLiveBetter-KR.epub
// marked만 쓴다. zip은 tools/epub/build.mjs처럼 직접 묶는다(EPUB은 mimetype이 첫 항목이고 무압축이어야 한다).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import {
  DIST, ROOT, HERE, REPO, SITE, UPSTREAM, NOTICE, BASENAME,
  esc, readKrBook, renderChapter, toXhtml, logSummary, fileSize, kb,
} from './lib.mjs';
import { markersHtml, field, LABEL } from './entry.mjs';
import { mdHtml, shortTitle } from './html.mjs';
import { SUBTITLE, preface, guide, glossary, colophon } from './front.mjs';

const OUT = resolve(ROOT, process.argv[2] ?? resolve(DIST, `${BASENAME}.epub`));
const BOOK_ID = 'urn:uuid:3f6b2c1e-8d4a-4c7e-9a52-6e1b0d7c4f28'; // 한국어판 고정 식별자(원본 EPUB과 다름)
const NOW = new Date();
const book = readKrBook();

const fileOf = ch => `${ch.id}.xhtml`;
const srcFileOf = ch => `${ch.id}-src.xhtml`;
const chapterHref = (ch, hash) => `${fileOf(ch)}${hash ? '#' + hash : ''}`;
for (const ch of book.ready) ch.rendered = renderChapter(ch, book, { xhtml: true, chapterHref, contentsHref: 'contents.xhtml' });

function wrap(title, body, type = 'chapter', cls = '') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ko" lang="ko">
<head>
<meta charset="utf-8"/>
<title>${esc(title)}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body${cls ? ` class="${cls}"` : ''}>
${type ? `<section epub:type="${type}">\n${body}</section>` : body}
</body>
</html>
`;
}
const x = html => toXhtml(html);
const a = (href, text = href) => `<a href="${esc(href)}">${esc(text)}</a>`;
const name = shortTitle(book);

// ---------- 앞붙이 ----------
const coverPage = wrap('표지', `<div class="cover"><img src="cover.jpg" alt="${esc(`${name}. ${SUBTITLE}`)}"/></div>\n`, null, 'cover-page');
const titlePage = wrap(book.title, `<div class="titlepage">
<p class="orig">高性价比人生指南 한국어판</p>
<h1>${esc(name)}</h1>
<p class="sub">${SUBTITLE}</p>
<p class="by">eternity4719 지음<br/>HowToLiveBetter-KR 기여자 엮음</p>
</div>
`, 'titlepage');
const prefacePage = wrap('책을 펴며', `<h1>책을 펴며</h1>\n${x(mdHtml(preface(book)))}`, 'preface');
const g = guide(book);
const guidePage = wrap('읽는 법', x(`<h1>읽는 법</h1>
<h2>항목의 짜임</h2>
${mdHtml(g.parts)}
<h2>근거 등급</h2>
${mdHtml(g.grade)}
<h2>가성비</h2>
${mdHtml(g.value)}
<h2>숫자 읽는 법</h2>
<div class="glossary">${mdHtml(glossary)}</div>
<h2>먼저 확인할 것</h2>
${mdHtml(g.caution)}
`), 'introduction');
const contentsPage = wrap('차례', `<h1 id="contents">차례</h1>
<ol class="contents">
${book.ready.map(c => `<li><a href="${fileOf(c)}"><span class="n">${c.num}</span> ${esc(c.title)}</a></li>`).join('\n')}
</ol>
<ul class="contents-back">
<li>${a('sources.xhtml', '출처')}</li>
<li>${a('colophon.xhtml', '판권')}</li>
</ul>
`, 'toc');

// ---------- 본문 ----------
// 출처는 책 뒤에 모은다. 항목 끝 「출처 N」이 그 자리로 가고, 거기서 다시 돌아온다.
const entryHtml = (ch, e) => `<section class="entry" id="${e.id}">
<h2><span class="no">${e.n}</span> ${e.titleHtml}</h2>
${markersHtml(e)}
<div class="lead">${e.leadHtml}</div>
${field('cost', LABEL.비용, e.costHtml).replace(/h4>/g, 'h3>')}${field('gain', LABEL.이득, e.gainHtml).replace(/h4>/g, 'h3>')}${field('note', LABEL.비고, e.noteHtml).replace(/h4>/g, 'h3>')}<p class="to-src"><a epub:type="noteref" href="${srcFileOf(ch)}#s${e.n}">출처 ${e.sources.length}</a></p>
</section>
`;
const chapterPages = book.ready.map(ch => ({
  file: fileOf(ch), id: ch.id, title: `${ch.num}. ${ch.title}`,
  xhtml: wrap(`${ch.num}. ${ch.title}`, `<header class="ch-head" id="top">
<p class="ch-no">${ch.num}</p>
<h1>${esc(ch.title)}</h1>
</header>
<div class="ch-intro">${ch.rendered.intro}</div>
${ch.rendered.entries.map(e => entryHtml(ch, e)).join('')}${ch.rendered.todo ? `<section class="unsure" id="todo">
<h2>아직 확인하지 못한 것</h2>
${ch.rendered.todo}</section>
` : ''}`),
  headings: ch.rendered.headings,
}));

// ---------- 뒤붙이 ----------
const sourcesIndex = wrap('출처', `<h1>출처</h1>
<p>절과 항목 번호 순서대로 실었습니다. 번호를 누르면 본문으로 돌아갑니다. 법령은 국가법령정보센터, 논문은 DOI 주소로 연결됩니다.</p>
<ol class="contents">
${book.ready.map(c => `<li><a href="${srcFileOf(c)}"><span class="n">${c.num}</span> ${esc(c.title)}</a></li>`).join('\n')}
</ol>
`, 'bibliography');
const sourcePages = book.ready.map(ch => ({
  file: srcFileOf(ch), id: `${ch.id}-src`,
  xhtml: wrap(`${ch.num}절 출처`, `<h2>${ch.num}. ${esc(ch.title)}</h2>
${ch.rendered.entries.map(e => `<div class="src" id="s${e.n}">
<p class="src-no"><a href="${fileOf(ch)}#${e.id}">${e.n}</a></p>
<ul>
${e.sourcesHtml.map(s => `<li>${s}</li>`).join('\n')}
${e.checked.length ? `<li class="checked">${e.checked.map(esc).join(', ')}</li>\n` : ''}</ul>
</div>`).join('\n')}
<p class="orig">이 절의 중국어 원문: ${a(ch.original, 'GitHub에서 보기')}</p>
`, 'endnotes', 'src-page'),
}));
const c = colophon(book);
const colophonPage = wrap('판권', x(`<h1>판권</h1>
<table class="colophon">
${c.rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v).replace(/https?:\/\/[^\s)]+/g, u => a(u, u.replace(/^https?:\/\//, '').replace(/\/$/, '')))}</td></tr>`).join('\n')}
</table>
${mdHtml([c.basis, c.text].filter(Boolean).join('\n\n'))}`), 'colophon');

// ---------- 목차(nav: 절 → 항목, NCX도 같은 구조) ----------
const navTree = [
  { href: 'preface.xhtml', text: '책을 펴며', subs: [] },
  { href: 'guide.xhtml', text: '읽는 법', subs: [] },
  { href: 'contents.xhtml', text: '차례', subs: [] },
  ...chapterPages.map(p => ({ href: p.file, text: p.title, subs: p.headings.filter(h => h.depth >= 2).map(h => ({ href: `${p.file}#${h.id}`, text: h.text })) })),
  { href: 'sources.xhtml', text: '출처', subs: [] },
  { href: 'colophon.xhtml', text: '판권', subs: [] },
];
const navXhtml = wrap('목차', `<nav epub:type="toc" id="toc">
<h1>목차</h1>
<ol>
${navTree.map(n => `<li><a href="${n.href}">${esc(n.text)}</a>${n.subs.length ? `\n<ol>\n${n.subs.map(s => `<li><a href="${s.href}">${esc(s.text)}</a></li>`).join('\n')}\n</ol>\n` : ''}</li>`).join('\n')}
</ol>
</nav>
<nav epub:type="landmarks" hidden="hidden">
<h2>길잡이</h2>
<ol>
<li><a epub:type="cover" href="cover.xhtml">표지</a></li>
<li><a epub:type="toc" href="contents.xhtml">차례</a></li>
<li><a epub:type="bodymatter" href="${chapterPages[0].file}">본문</a></li>
<li><a epub:type="bibliography" href="sources.xhtml">출처</a></li>
</ol>
</nav>
`, null);

let play = 0;
const navPoint = n => `<navPoint id="np${++play}" playOrder="${play}"><navLabel><text>${esc(n.text)}</text></navLabel><content src="${n.href}"/>${(n.subs ?? []).map(navPoint).join('')}</navPoint>`;
const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="ko">
<head>
<meta name="dtb:uid" content="${BOOK_ID}"/>
<meta name="dtb:depth" content="2"/>
<meta name="dtb:totalPageCount" content="0"/>
<meta name="dtb:maxPageNumber" content="0"/>
</head>
<docTitle><text>${esc(book.title)}</text></docTitle>
<navMap>
${navTree.map(navPoint).join('\n')}
</navMap>
</ncx>
`;

// ---------- OPF ----------
const pages = [
  { file: 'cover.xhtml', id: 'cover', xhtml: coverPage },
  { file: 'title.xhtml', id: 'titlepage', xhtml: titlePage },
  { file: 'preface.xhtml', id: 'preface', xhtml: prefacePage },
  { file: 'guide.xhtml', id: 'guide', xhtml: guidePage },
  { file: 'contents.xhtml', id: 'contents', xhtml: contentsPage },
  ...chapterPages,
  { file: 'sources.xhtml', id: 'sources', xhtml: sourcesIndex },
  ...sourcePages,
  { file: 'colophon.xhtml', id: 'colophon', xhtml: colophonPage },
];
const modified = NOW.toISOString().replace(/\.\d{3}Z$/, 'Z');
const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="ko">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="pub-id">${BOOK_ID}</dc:identifier>
<dc:title>${esc(book.title)}</dc:title>
<dc:language>ko</dc:language>
<dc:creator id="author">eternity4719</dc:creator>
<meta refines="#author" property="role" scheme="marc:relators">aut</meta>
<dc:contributor id="editor">HowToLiveBetter-KR 기여자</dc:contributor>
<meta refines="#editor" property="role" scheme="marc:relators">trl</meta>
<dc:description>${esc(`${SUBTITLE}. ${book.entryCount}개 항목마다 무엇을 들이고 무엇을 얻는지, 근거는 얼마나 단단한지 적었습니다. ${NOTICE}`)}</dc:description>
<dc:subject>생활 지침</dc:subject>
<dc:subject>건강</dc:subject>
<dc:subject>생활 법률</dc:subject>
<dc:subject>가계 관리</dc:subject>
<dc:source>${UPSTREAM}</dc:source>
<dc:publisher>HowToLiveBetter-KR (${REPO})</dc:publisher>
<dc:relation>${SITE}</dc:relation>
<dc:rights>CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)</dc:rights>
<dc:date>${book.stamp.slice(0, 10)}</dc:date>
<meta property="dcterms:modified">${modified}</meta>
<meta property="schema:accessMode">textual</meta>
<meta property="schema:accessModeSufficient">textual</meta>
<meta property="schema:accessibilityFeature">tableOfContents</meta>
<meta property="schema:accessibilityFeature">structuralNavigation</meta>
<meta property="schema:accessibilityFeature">alternativeText</meta>
<meta property="schema:accessibilityHazard">none</meta>
<meta property="schema:accessibilitySummary">본문은 모두 글자이고 제목과 목차로 이동할 수 있습니다. 그림은 표지뿐입니다.</meta>
<meta name="cover" content="cover-image"/>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="css" href="style.css" media-type="text/css"/>
<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>
${pages.map(p => `<item id="${p.id}" href="${p.file}" media-type="application/xhtml+xml"/>`).join('\n')}
</manifest>
<spine toc="ncx">
${pages.map(p => `<itemref idref="${p.id}"/>`).join('\n')}
</spine>
</package>
`;
const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`;

// ---------- 묶기 ----------
const entries = [
  { name: 'mimetype', data: Buffer.from('application/epub+zip'), store: true },
  { name: 'META-INF/container.xml', data: Buffer.from(container) },
  { name: 'OEBPS/content.opf', data: Buffer.from(opf) },
  { name: 'OEBPS/nav.xhtml', data: Buffer.from(navXhtml) },
  { name: 'OEBPS/toc.ncx', data: Buffer.from(ncx) },
  { name: 'OEBPS/style.css', data: readFileSync(resolve(HERE, 'epub.css')) },
  { name: 'OEBPS/cover.jpg', data: readFileSync(resolve(HERE, 'assets/cover.jpg')) },
  ...pages.map(p => ({ name: `OEBPS/${p.file}`, data: Buffer.from(p.xhtml) })),
];
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, zip(entries));
logSummary('epub', book);
console.log(`[epub] 생성: ${OUT} — ${kb(fileSize(OUT))} (쪽 ${pages.length}개, 목차 항목 ${navTree.reduce((n, x) => n + 1 + x.subs.length, 0)}개)`);

function zip(files) {
  const crcTable = new Int32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  const crc32 = buf => {
    let c = -1;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
  const dosTime = (NOW.getHours() << 11) | (NOW.getMinutes() << 5) | (NOW.getSeconds() >> 1);
  const dosDate = ((NOW.getFullYear() - 1980) << 9) | ((NOW.getMonth() + 1) << 5) | NOW.getDate();
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name);
    const data = f.store ? f.data : deflateRawSync(f.data, { level: 9 });
    const method = f.store ? 0 : 8;
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(f.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, data);
    centrals.push(central, name);
    offset += local.length + name.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
