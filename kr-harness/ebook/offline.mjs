// 웹 한 페이지판을 파일 하나로 묶는다. 두 번 눌러 열면 인터넷 없이 읽히고, 외부 요청을 하나도 하지 않는다.
// 용법: node kr-harness/ebook/offline.mjs [출력 경로]   기본 dist-kr/HowToLiveBetter-KR.html
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { DIST, ROOT, SITE, BASENAME, readKrBook, logSummary, readAsset, fileSize, kb } from './lib.mjs';
import { shell } from './html.mjs';
import { onePage } from './page.mjs';

const OUT = resolve(ROOT, process.argv[2] ?? resolve(DIST, `${BASENAME}.html`));
const book = readKrBook();
const html = shell({
  title: book.title,
  description: `${book.title}. ${book.ready.length}절 ${book.entryCount}항목을 파일 하나에 담았습니다.`,
  bookTitle: book.title, css: readAsset('reader.css'), script: readAsset('reader.js'),
  body: onePage(book, { offline: true }),
});
if (/<(script|link|img)[^>]+(src|href)="https?:/i.test(html.replace(/<a [^>]*>/g, ''))) throw new Error('외부 자원(script/link/img)을 부르는 태그가 있습니다');

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
logSummary('offline', book);
console.log(`[offline] 생성: ${OUT} — ${kb(fileSize(OUT))} (최신판: ${SITE})`);
