// 표지와 첫 화면의 영수증 네 줄. 수치는 본문 항목에 있는 것만 쓴다. 본문에서 사라지면 빌드가 멈춘다.
export const RECEIPT = [
  { ch: 1, n: 1, cost: '안전띠 매기 2초', gain: '치명상 위험 45% 감소', must: ['2초', '45%'] },
  { ch: 4, n: 4, cost: '지난 기록 보기 몇 분', gain: '제때 끝낸 사람 두 배', must: ['몇 분', '29.3%', '60.0%'] },
  { ch: 5, n: 18, cost: '펀드 보수 1% 견주기', gain: '30년 뒤 약 26% 차이', must: ['1%', '26%'] },
  { ch: 14, n: 1, cost: '2단계 인증 두세 분', gain: '피싱 열에 아홉 차단', must: ['두세 분', '열에 아홉 넘게'] },
];
export function receiptRows(book, hrefOf) {
  return RECEIPT.map(r => {
    const e = book.ready.find(c => c.num === r.ch)?.parsed.entries.find(x => x.n === r.n);
    const text = e ? [e.lead, e.cost, e.gain, e.note].join(' ') : '';
    const gone = r.must.filter(m => !text.includes(m));
    if (gone.length) throw new Error(`표지 영수증의 「${r.cost}」 수치(${gone.join(', ')})가 제${r.ch}절 제${r.n}항에 없습니다. receipt.mjs를 고치세요`);
    return { ...r, href: hrefOf(book.ready.find(c => c.num === r.ch), `e${r.n}`) };
  });
}
