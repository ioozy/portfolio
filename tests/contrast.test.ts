// CI 對比檢查（spec 2.1、9.4）：文字 <4.6、圖形 <3.1 就失敗。顏色直接從 tokens.css 讀，不另外抄一份。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
const color = (name: string): string => {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`));
  assert.ok(m, `tokens.css 找不到 --${name}`);
  return m[1];
};

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const BG = ['paper', 'paper-2'];
const TEXT = ['ink', 'ink-2', 'ink-3', 'place', 'people', 'story'];
const GRAPHIC = ['ink-4'];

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

test('算法和 spec 2.1 的對比表一致', () => {
  const expect: [string, string, number][] = [
    ['ink', 'paper', 17.57], ['ink-3', 'paper', 5.63], ['ink-3', 'paper-2', 5.03],
    ['ink-4', 'paper', 3.54], ['ink-4', 'paper-2', 3.16], ['place', 'paper', 8.55],
  ];
  for (const [fg, bg, v] of expect) assert.equal(ratio(color(fg), color(bg)).toFixed(2), v.toFixed(2), `--${fg}／--${bg}`);
});
