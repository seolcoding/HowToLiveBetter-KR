// 표지(cover.jpg, 1600×2400)와 공유 그림(og.png, 1200×630). 만들기: node kr-harness/ebook/cover.mjs
// 글꼴은 Noto Sans CJK KR. 영수증 네 줄은 receipt.mjs가 본문 수치와 맞는지 확인한 뒤 sys.inputs로 넘긴다.
#let kind = sys.inputs.at("kind", default: "cover")
#let rows = json(bytes(sys.inputs.at("rows", default: "[]")))
#let title = sys.inputs.at("title", default: "가성비 인생 가이드")
#let sub = sys.inputs.at("sub", default: "")
#let blue = rgb("#1f3bd1")
#let mark = rgb("#ffe14a")
#let ink = rgb("#15171f")
#set text(font: "Noto Sans CJK KR", lang: "ko", fill: white)
#set par(leading: 0.62em, spacing: 0.8em)

#let zigzag(w, n) = {
  let s = w / n
  polygon(fill: white, (0pt, 0pt), ..range(n).map(i => ((i + 0.5) * s, s * 0.62)).enumerate().map(((i, p)) => (p, ((i + 1) * s, 0pt))).flatten().chunks(2).map(c => (c.at(0), c.at(1))), )
}
#let receipt(w, sz) = block(width: w)[
  #set align(left + top)
  #block(width: w, fill: white, inset: (x: sz * 1.7, top: sz * 1.9, bottom: sz * 1.1), below: 0pt)[
    #set text(fill: ink, size: sz)
    #text(size: sz * 1.5, weight: "black")[영수증]
    #v(sz * 0.55)
    #grid(columns: (1fr, 1fr), text(fill: luma(100), size: sz * 0.86)[들인 것], align(right, text(fill: luma(100), size: sz * 0.86)[얻은 것]))
    #for (i, r) in rows.enumerate() {
      line(length: 100%, stroke: (paint: luma(140), thickness: sz * 0.06, dash: "dashed"))
      grid(columns: (1fr, 1.2fr), column-gutter: sz, text(weight: "medium", r.cost), align(right, if i == 1 { highlight(fill: mark, top-edge: 0.95em, bottom-edge: -0.2em, text(weight: "bold", r.gain)) } else { text(weight: "bold", r.gain) }))
    }
  ]
  #zigzag(w, 26)
]

#if kind == "cover" [
  #set page(width: 800pt, height: 1200pt, margin: 0pt, fill: blue)
  #place(top + left, dx: 62pt, dy: 66pt, text(size: 27pt, weight: "medium")[#sub])
  #place(top + left, dx: 50pt, dy: 124pt)[
    #set par(leading: 0.235em)
    #text(size: 207pt, weight: "black", tracking: -0.05em)[가성비\ 인생\ 가이드]
  ]
  #place(bottom + right, dx: -46pt, dy: -98pt, rotate(-3deg, receipt(590pt, 23.5pt)))
  #place(bottom + left, dx: 62pt, dy: -48pt, text(size: 19pt)[eternity4719 지음 #h(14pt) HowToLiveBetter-KR 엮음])
] else [
  #set page(width: 1200pt, height: 630pt, margin: 0pt, fill: blue)
  #place(left + horizon, dx: 70pt, block(width: 520pt)[
    #set par(leading: 0.36em)
    #text(size: 104pt, weight: "black", tracking: -0.045em)[가성비\ 인생\ 가이드]
    #v(-30pt)
    #text(size: 22pt, weight: "medium")[#sub]
  ])
  #place(right + horizon, dx: -64pt, rotate(-3deg, receipt(570pt, 22pt)))
]
