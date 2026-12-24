$--
$-- 한국어판 PDF용 pandoc typst 템플릿. $body$와 메타데이터 몇 개만 쓴다(pdf.mjs 참고).
$-- 판형은 46배판에 가까운 182×257mm. 색은 표지와 같은 파랑·형광 노랑·먹색. upstream 파일(tools/pdf)은 고치지 않는다.
$-- 처음부터 divider까지는 pandoc이 만든 본문이 쓰는 보조 정의(`pandoc -D typst`에서 옮김). 지우지 않는다.
$--
#set terms(hanging-indent: 1.5em)

#set table(inset: 6pt, stroke: none)
#show table.cell: it => align(left, it)

#let horizontalRule = line(start: (25%, 0%), end: (75%, 0%))
#let divider = if "divider" in std { divider } else { horizontalRule }

#show figure.where(kind: table): set figure.caption(position: top)
#show figure.where(kind: image): set figure.caption(position: bottom)
#show figure: set block(breakable: true)
#set smartquote(enabled: false)

// ---------- 판면 ----------
#let blue = rgb("#1f3bd1")
#let mark = rgb("#ffe14a")
#let ink = rgb("#15171f")
#let gray = rgb("#565b6b")
#let serif = ("Noto Serif CJK KR", "Noto Serif KR", "Source Han Serif K", "Malgun Gothic")
#let sans = ("Noto Sans CJK KR", "Noto Sans KR", "Source Han Sans K", "Malgun Gothic")
#let title-text = "$booktitle$"

#set document(title: title-text, author: ("eternity4719", "HowToLiveBetter-KR"), description: "$subtitle$", keywords: ("생활", "건강", "법률", "가계"))
#set text(font: serif, size: 9.4pt, fill: ink, lang: "ko", region: "kr")
// 한국어 줄바꿈은 띄어쓰기 단위(CSS word-break: keep-all). typst에는 이 옵션이 없고 한글 음절 사이마다 줄을 바꿀 수 있어
// 「나 / 왔습니다」처럼 어절이 쪼개진다. 한글이 든 어절(붙은 문장부호 포함)을 box에 넣어 막는다.
// 낫표는 box 밖에 둔다(안에 넣으면 앞뒤 공백이 텍스트 추출에서 사라진다). '/', '；', '，'에서는 끊을 수 있다.
// 28자를 넘는 덩어리는 넣지 않는다. 칸보다 넓은 box는 안에서 글자 단위로 줄을 바꾼다.
#show regex("[^\\s/；，、「」『』]*\\p{Hangul}[^\\s/；，、「」『』]*[/；，、]?"): it => {
  if it.text.clusters().len() <= 28 { box(it) } else { it }
}
#set par(justify: false, leading: 0.92em, spacing: 1.15em)
#set list(indent: 0em, body-indent: 0.5em, spacing: 0.85em, marker: text(fill: gray)[·])
#show link: set text(fill: blue)
#show raw: set text(font: ("DejaVu Sans Mono", "Noto Sans Mono CJK KR"), size: 8.4pt)
#set table(stroke: (x, y) => (top: 0.5pt + luma(190)), inset: (x: 0pt, y: 6pt), column-gutter: 10pt)
#show table: set text(size: 8.8pt)

#show heading: set text(font: sans, weight: "bold")
#show heading: set block(sticky: true)
#show heading.where(level: 2): set text(12pt)
#show heading.where(level: 2): set block(above: 2em, below: 0.9em)

// ---------- 쪽머리·쪽번호 ----------
#let in-body = state("in-body", false)
#let running-head = context {
  let here-page = here().page()
  if query(<opener>).any(m => m.location().page() == here-page) { return }
  let seen = query(selector(heading.where(level: 1)).before(here()))
  if seen.len() == 0 { return }
  set text(font: sans, size: 7.6pt, fill: gray)
  if calc.odd(here-page) { align(right, seen.last().body) } else { align(left, title-text) }
}
#let folio = context {
  set text(font: sans, size: 8pt, fill: gray)
  let n = counter(page).display()
  if calc.odd(here().page()) { align(right, n) } else { align(left, n) }
}

// ---------- 앞뒤 붙이 ----------
#let front-title(t) = {
  pagebreak(weak: true)
  [#metadata(none) <opener>]
  v(1.2cm)
  { show heading: set text(size: 20pt); heading(level: 1, t) }
  v(0.7cm)
}
#let toc() = {
  pagebreak(weak: true)
  [#metadata(none) <opener>]
  v(1.2cm)
  text(font: sans, size: 20pt, weight: "bold")[차례]
  v(0.7cm)
  set text(font: sans, size: 9.6pt)
  set par(leading: 0.6em)
  context for h in query(heading.where(level: 1)) {
    let n = if h.numbering != none { str(counter(heading).at(h.location()).first()) } else { "" }
    block(above: 0.7em, below: 0pt, link(h.location(), text(fill: ink, grid(columns: (20pt, 1fr, auto), text(weight: "bold", fill: blue, n), h.body, text(fill: gray)[#counter(page).at(h.location()).first()]))))
  }
}
#let body-start() = { pagebreak(weak: true) }
#let colophon(..rows) = {
  set text(font: sans, size: 8.8pt)
  table(columns: (2.4cm, 1fr), ..rows.pos().map(r => (text(fill: gray, r.at(0)), r.at(1))).flatten())
  v(0.4cm)
}

// ---------- 본문 ----------
#let chapter(n, t) = {
  pagebreak(weak: true)
  [#metadata(none) <opener>]
  block(width: 100%, stroke: (top: 4pt + blue), inset: (top: 14pt), below: 1.2cm)[
    #text(font: sans, size: 52pt, weight: "black", fill: blue, tracking: -0.03em)[#n]
    #v(-1.15cm)
    #show heading: it => text(size: 23pt, weight: "black", it.body)
    #counter(heading).update(n - 1)
    #heading(level: 1, numbering: "1.", t)
  ]
}
#let chapter-intro(body) = { set text(size: 9.8pt); body }
#let chapter-contents() = {
  v(0.5cm)
  block(sticky: true, text(font: sans, size: 9pt, weight: "bold", fill: gray)[이 절의 항목])
  context {
    let start = here()
    let next = query(selector(heading.where(level: 1)).after(start)).at(0, default: none)
    let items = query(selector(heading.where(level: 3)).after(start)).filter(h => next == none or h.location().page() < next.location().page() or (h.location().page() == next.location().page() and h.location().position().y < next.location().position().y))
    set text(font: sans, size: 8.4pt)
    set par(leading: 0.62em)
    for h in items {
      block(above: 0.75em, below: 0.75em, breakable: false, link(h.location(), text(fill: ink, grid(columns: (1fr, auto), column-gutter: 14pt, h.body, text(fill: gray)[#counter(page).at(h.location()).first()]))))
    }
  }
  pagebreak(weak: true)
}
#let entry(n, t, value, vclass, grade, rest, src) = block(above: 2.8em, below: 1.25em, sticky: true, width: 100%, stroke: (top: 0.5pt + luma(170)), inset: (top: 11pt))[
  #show heading: set text(size: 12.2pt)
  #show heading: set block(above: 0pt, below: 0pt)
  #set par(leading: 0.62em)
  #heading(level: 3, numbering: none)[#text(fill: blue)[#n.] #t]
  #v(0.22cm)
  #text(font: sans, size: 7.8pt, fill: gray)[#if vclass == "best" { highlight(fill: mark, extent: 1.5pt, text(fill: ink, weight: "bold", value)) } else if vclass == "good" { text(fill: ink, weight: "bold", value) } else { value } · #text(fill: ink, weight: "bold", grade) · #rest#context { let q = query(src); if q.len() > 0 [ · #link(src, text(fill: gray)[출처 #counter(page).at(src).first()쪽])] }]
]
#let field(label, body) = {
  block(above: 1.35em, below: 0.55em, sticky: true, text(font: sans, size: 8.4pt, weight: "bold", fill: gray, label))
  body
}
#let unsure(body) = block(above: 2.6em, width: 100%, fill: luma(245), inset: 12pt)[
  #set text(size: 8.4pt)
  #text(font: sans, weight: "bold")[아직 확인하지 못한 것]
  #body
]

// ---------- 출처 ----------
#let sources-open() = {
  pagebreak(weak: true)
  [#metadata(none) <opener>]
  block(width: 100%, stroke: (top: 4pt + blue), inset: (top: 14pt), below: 0.8cm, { show heading: set text(size: 23pt, weight: "black"); heading(level: 1)[출처] })
  text(size: 8.6pt)[절과 항목 번호 순서대로 실었습니다. 전자책에서는 파란 글자를 누르면 원문이 열립니다.]
  v(0.5cm)
}
#let sources(body) = {
  set text(font: sans, size: 6.9pt)
  set par(leading: 0.6em, spacing: 0.95em)
  columns(2, gutter: 14pt, body)
}
#let src-chapter(n, t) = block(above: 2em, below: 1em, sticky: true, text(size: 9pt, weight: "bold")[#n. #t])
#let src(n, back, body) = grid(columns: (15pt, 1fr), link(back, text(weight: "bold", fill: blue)[#n]), { body; v(0.7em) })

// ---------- 표지 ----------
#set page(width: 182mm, height: 257mm, margin: 0pt, header: none, footer: none)
#page(fill: blue, align(center + horizon, image("/kr-harness/ebook/assets/cover.jpg", height: 100%, alt: title-text + ". " + "$subtitle$")))
#set page(margin: (inside: 23mm, outside: 19mm, top: 22mm, bottom: 21mm), header: none, footer: none)
#pagebreak(weak: true)
#align(center)[
  #v(5cm)
  #text(font: sans, size: 27pt, weight: "black")[#title-text]
  #v(0.3cm)
  #text(font: sans, size: 11pt)[$subtitle$]
  #v(6.5cm)
  #text(font: sans, size: 9pt, fill: gray)[eternity4719 지음 \ HowToLiveBetter-KR 기여자 엮음 \ $stamp$]
]
#pagebreak()

// ---------- 본문 ----------
#set page(header: running-head, footer: folio)

$body$
