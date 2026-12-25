// 웹 한 페이지판(site.mjs의 index.html), 절 페이지, 오프라인 단일 HTML(offline.mjs)이 같이 쓰는 HTML 조각.
import { Marked } from 'marked';
import { esc, UPSTREAM, UPSTREAM_TITLE, REPO, SITE, DOWNLOADS } from './lib.mjs';
import { webEntry } from './entry.mjs';
import { SUBTITLE, stats, preface, guide, glossary, colophon } from './front.mjs';

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#1f3bd1"/><path d="M16 12h32v40l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#fff"/><path d="M22 23h20M22 31h20" stroke="#111" stroke-width="3"/><path d="M22 40h20" stroke="#ffd60a" stroke-width="7"/></svg>`;
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;
const md = new Marked({ gfm: true });
export const mdHtml = s => md.parse(s).replace(/<a href="(https?:[^"]+)">/g, '<a class="ext" href="$1">');

// 글자 크기 단계는 첫 그림 전에 적용해야 깜박이지 않는다. 그래서 head 안에 짧게 넣는다.
const FS_BOOT = `<script>try{var v=Number(localStorage.getItem('kr-reader-fs'))||0;if(v>0&&v<4)document.documentElement.classList.add('fs-'+v)}catch(e){}document.documentElement.classList.add('js')</script>`;

export function shell({ title, description, url, css, cssHref, body, script, scriptHref, ogType = 'website', bookTitle, ogImage }) {
  const og = url ? `
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(bookTitle)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:locale" content="ko_KR">${ogImage ? `
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">` : ''}
<meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">` : '';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">${og}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#1f3bd1">
<link rel="icon" href="${FAVICON}" type="image/svg+xml">
${cssHref ? `<link rel="stylesheet" href="${cssHref}">` : `<style>\n${css}</style>`}
${FS_BOOT}
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
${body}
${scriptHref ? `<script src="${scriptHref}" defer></script>` : script ? `<script>\n${script}</script>` : ''}
</body>
</html>
`;
}

// 위 띠: 책 이름, 찾기, 차례, 글자 크기.
export function topbar(book, { home, search, contents }) {
  return `<header class="topbar">
<a class="brand" href="${home}">${esc(shortTitle(book))}</a>
<nav aria-label="바로 가기">
<a href="${search}">찾기</a>
<a href="${contents}">차례</a>
<span class="fs" role="group" aria-label="글자 크기"><button type="button" data-fs="-1" aria-label="글자 작게">가<span aria-hidden="true">−</span></button><button type="button" data-fs="1" aria-label="글자 크게">가<span aria-hidden="true">+</span></button><span class="sr-only" id="fs-now" aria-live="polite"></span></span>
</nav>
</header>`;
}
export const shortTitle = book => book.title.replace(/\s*\(한국어판\)$/, '');

export function footer(book, { offline = false } = {}) {
  const c = colophon(book);
  return `<footer class="colophon" id="colophon">
<h2>판권</h2>
<dl>
${c.rows.map(([k, v]) => `<dt>${k}</dt><dd>${linkify(v)}</dd>`).join('\n')}
</dl>
${mdHtml([c.basis, c.text].filter(Boolean).join('\n\n'))}
${offline ? `<p>내려받은 사본입니다. 최신판은 <a class="ext" href="${SITE}">${SITE}</a>에 있습니다.</p>` : ''}
</footer>`;
}
const linkify = s => esc(s).replace(/https?:\/\/[^\s)]+/g, u => `<a class="ext" href="${u}">${u.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>`);

// 표제부. 표지의 영수증과 같은 네 줄을 글자로 보여 준다(본문 항목의 비용·이득에서 뽑은 것).
export function hero(book, { downloads = true, receipt }) {
  const s = stats(book);
  return `<div class="hero">
<div class="hero-in">
<div>
<p class="edition">『${UPSTREAM_TITLE}』 비공식 한국어판</p>
<h1>${esc(shortTitle(book))}</h1>
<p class="sub">${SUBTITLE}</p>
<p class="hero-lead">목숨, 돈, 시간, 자유를 지키는 선택 ${s.total}가지입니다. 무엇을 들이고 무엇을 얻는지, 근거는 얼마나 단단한지 항목마다 적었습니다.</p>
${downloads ? `<ul class="downloads" id="download">
<li><a href="${DOWNLOADS.epub}">EPUB</a></li>
<li><a href="${DOWNLOADS.pdf}">PDF</a></li>
<li><a href="${DOWNLOADS.html}">HTML 파일</a></li>
</ul>` : ''}
</div>
${receiptHtml(receipt)}
</div>
</div>`;
}
const receiptHtml = rows => rows?.length ? `<div class="receipt"><table>
<caption>영수증</caption>
<thead><tr><th scope="col">들인 것</th><th scope="col">얻은 것</th></tr></thead>
<tbody>
${rows.map(r => `<tr><td><a href="${r.href}">${r.cost}</a></td><td>${r.gain}</td></tr>`).join('\n')}
</tbody>
</table></div>` : '';

// 앞글과 읽는 법. 한 페이지판에서는 접어 둔다.
export function frontMatter(book) {
  const g = guide(book);
  return `<section class="front" id="front">
<h2>책을 펴며</h2>
${mdHtml(preface(book))}
<details id="guide">
<summary>읽는 법과 근거 등급</summary>
<h3>항목의 짜임</h3>
${mdHtml(g.parts)}
<h3>근거 등급</h3>
${mdHtml(g.grade)}
<h3>가성비</h3>
${mdHtml(g.value)}
<h3>숫자 읽는 법</h3>
<div class="glossary">${mdHtml(glossary)}</div>
</details>
<div class="caution" role="note">
${mdHtml(g.caution)}
</div>
</section>`;
}

const CHIPS = [
  ['v', '최고', '가성비 최고'], ['g', 'A', '근거 A'], ['m', '0', '돈 안 듦'], ['w', '否', '의지력 안 듦'],
  ['k', '수명', '수명을 얻는 것'], ['k', '돈', '돈'], ['k', '시간', '시간'], ['k', '자유', '자유'],
];
export const finder = book => `<section class="finder" id="search" aria-labelledby="search-h">
<h2 id="search-h">찾기</h2>
<form role="search" onsubmit="return false">
<label class="sr-only" for="q">본문에서 찾을 낱말</label>
<input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="예: 전세, 금연, 헬멧">
</form>
<div class="chips" role="group" aria-label="조건으로 고르기">
${CHIPS.map(([k, v, label], i) => `${i === 4 ? '<span class="chips-label">얻는 것</span>' : ''}<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${i === 4 ? '수명' : label}</button>`).join('\n')}
</div>
<p class="found" id="found" role="status" aria-live="polite">모두 ${book.entryCount}항목</p>
</section>`;

export function chapterList(book, hrefOf, { id = 'contents', heading = true } = {}) {
  return `<nav class="contents" id="${id}" aria-label="차례">
${heading ? '<h2>차례</h2>\n' : ''}<ol>
${book.ready.map(c => `<li><a href="${hrefOf(c)}"><span class="n">${c.num}</span><span class="t">${esc(c.title)}</span><span class="c">${c.entries.length}</span></a></li>`).join('\n')}
</ol>${book.pending.length ? `\n<p class="soon">준비 중: ${book.pending.map(c => `${c.num}. ${esc(c.title)}`).join(', ')}</p>` : ''}
</nav>`;
}

// 절 하나. h는 절 제목의 단계(한 페이지판 2, 절 페이지 1).
export function chapterHtml(ch, { h = 2, open = false } = {}) {
  const r = ch.rendered;
  return `<article class="chapter" id="${ch.id}" aria-labelledby="${r.headings[0].id}">
<header class="ch-head">
<p class="ch-no" aria-hidden="true">${ch.num}</p>
<h${h} id="${r.headings[0].id}"><span class="sr-only">제${ch.num}절 </span>${esc(ch.title)}</h${h}>
</header>
<div class="ch-intro">${r.intro}</div>
${r.entries.map(e => webEntry(e, { open, level: h + 1 })).join('\n')}
${r.todo ? `<details class="unsure" id="${r.headings.at(-1).id}">
<summary>아직 확인하지 못한 것</summary>
${r.todo}</details>` : ''}
<p class="ch-src"><a class="ext" href="${esc(ch.original)}">이 절의 중국어 원문</a></p>
</article>`;
}
