// 공개(✅) 절을 PDF 한 권으로 짠다. pandoc이 Markdown을 typst로 바꾸고 typst가 조판한다.
// 용법: node kr-harness/ebook/pdf.mjs [출력 경로]   기본 dist-kr/HowToLiveBetter-KR.pdf
// pandoc(≥3.1)과 typst(≥0.13)가 PATH에 있거나 환경변수 PANDOC·TYPST로 지정돼 있을 때만 돈다.
// 둘 중 하나라도 없으면 로컬에서는 건너뛰고(종료코드 0), CI(환경변수 CI)에서는 실패한다.
// 글꼴은 Noto Serif/Sans CJK KR(CI는 fonts-noto-cjk). 판면은 template.typ에서만 고친다.
// 원고의 여섯 칸은 entry.mjs가 읽고, 여기서는 template.typ의 #entry·#field·#src 같은 함수로 감싼 Markdown을 만든다.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  DIST, ROOT, HERE, BASENAME, readKrBook, rewriteHref, linkRefsMd, linkSelfRefs, linkIntroRefs, urlLabel,
  logSummary, fileSize, kb,
} from './lib.mjs';
import { LABEL, markers, paragraphs, readerTodo } from './entry.mjs';
import { shortTitle } from './html.mjs';
import { SUBTITLE, preface, guide, glossary, colophon } from './front.mjs';

const OUT = resolve(ROOT, process.argv[2] ?? resolve(DIST, `${BASENAME}.pdf`));
const WORK = resolve(DIST, 'pdf-build');
const PANDOC = process.env.PANDOC || 'pandoc';
const TYPST = process.env.TYPST || 'typst';

const has = cmd => {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8' });
  return !r.error && r.status === 0;
};
const missing = [[PANDOC, 'PANDOC'], [TYPST, 'TYPST']].filter(([c]) => !has(c));
if (missing.length) {
  const msg = `[pdf] ${missing.map(([c, v]) => `${c}(환경변수 ${v})`).join(', ')}을 찾지 못했습니다.`;
  if (process.env.CI) { console.error(`${msg} CI에서는 PDF가 필수입니다.`); process.exit(1); }
  console.log(`${msg} 로컬이므로 PDF는 건너뜁니다. CI에서 만듭니다.`);
  process.exit(0);
}

const book = readKrBook();

// ---------- 링크: 공개 절은 책 안 앵커, 미공개 절은 글자만, 그 밖은 GitHub 주소 ----------
function rewriteLinks(md, src) {
  return md.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g, (all, bang, text, href, title) => {
    if (bang) return text;
    const to = rewriteHref(href, src, book, { chapterHref: ch => `#${ch.id}`, contentsHref: '#contents' });
    return to == null ? text : `[${text}](${to}${title ?? ''})`;
  });
}

// ---------- 다른 절 참조: 공개 절은 책 안 링크(항목까지), 공개 예정 절은 흐린 글자 + 「공개 예정」 ----------
// 흐린 글자는 typst 원문 조각(`…`{=typst})으로 넣는다. typst 문자열이라 \와 "만 이스케이프하면 되고, 끝의 ;가 식을 닫는다.
// 백틱이 섞인 드문 경우에는 꾸밈 없이 글자만 둔다.
const mdLinkText = s => s.replace(/[[\]]/g, '\\$&');
const pendingLabel = display => display.endsWith(')') ? `${display.slice(0, -1)}, 공개 예정)` : `${display}(공개 예정)`;
function refMd(r) {
  if (r.target.ready) return `[${mdLinkText(r.display)}](#${r.target.id}${r.hash ? `-${r.hash}` : ''})`;
  const label = pendingLabel(r.display);
  const text = label.replace(/\\(.)/g, '$1'); // Markdown 이스케이프(\~ 등) 풀기
  if (text.includes('`')) return label;
  return `\`#text(fill: luma(110), "${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}");\`{=typst}`;
}

// 맨 URL은 짧은 글자(doi:…, 사이트 이름)에 링크로 건다. pandoc의 자동 링크는 「…1479607；보건복지상담센터」처럼 뒤 글자까지 삼킨다.
const mdUrl = u => `[${urlLabel(u).replace(/([\\`*_{}[\]<>#~])/g, '\\$1')}](<${u}>)`;
const shortUrls = md => md
  .replace(/<(https?:[^>\s]+)>/g, (_, u) => mdUrl(u))
  .replace(/(^|[^<(\[\w/])(https?:\/\/[\x21-\x3b\x3d\x3f-\x7eㄱ-ㆎ가-힣]+)/g, (all, pre, url) => {
    const m = url.match(url.includes('(') ? /^(.*?)([.,;:!?]*)$/ : /^(.*?)([.,;:!?)]*)$/);
    return `${pre}${mdUrl(m[1])}${m[2]}`;
  });

const raw = t => `\`\`\`{=typst}\n${t}\n\`\`\``;
const str = s => `"${s.replace(/\\(.)/g, '$1').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const text = (md, ch) => {
  const self = (r, n) => `[${r}](#${ch.id}-e${n})`;
  return shortUrls(linkSelfRefs(linkRefsMd(rewriteLinks(readerTodo(md), ch.src), book, refMd), ch, self));
};
const paras = (md, ch) => paragraphs(md).map(p => text(p, ch)).join('\n\n');
const field = (label, md, ch) => md ? `${raw(`#field(${str(label)})[`)}\n\n${paras(md, ch)}\n\n${raw(']')}` : '';

const chapters = book.ready.map(ch => {
  const self = (r, n) => `[${r}](#${ch.id}-e${n})`;
  const intro = shortUrls(linkIntroRefs(rewriteLinks(readerTodo(ch.parsed.head.replace(/^# .+$/m, '')), ch.src), ch, self));
  const entries = ch.parsed.entries.map(e => {
    const [value, grade, ...rest] = markers(e);
    return [
      raw(`#entry(${e.n}, ${str(e.title)}, ${str(value.v)}, ${str(value.c)}, ${str(grade.v)}, ${str(rest.map(m => m.v).join(' · '))}, <${ch.id}-s${e.n}>) <${ch.id}-e${e.n}>`),
      paras(e.lead, ch),
      field(LABEL.비용, e.cost, ch), field(LABEL.이득, e.gain, ch), field(LABEL.비고, e.note, ch),
    ].filter(Boolean).join('\n\n');
  });
  const todo = ch.parsed.todo ? [raw('#unsure['), text(ch.parsed.todo, ch), raw(']')] : [];
  return [raw(`#chapter(${ch.num}, ${str(ch.title)}) <${ch.id}>`), raw('#chapter-intro['), intro.trim(), raw(']'), raw('#chapter-contents()'), ...entries, ...todo].join('\n\n');
});

const sources = [raw('#sources-open()'), raw('#sources['), ...book.ready.flatMap(ch => [
  raw(`#src-chapter(${ch.num}, ${str(ch.title)})`),
  ...ch.parsed.entries.flatMap(e => [
    raw(`#src(${e.n}, <${ch.id}-e${e.n}>)[`),
    [...e.sources.map(x => text(x, ch)), ...(e.checked.length ? [e.checked.join(', ')] : [])].join('\n\n'),
    raw(`] <${ch.id}-s${e.n}>`),
  ]),
]), raw(']')];

const g = guide(book), c = colophon(book);
const front = [
  raw('#front-title("책을 펴며") <contents>'), preface(book),
  raw('#front-title("읽는 법")'),
  '## 항목의 짜임', g.parts, '## 근거 등급', g.grade, '## 가성비', g.value, '## 숫자 읽는 법', glossary, '## 먼저 확인할 것', g.caution,
].join('\n\n');
const back = [raw('#front-title("판권")'), raw(`#colophon(${c.rows.map(([k, v]) => `(${str(k)}, ${str(v)})`).join(', ')})`), shortUrls([c.basis, c.text].filter(Boolean).join('\n\n')).replace(/\[([^\]]*)\]\(<(https?:[^>]+)>\)/g, (_, t, u) => `[${u.replace(/^https?:\/\//, '')}](<${u}>)`)].join('\n\n');

const body = [front, raw('#toc()'), raw('#body-start()'), ...chapters, ...sources, back].join('\n\n');
mkdirSync(WORK, { recursive: true });
mkdirSync(dirname(OUT), { recursive: true });
const mdFile = join(WORK, 'book.md');
const typFile = join(WORK, 'book.typ');
// 「1~2분」의 물결표: 옛 pandoc은 ~를 그대로 써서 typst가 빈칸(nbsp)으로 읽는다. 자리표시로 바꿨다가 typst 파일에서 \~로 되돌린다.
writeFileSync(mdFile, body.replace(/\\~/g, '\uE000'));
const metaFile = join(WORK, 'meta.json');
writeFileSync(metaFile, JSON.stringify({ booktitle: shortTitle(book), subtitle: SUBTITLE, stamp: book.stamp.slice(0, 10) }));

const run = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    throw new Error(`${cmd} 실패:\n${err.stderr || err.stdout || err.message}`);
  }
};

run(PANDOC, [
  '--from=gfm+attributes+raw_attribute', '--to=typst', '--wrap=none',
  `--template=${resolve(HERE, 'template.typ')}`,
  // 표제는 명령줄이 아니라 파일로 넘긴다. 로캘이 UTF-8이 아닌 환경에서 명령줄 한글이 깨진다.
  '--metadata-file', metaFile,
  '-o', typFile, mdFile,
]);
// typst는 한 텍스트 덩어리에서 정규식 show 규칙(template.typ의 어절 box)이 맞을 때마다 한 단계씩
// 깊어져 약 512번째에서 'maximum grouping depth exceeded'로 멈춘다(긴 비고·출처 한 문단).
// 긴 줄은 문자열·코드 밖, 한글 어절 사이 공백 뒤에 폭 0인 #h(0pt)를 넣어 덩어리를 끊는다.
const SPLIT_EVERY = 150;
const hangul = c => /\p{Script=Hangul}/u.test(c || '');
const splitLongRuns = line => {
  if (line.split(' ').length <= SPLIT_EVERY) return line;
  let out = '', inStr = false, inRaw = false, words = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    out += c;
    if (c === '\\') { if (i + 1 < line.length) out += line[++i]; continue; }
    if (c === '"' && !inRaw) inStr = !inStr;
    else if (c === '`' && !inStr) inRaw = !inRaw;
    else if (c === ' ' && !inStr && !inRaw && ++words >= SPLIT_EVERY &&
             hangul(line[i + 1]) && /[\p{Script=Hangul}.,)]/u.test(line[i - 1] || '')) {
      out += '#h(0pt)';
      words = 0;
    }
  }
  return out;
};
// 옛 pandoc(3.1대)은 링크 바로 뒤 괄호를 `#link("…")[…](`로 이어 써서 typst가 함수 호출로 읽는다. ;로 식을 끊는다.
const closeLinks = line => line.replace(/(#link\("[^"]*"\))(?=\()/g, '$1;').replace(/(?<!\\)\]\(/g, '];(');
writeFileSync(typFile, readFileSync(typFile, 'utf8').split('\n').map(l => splitLongRuns(closeLinks(l))).join('\n').replace(/\uE000/g, '\\~'));
const log = run(TYPST, ['compile', typFile, OUT, '--root', ROOT]);
if (log.trim()) console.log(log.trim());

logSummary('pdf', book);
console.log(`[pdf] 생성: ${OUT} — ${kb(fileSize(OUT))}`);
