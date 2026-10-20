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

/*
 * 視覺方向定案（D-C22）：單一淺色主題，ab2 的色票。文字一律 ≥4.6（CI 門檻，高於 WCAG 的 4.5）、非文字圖形 ≥3.1、大字（≥24px 或 ≥18.66px 粗體）≥3。
 * 每個文字色只檢查它實際放得上去的底（介面表面：白紙、對話框面 --dlg、狀態列 --ui-tint、視窗標題列的藍、雙色調照片位）。
 */
const TEXT_ON: Record<string, string[]> = {
  paper: ['ink', 'ink-2', 'ui', 'ui-deep', 'place', 'people', 'story'],
  dlg: ['ink', 'ink-2', 'ui-deep'],
  'ui-tint': ['ink', 'ink-2', 'ui-deep'],
  'ui-soft': ['ink', 'ui-deep'],
  hl: ['ink'],
};
const LENS_DLG = ['people', 'story']; // 視角色字也會出現在對話框面與狀態列上的兩個（--place 同 --ui，在 dlg 5.39）
const GRAPHIC = ['fold-edge'];
const LENS = ['place', 'people', 'story'];

test('文字色在各個介面表面上都 ≥ 4.6', () => {
  for (const [bg, list] of Object.entries(TEXT_ON)) for (const fg of list) {
    const r = ratio(color(fg), color(bg));
    assert.ok(r >= 4.6, `--${fg} 在 --${bg} 上只有 ${r.toFixed(2)}`);
  }
  for (const fg of [...LENS_DLG, 'place']) for (const bg of ['dlg', 'ui-tint']) assert.ok(ratio(color(fg), color(bg)) >= 4.6, `--${fg} 在 --${bg} 上只有 ${ratio(color(fg), color(bg)).toFixed(2)}`);
});

test('白字在介面藍上（視窗標題列的漸層 --ui-deep → --ui、按鈕、印章）都 ≥ 4.6', () => {
  for (const bg of ['ui', 'ui-deep']) {
    const r = ratio(color('paper'), color(bg));
    assert.ok(r >= 4.6, `白字在 --${bg} 上只有 ${r.toFixed(2)}`);
  }
});

test('雙色調照片位上的字：白字在中段（--duo-2）與深端（--duo-1）≥ 4.6；左上角的字（--on-duo-top＝--duo-1）在淺端（--duo-3）≥ 4.6；底部小字在漸層 70% 以後（--duo-2 與 --duo-1 的 40% 混色）≥ 4.6', () => {
  for (const bg of ['duo-2', 'duo-1']) assert.ok(ratio(color('on-duo'), color(bg)) >= 4.6, `--on-duo 在 --${bg} 上`);
  assert.match(root, /--on-duo-top:\s*var\(--duo-1\)/);
  assert.ok(ratio(color('duo-1'), color('duo-3')) >= 4.6, '--duo-1 在 --duo-3 上');
  const mid = layer(rgb(color('duo-2')), rgb(color('duo-1')), 0.4);
  assert.ok(ratioRGB(rgb(color('on-duo-2')), mid) >= 4.6, '--on-duo-2 在漸層 70% 處');
  // ab2 把白字放在淺端上只有 1.8:1：留著這個數字，提醒為什麼左上角不用 --on-duo
  assert.ok(ratio(color('on-duo'), color('duo-3')) < 3, '白字在淺端不夠，所以左上角的字改深色');
});

test('照片上的草寫大標（--neon，Ballet ≥26px 屬大字，門檻 3）：在深端與中段 ≥ 3；在淺端不夠（草寫要放在照片的暗部）', () => {
  assert.ok(ratio(color('neon'), color('duo-1')) >= 3);
  assert.ok(ratio(color('neon'), color('duo-2')) >= 3);
  assert.ok(ratio(color('neon'), color('duo-3')) < 3, '淺端 1.46:1：草寫不能放在雙色調的淺色區域（待 AD 決定要不要加深色襯底）');
});

test('非文字圖形色在白紙上 ≥ 3.1：資料圖形的線（--fold-edge）與介面色（--ui：焦點框、環、選取）', () => {
  for (const fg of [...GRAPHIC, 'ui', 'ui-deep']) {
    const r = ratio(color(fg), color('paper'));
    assert.ok(r >= 3.1, `--${fg} 在 --paper 上只有 ${r.toFixed(2)}`);
  }
  // --line 只是純分隔線（不當資料圖形）：低於 3.1 是樣稿的設計，不拿它畫資料
  assert.ok(ratio(color('line'), color('paper')) < 3.1);
});

test('算法和 ab2 的對比表一致（tokens.css 的註解數字；paper／dlg）', () => {
  const expect: [string, number, number][] = [
    ['ink', 15.1, 13.35], ['ink-2', 7.17, 6.34], ['ui', 6.1, 5.39], ['ui-deep', 9.39, 8.3], ['place', 6.1, 5.39], ['people', 5.51, 4.87], ['story', 5.7, 5.03],
  ];
  for (const [fg, p, d] of expect) {
    assert.equal(ratio(color(fg), color('paper')).toFixed(2), p.toFixed(2), `--${fg}／--paper`);
    assert.equal(ratio(color(fg), color('dlg')).toFixed(2), d.toFixed(2), `--${fg}／--dlg`);
  }
  assert.equal(ratio(color('fold-edge'), color('paper')).toFixed(2), '3.12');
  assert.equal(ratio(color('ink'), color('hl')).toFixed(2), '11.19');
});

test('刪除的灰階（--paper-2、--ink-3、--ink-4）不再出現：次要文字一律 --ink-2，圖形線用 --fold-edge', () => {
  assert.doesNotMatch(css, /--(paper-2|ink-3|ink-4):/);
});

/** 水洗色＝實色以 20% 混進白紙（AD 3.4 第 4 點）。tokens.css 只留有使用者的 --place-wash；另外兩個由實色算出，對比檢查三個都算 */
const washOf = (solid: RGB): RGB => solid.map((v) => 0.2 * v + 0.8) as RGB;
const WASH = LENS.map((l) => [l, washOf(rgb(color(l)))] as const);

test('水洗色＝實色以 20% 混進白紙：tokens.css 裡的 --place-wash 和算出來的一致', () => {
  const wash = rgb(color('place-wash'));
  washOf(rgb(color('place'))).forEach((v, i) => assert.ok(Math.abs(v - wash[i]) <= 1 / 255, `--place-wash 的第 ${i} 個通道`));
});

test('畫在水洗底上的文字只能用 --ink、--ink-2（兩者在三個水洗底上都 ≥ 4.6）；視角色（--place／--people／--story）的字在水洗底上不夠', () => {
  for (const [l, bg] of WASH) {
    for (const fg of ['ink', 'ink-2']) {
      const r = ratioRGB(rgb(color(fg)), bg);
      assert.ok(r >= 4.6, `--${fg} 在 --${l}-wash 上只有 ${r.toFixed(2)}`);
    }
    for (const lens of LENS) {
      const r = ratioRGB(rgb(color(lens)), bg);
      assert.ok(r < 4.6, `--${lens} 在 --${l}-wash 上是 ${r.toFixed(2)}：如果它過了，下面的「禁用視角色字」掃描可以放寬`);
    }
  }
});

test('元件的 CSS：同一條規則裡，水洗底和視角色的文字不能同時出現（改用 --ink 或 --ink-2）', () => {
  const bad = /--(place|people|story)-wash/;
  const TEXT_LENS = /(^|[;{\s])color:\s*var\(--(place|people|story)\)/;
  const hits: string[] = [];
  for (const f of files('src').filter((x) => /\.(css|astro)$/.test(x) && !x.endsWith('tokens.css'))) {
    const src = readFileSync(f, 'utf8');
    const css = f.endsWith('.css') ? src : [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) if (bad.test(rule) && TEXT_LENS.test(rule)) hits.push(`${f}：${rule.trim().slice(0, 60)}`);
  }
  assert.deepEqual(hits, []);
  // 掃描本身擋得住
  assert.ok(bad.test('.hl { background: var(--place-wash); color: var(--place); }') && TEXT_LENS.test('.hl { background: var(--place-wash); color: var(--place); '));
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
