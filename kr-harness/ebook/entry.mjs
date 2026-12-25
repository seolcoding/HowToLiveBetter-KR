// 항목(### 블록)을 책에 싣는 모양으로 바꾸기 위한 해석기. 원고 형식(KR-GUIDE의 여섯 칸)은 그대로 두고, 보여 주는 방식만 여기서 정한다.
//   쉽게 → 본문 첫 문단(라벨 없음) · 비용·이득·비고 → 라벨 달린 문단 · 근거등급·비용태그 → 짧은 표시 줄 · 출처 → 항목 밖(웹은 접기, EPUB·PDF는 뒤쪽 「출처」)
// EPUB·PDF·웹이 모두 이 모듈의 결과를 쓴다.

export const FIELD_NAMES = ['비용', '쉽게', '이득', '근거등급', '출처', '비고'];
export const LABEL = { 비용: '비용', 이득: '이득', 비고: '알아 둘 점' };

const MONEY = { 0: '돈 안 듦', 少: '돈 조금', 中: '돈 꽤', 多: '돈 많이' };
const TIME = { 0: '시간 안 듦', 少: '시간 조금', 中: '시간 꽤', 多: '시간 많이' };
const WILL = { 否: '의지력 안 듦', 些: '의지력 조금', 是: '의지력 많이' };
const GAIN = { 大: '큼', 中: '보통', 小: '작음' };
const KIND = { 死亡率: '수명', 金钱: '돈', 时间: '시간', 自由: '자유' };

// <!-- 成本标签: 钱=0 时间=少 毅力=否 收益=大 口径=死亡率 -->
// 가성비 등급 규칙은 원본 README 「性价比档」을 그대로 따른다.
export function parseTags(comment) {
  const t = Object.fromEntries((comment ?? '').split(/\s+/).filter(x => x.includes('=')).map(x => x.split('=')));
  const cheapest = t.钱 === '0' && t.时间 === '少' && t.毅力 === '否';
  const costly = t.钱 === '多' || t.时间 === '多' || t.毅力 === '是';
  const value = t.收益 === '大' && cheapest ? '최고' : (t.收益 === '大' && !costly) || (t.收益 === '中' && cheapest) ? '높음' : '보통';
  return {
    raw: t, value, cheapest,
    money: MONEY[t.钱] ?? '', time: TIME[t.时间] ?? '', will: WILL[t.毅力] ?? '', gain: GAIN[t.收益] ?? '', kind: KIND[t.口径] ?? '',
  };
}

// 출처 칸 → 출처 하나씩. 구분자는 「；」「 ; 」「 · 」. 괄호·낫표 안의 것은 건드리지 않는다.
export function splitSources(text) {
  const out = [];
  let depth = 0, cur = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if ('(「『《<['.includes(c)) depth++;
    else if (')」』》>]'.includes(c)) depth = Math.max(0, depth - 1);
    const semi = c === '；' || (c === ';' && /\s/.test(text[i + 1] ?? ' '));
    const dot = c === '·' && text[i - 1] === ' ' && text[i + 1] === ' ';
    if (!depth && (semi || dot)) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim()).filter(Boolean);
}

// 비고 끝의 「2026-10-10 법령 확인(국가법령정보센터).」 같은 확인 기록은 읽는 흐름을 끊는다. 떼어서 출처 쪽에 적는다.
const CHECKED = /\s*(?:법령은 )?(20\d\d-\d\d-\d\d(?:\s?[·,~]\s?20\d\d-\d\d-\d\d)*)(?:에)? ([^.。]{0,40}?확인)(?:했습니다)?(\([^()]*\))?\.?\s*$/;
export function takeChecked(note) {
  const found = [];
  let s = note;
  for (let m; (m = s.match(CHECKED)); s = s.slice(0, m.index)) found.unshift(`${m[1]} ${m[2]}${m[3] ?? ''}`);
  // 끝 문장이 확인 기록뿐이면 그대로 둔다(칸이 비지 않게).
  return s.trim() ? { note: s.trim(), checked: found } : { note, checked: [] };
}

// 문단 나누기. 원고에 <br>이 있으면 그 자리에서, 없고 길면 문장 경계에서 고르게 나눈다.
const SENT = /(?<=[가-힣)」』”'"\]][.?!])\s+(?=\S)/;
export function paragraphs(text, { limit = 420, target = 260 } = {}) {
  if (/<br\s*\/?>/i.test(text)) return text.split(/(?:<br\s*\/?>\s*)+/i).map(s => s.trim()).filter(Boolean);
  if (text.length <= limit) return [text];
  const sents = text.split(SENT);
  const n = Math.max(2, Math.round(text.length / target));
  const size = text.length / n;
  const out = [];
  let cur = '';
  for (const s of sents) {
    if (cur && cur.length + s.length / 2 > size && out.length < n - 1) { out.push(cur); cur = s; } else cur = cur ? `${cur} ${s}` : s;
  }
  out.push(cur);
  return out;
}

// 독자에게는 작업 표시 「TODO」 대신 우리말로 보인다. 개수 집계(countTodos)는 원고를 본다.
export const readerTodo = s => s
  .replace(/\(\s*TODO 확인 필요\s*\)/g, '(확인하지 못함)')
  .replace(/「TODO 확인 필요」/g, '「아직 확인하지 못한 것」')
  .replace(/TODO 확인 필요/g, '아직 확인하지 못함')
  .replace(/TODO/g, '확인 필요');

// 절 원고(주석을 지우기 전) → { h1, intro, entries, todo }
export function parseChapter(raw) {
  const at = raw.search(/^## TODO/m);
  const body = at < 0 ? raw : raw.slice(0, at);
  const todo = at < 0 ? '' : raw.slice(at).replace(/^## TODO[^\n]*\n/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const [head, ...blocks] = body.split(/^(?=### )/m);
  const entries = blocks.map(b => {
    const title = b.match(/^### (.+)$/m)[1].replace(/<!--.*?-->/g, '').trim();
    const n = Number(title.match(/^(\d+)\./)?.[1] ?? 0) || null;
    // 칸 하나가 여러 줄로 이어진 곳이 있다. 다음 칸 머리가 나올 때까지를 한 칸으로 읽는다.
    const f = Object.fromEntries(FIELD_NAMES.map(k => [k, '']));
    for (const part of b.replace(/<!--[\s\S]*?-->/g, '').split(/^(?=- (?:비용|쉽게|이득|근거등급|출처|비고):)/m).slice(1)) {
      const m = part.match(/^- ([가-힣]+):\s*([\s\S]*)$/);
      f[m[1]] = m[2].trim().split('\n').map(l => l.trim()).filter(Boolean).join(' ');
    }
    const { note, checked } = takeChecked(f.비고);
    return {
      n, title: title.replace(/^\d+\.\s*/, ''), fullTitle: title,
      tags: parseTags(b.match(/<!--\s*成本标签:([^>]*?)-->/)?.[1]),
      grade: f.근거등급.match(/^[ABC]/)?.[0] ?? '', gradeText: f.근거등급,
      lead: f.쉽게, cost: f.비용, gain: f.이득, note, checked, sources: splitSources(f.출처),
    };
  });
  return { head: head.replace(/<!--[\s\S]*?-->/g, ''), entries, todo };
}

// ---------- 항목 한 개의 HTML ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 표시 줄. 「가성비 최고 · 근거 A · 돈 안 듦 · 시간 조금 · 의지력 조금 · 얻는 것 시간(보통)」
export function markers(e) {
  const t = e.tags;
  return [
    { k: 'value', v: `가성비 ${t.value}`, c: { 최고: 'best', 높음: 'good', 보통: 'fair' }[t.value] },
    { k: 'grade', v: `근거 ${e.grade}`, c: `g${e.grade.toLowerCase()}` },
    t.money && { k: 'money', v: t.money }, t.time && { k: 'time', v: t.time }, t.will && { k: 'will', v: t.will },
    t.kind && { k: 'kind', v: `얻는 것 ${t.kind}${t.gain ? `(${t.gain})` : ''}` },
  ].filter(Boolean);
}

export const markersHtml = e => `<p class="marks">${markers(e).map(m => `<span class="m m-${m.k}${m.c ? ` ${m.c}` : ''}">${m.v}</span>`).join('<span class="dot"> · </span>')}</p>`;

export const field = (cls, label, html) => html ? `<div class="f f-${cls}">\n<h4>${label}</h4>\n${html}\n</div>\n` : '';

// 웹(한 페이지·절 페이지). 첫 문단까지 바로 보이고, 나머지는 접어 둔다(open이면 펼친 채).
export function webEntry(e, { open = false, level = 3, permalink = '' } = {}) {
  const extra = e.gradeText.length > 1 ? `<p class="grade-note">근거 등급: ${esc(e.gradeText)}</p>\n` : '';
  return `<section class="entry" id="${e.id}" data-v="${e.tags.value}" data-g="${e.grade}" data-m="${e.tags.raw.钱 ?? ''}" data-t="${e.tags.raw.时间 ?? ''}" data-w="${e.tags.raw.毅力 ?? ''}" data-k="${e.tags.kind}">
<h${level}><a class="no" href="${permalink || `#${e.id}`}" aria-label="${e.n}번 항목 주소">${e.n}</a> ${e.titleHtml}</h${level}>
${markersHtml(e)}
<div class="lead">${e.leadHtml}</div>
<details class="more"${open ? ' open' : ''}>
<summary>비용과 근거</summary>
${field('cost', LABEL.비용, e.costHtml)}${field('gain', LABEL.이득, e.gainHtml)}${field('note', LABEL.비고, e.noteHtml)}${extra}<div class="f f-src">
<h4>출처</h4>
<ul>
${e.sourcesHtml.map(s => `<li>${s}</li>`).join('\n')}
</ul>
${e.checked.length ? `<p class="checked">${e.checked.map(esc).join(', ')}</p>\n` : ''}</div>
</details>
</section>
`;
}
