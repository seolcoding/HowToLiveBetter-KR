// 표지 assets/cover.jpg(전자책 표지)와 assets/og.png(공유 그림)를 cover.typ에서 다시 만든다.
// 표지를 고쳤을 때만 손으로 돌리고 결과를 커밋한다: node kr-harness/ebook/cover.mjs
// 필요한 것: typst(환경변수 TYPST로 지정 가능), 글꼴 Noto Sans CJK KR, JPEG 변환용 python3 + Pillow.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { HERE, readKrBook } from './lib.mjs';
import { shortTitle } from './html.mjs';
import { SUBTITLE } from './front.mjs';
import { receiptRows } from './receipt.mjs';

const TYPST = process.env.TYPST || 'typst';
const book = readKrBook({ gate: false });
const rows = JSON.stringify(receiptRows(book, () => '').map(({ cost, gain }) => ({ cost, gain })));
const out = name => resolve(HERE, 'assets', name);
mkdirSync(resolve(HERE, 'assets'), { recursive: true });
const make = (kind, file, ppi) => execFileSync(TYPST, ['compile', resolve(HERE, 'cover.typ'), out(file), '--root', HERE, '--ppi', String(ppi),
  '--input', `kind=${kind}`, '--input', `rows=${rows}`, '--input', `title=${shortTitle(book)}`, '--input', `sub=${SUBTITLE}`], { stdio: 'inherit' });
make('cover', 'cover.png', 144);
make('og', 'og.png', 72);
execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=90,optimize=True)', out('cover.png'), out('cover.jpg')]);
rmSync(out('cover.png'));
console.log('[cover] assets/cover.jpg, assets/og.png');
