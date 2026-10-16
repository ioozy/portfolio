// 字數上限和版面一致（Q-24、N19、M10）：「我做的部分」「決策」每條在 375px 寬要排成一行。數值從 tokens.css 讀，不另外抄。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { L, STRESS_WIDTHS } from '../src/lib/limits.ts';
import { displayWidth, charCount } from '../src/lib/text.ts';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {'))); // 手機（<768）的值
const tok = (name: string) => root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
/** clamp(16px, .09vw + 15.65px, 17px) 在寬度 w 的值 */
const clampAt = (v: string, w: number) => {
  const m = v.match(/clamp\(([\d.]+)px,\s*([\d.]+)vw\s*\+\s*([\d.]+)px,\s*([\d.]+)px\)/)!;
  return Math.min(Number(m[4]), Math.max(Number(m[1]), (Number(m[2]) * w) / 100 + Number(m[3])));
};
/** `--list-indent` 可以寫 px、em（以內文字級計）或 calc(n * var(--fs-body))；沒有這個 token 時是瀏覽器預設的 40px */
const indentPx = (width: number) => {
  const v = tok('list-indent');
  if (!v) return 40;
  const calc = v.match(/^calc\(([\d.]+)\s*\*\s*var\(--fs-body\)\)$/);
  if (calc) return Number(calc[1]) * clampAt(tok('fs-body')!, width);
  const n = Number(v.replace(/(px|em)$/, ''));
  return v.endsWith('em') ? n * clampAt(tok('fs-body')!, width) : n;
};

export function zhPerLine(width: number, indent = indentPx(width)) {
  const fs = clampAt(tok('fs-body')!, width);
  const ls = Number(tok('ls-body')!.replace('em', ''));
  const margin = Number(tok('margin')!.replace('px', ''));
  return Math.floor((width - 2 * margin - indent) / (fs * (1 + ls)));
}

test('「我做的部分」（有編號欄）與「決策」（不編號、不縮排）每條中文上限 ≤ 375px 寬時一行放得下的字數', () => {
  const cap = zhPerLine(375);
  const capPlain = zhPerLine(375, 0); // 決策不縮排（Q-24 補、L5）
  console.log(`375px：清單縮排 ${indentPx(375).toFixed(1)}px → 一行 ${cap} 字（上限 我做的部分 ${L.myPart.zh}）；決策不縮排 ${capPlain} 字（上限 ${L.decision.zh}）`);
  assert.ok(L.myPart.zh <= cap, `「我做的部分」上限 ${L.myPart.zh} 字，但 375px 一行只放得下 ${cap} 字`);
  assert.ok(L.decision.zh <= capPlain, `「決策」上限 ${L.decision.zh} 字，但 375px 一行只放得下 ${capPlain} 字`);
});

test('這個檢查擋得住：決策如果也縮排 1.5 字（19 字），上限 20 就放不下', () => {
  assert.ok(L.decision.zh > zhPerLine(375), '把決策也縮排的話一行只有 19 字，所以決策必須維持不縮排');
});

test('縮排用瀏覽器預設的 40px 時，20 字放不下（現行 D-A23 的理由不成立之處）', () => {
  // 驗算本身：把縮排換成 40px，375px 只放得下 18 字
  const fs = clampAt(tok('fs-body')!, 375);
  const ls = Number(tok('ls-body')!.replace('em', ''));
  const margin = Number(tok('margin')!.replace('px', ''));
  assert.equal(Math.floor((375 - 2 * margin - 40) / (fs * (1 + ls))), 18);
});

test('案例頁的清單真的用 --list-indent，320px 一行放不下的條目折行時不留單字', () => {
  const caseCss = readFileSync(new URL('../src/layouts/Case.astro', import.meta.url), 'utf8');
  // F-8（AD 60 第 3 點）：編號用 counter 畫在欄左緣，文字從 --list-indent 起；<ol> 明寫 role="list"（list-style: none 會讓 Safari 拿掉清單語意）
  assert.match(caseCss, /ol\.body li\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*var\(--list-indent\)\s+1fr/);
  assert.match(caseCss, /ol\.body\s*\{[^}]*list-style:\s*none;[^}]*padding:\s*0;[^}]*counter-reset:\s*n/);
  assert.match(caseCss, /ol\.body li::before\s*\{[^}]*content:\s*counter\(n\);[^}]*font-family:\s*var\(--font-ui\);[^}]*font-weight:\s*600;[^}]*color:\s*var\(--ink-2\)/);
  assert.match(caseCss, /<ol class="body z-t" role="list">/);
  assert.doesNotMatch(caseCss.replace(/\/\*[\s\S]*?\*\//g, ''), /::marker/, '::marker 沒有備用字，數字會畫成 Times 粗體');
  assert.match(caseCss, /\.body li\s*\{[^}]*text-wrap:\s*pretty/);
  assert.ok(zhPerLine(320) < L.myPart.zh, '320px 一行放不下上限（所以需要 balance）');
});

test('上限剛好等於邊界時通過，多半個字就不通過', () => {
  const max = L.myPart.zh;
  assert.equal(displayWidth('國'.repeat(max)), max);
  assert.ok(displayWidth('國'.repeat(max) + 'a') > max);
  assert.equal(charCount('a'.repeat(L.myPart.en - 1) + '｜'), L.myPart.en);
});

test('壓力測試的寬度包含 320（M10、Q-24）', () => {
  assert.ok((STRESS_WIDTHS as readonly number[]).includes(320), '最窄的支援寬度 320 不能從壓力測試拿掉');
  for (const w of [375, 768, 1440]) assert.ok((STRESS_WIDTHS as readonly number[]).includes(w), `spec §10 的 ${w}`);
});
