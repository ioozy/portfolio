// CI 對比檢查（spec 2.1、9.4）：文字 <4.6、圖形 <3.1 就失敗。顏色直接從 tokens.css 讀，不另外抄一份。
// G2（R-08）：灰階改成兩個錨點的等比階梯，文氏圖選取深度改 --wash-on；這裡把三重交集也算進去。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
const color = (name: string): string => {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  assert.ok(m, `tokens.css 找不到 --${name}`);
  return m[1];
};
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lumRGB = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratioRGB = (a: RGB, b: RGB) => {
  const [x, y] = [lumRGB(a), lumRGB(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const ratio = (a: string, b: string) => ratioRGB(rgb(a), rgb(b));
/** multiply 疊色：一層不透明度 a、顏色 c 疊在底 bg 上 */
const layer = (bg: RGB, c: RGB, a: number): RGB => bg.map((v, i) => v * (1 - a + a * c[i])) as RGB;

const BG = ['paper', 'paper-2'];
const TEXT = ['ink', 'ink-2', 'ink-3', 'place', 'people', 'story'];
const GRAPHIC = ['ink-4'];
const LENS = ['place', 'people', 'story'];

test('文字色在 paper、paper-2 上都 ≥ 4.6', () => {
  for (const fg of TEXT) for (const bg of BG) {
    const r = ratio(color(fg), color(bg));
    assert.ok(r >= 4.6, `--${fg} 在 --${bg} 上只有 ${r.toFixed(2)}`);
  }
});

test('非文字圖形色在 paper、paper-2 上都 ≥ 3.1', () => {
  for (const fg of GRAPHIC) for (const bg of BG) {
    const r = ratio(color(fg), color(bg));
    assert.ok(r >= 3.1, `--${fg} 在 --${bg} 上只有 ${r.toFixed(2)}`);
  }
});

test('算法和 40-G2（R-08）的對比表一致（paper-2／paper）', () => {
  const expect: [string, number, number][] = [
    ['ink', 12.98, 14.55], ['ink-2', 8.03, 9.0], ['ink-3', 5.05, 5.66], ['ink-4', 3.12, 3.5],
    ['line', 1.91, 2.14], ['place', 7.63, 8.55], ['people', 4.83, 5.41], ['story', 4.64, 5.2],
  ];
  for (const [fg, p2, p] of expect) {
    assert.equal(ratio(color(fg), color('paper-2')).toFixed(2), p2.toFixed(2), `--${fg}／--paper-2`);
    assert.equal(ratio(color(fg), color('paper')).toFixed(2), p.toFixed(2), `--${fg}／--paper`);
  }
});

test('灰階是兩個錨點的等比階梯：--ink-3 ＝ 5.0 附近、--ink-4 ＝ 3.1 附近（paper-2 上），倍數一致', () => {
  const r = (n: string) => ratio(color(n), color('paper-2'));
  const k = r('ink-3') / r('ink-4'); // 5.0 ÷ 3.1 ≈ 1.613
  assert.ok(Math.abs(k - 1.613) < 0.02, `錨點倍數 ${k.toFixed(3)}`);
  // 上一級（ink-2）與上上一級（ink）：以「比白紙多出來的對比」計，各按同一個倍數
  const step = (x: number) => x - 1;
  assert.ok(Math.abs(step(r('ink-2')) / step(r('ink-3')) - k) < 0.2, '--ink-2 的階梯倍數');
});

/** 水洗色＝實色以 20% 混進白紙（AD 3.4 第 4 點）。tokens.css 只留有使用者的 --place-wash；另外兩個由實色算出，對比檢查三個都算 */
const washOf = (solid: RGB): RGB => solid.map((v) => 0.2 * v + 0.8) as RGB;
const WASH = LENS.map((l) => [l, washOf(rgb(color(l)))] as const);

test('水洗色＝實色以 20% 混進白紙：tokens.css 裡的 --place-wash 和算出來的一致', () => {
  const wash = rgb(color('place-wash'));
  washOf(rgb(color('place'))).forEach((v, i) => assert.ok(Math.abs(v - wash[i]) <= 1 / 255, `--place-wash 的第 ${i} 個通道`));
});

test('畫在水洗底上的文字只能用 --ink、--ink-2（兩者在三個水洗底上都 ≥ 4.6）；--ink-3 在水洗底上不夠（UX G2 U1）', () => {
  for (const [l, bg] of WASH) {
    for (const fg of ['ink', 'ink-2']) {
      const r = ratioRGB(rgb(color(fg)), bg);
      assert.ok(r >= 4.6, `--${fg} 在 --${l}-wash 上只有 ${r.toFixed(2)}`);
    }
    const r3 = ratioRGB(rgb(color('ink-3')), bg);
    assert.ok(r3 < 4.6, `--ink-3 在 --${l}-wash 上是 ${r3.toFixed(2)}：如果它過了，下面的「禁用 ink-3」掃描可以放寬`);
    assert.ok(r3 > 4.0 && r3 < 4.4, `--ink-3 在 --${l}-wash 上 ${r3.toFixed(2)}（UX 量到 4.05–4.32）`);
  }
});

test('元件的 CSS：同一條規則裡，水洗底和 --ink-3 文字不能同時出現（改用 --ink-2）', () => {
  const bad = /--(place|people|story)-wash/;
  const hits: string[] = [];
  for (const f of files('src').filter((x) => /\.(css|astro)$/.test(x) && !x.endsWith('tokens.css'))) {
    const src = readFileSync(f, 'utf8');
    const css = f.endsWith('.css') ? src : [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) if (bad.test(rule) && /(^|[;{\s])color:\s*var\(--ink-3\)/.test(rule)) hits.push(`${f}：${rule.trim().slice(0, 60)}`);
  }
  assert.deepEqual(hits, []);
  // 掃描本身擋得住
  assert.ok(bad.test('.hl { background: var(--place-wash); color: var(--ink-3); }') && /(^|[;{\s])color:\s*var\(--ink-3\)/.test('.hl { background: var(--place-wash); color: var(--ink-3); '));
});

/* 文氏圖（spec 6.4；AD R-08）：不透明度讀 tokens.css 的 --wash（平常 20%）、--wash-on（選取 26%）、--wash-off（未選 8%），不另外抄一份 */
const opacity = (name: string): number => {
  const m = root.match(new RegExp(`--${name}:\\s*(\\.?\\d*\\.\\d+|\\d+)\\s*;`));
  assert.ok(m, `tokens.css 找不到 --${name}`);
  return Number(m[1]);
};
const VENN = { wash: opacity('wash'), washOn: opacity('wash-on'), washOff: opacity('wash-off') };

test('--ink 在三個水洗色、兩兩交集、三重交集上都 ≥ 4.6（文氏圖標籤，spec 6.4；token 的平常與選取深度）', () => {
  const paper = rgb(color('paper'));
  const ink = rgb(color('ink'));
  for (const [l, bg] of WASH) assert.ok(ratioRGB(ink, bg) >= 4.6, `--ink 在 --${l}-wash 上`);
  for (const a of [VENN.wash, VENN.washOn]) {
    let all = paper;
    for (const l of LENS) all = layer(all, rgb(color(l)), a);
    const triple = ratioRGB(ink, all);
    assert.ok(triple >= 4.6, `不透明度 ${a}：三重交集 --ink 只有 ${triple.toFixed(2)}`);
    for (const [x, y] of [['place', 'people'], ['place', 'story'], ['people', 'story']]) {
      const pair = ratioRGB(ink, layer(layer(paper, rgb(color(x)), a), rgb(color(y)), a));
      assert.ok(pair >= 4.6, `不透明度 ${a}：${x}∩${y} 只有 ${pair.toFixed(2)}`);
    }
  }
});

test('舊的選取深度（36%）會讓三重交集低於門檻：這個檢查真的擋得住', () => {
  const paper = rgb(color('paper'));
  let all = paper;
  for (const l of LENS) all = layer(all, rgb(color(l)), 0.36);
  assert.ok(ratioRGB(rgb(color('ink')), all) < 4.6);
});

test('文氏圖 token：選取 26%（G2 改的，spec 舊值 36%）、平常 20%、未選 8%；選取比平常深、未選比平常淡、選取與未選差 3 倍以上', () => {
  assert.equal(VENN.washOn, 0.26);
  assert.equal(VENN.wash, 0.2);
  assert.equal(VENN.washOff, 0.08);
  assert.ok(VENN.washOff < VENN.wash && VENN.wash < VENN.washOn);
  assert.ok(VENN.washOn / VENN.washOff >= 3, '一眼看得出哪個被選（共識 P4）');
});

test('選取深度比 36% 低的原因被守住：token 若改回 36%，上面的 4.6 檢查會失敗', () => {
  const paper = rgb(color('paper'));
  let all = paper;
  for (const l of LENS) all = layer(all, rgb(color(l)), 0.36);
  assert.ok(ratioRGB(rgb(color('ink')), all) < 4.6);
  assert.ok(VENN.washOn < 0.36);
});
