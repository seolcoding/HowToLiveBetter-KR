// 웹 한 페이지판의 몸통. site.mjs(웹)와 offline.mjs(파일 하나)가 같은 것을 쓴다. 절 앵커 #chNN, 항목 앵커 #chNN-eM.
import { renderChapter } from './lib.mjs';
import { topbar, hero, frontMatter, finder, chapterList, chapterHtml, footer } from './html.mjs';
import { receiptRows } from './receipt.mjs';

export function onePage(book, { offline = false } = {}) {
  const chapterHref = (ch, hash) => hash ? `#${ch.id}-${hash}` : `#${ch.id}`;
  for (const ch of book.ready) ch.rendered = renderChapter(ch, book, { prefix: `${ch.id}-`, chapterHref, contentsHref: '#contents' });
  return `${topbar(book, { home: '#main', search: '#search', contents: '#contents' })}
<main id="main" tabindex="-1">
${hero(book, { receipt: receiptRows(book, chapterHref) })}
<div class="page book">
${finder(book)}
<div class="side">
${chapterList(book, ch => chapterHref(ch))}
</div>
<div class="col">
${frontMatter(book)}
${book.ready.map(ch => chapterHtml(ch)).join('\n')}
${footer(book, { offline })}
</div>
</div>
</main>`;
}
