// 背景點綴（D-C76）：柔邊四芒星只是裝飾——不模糊、不動、不給報讀器、手機與列印不畫，柔邊靠放射狀漸層。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');

test('Sparkle 是純裝飾：aria-hidden、不可聚焦；柔邊用 SvgDefs 的放射狀漸層，不用模糊濾鏡', () => {
  const c = read('src/components/Sparkle.astro');
  assert.match(c, /<svg class:list=\{\['sparkle', side, `at-\$\{at\}`, tone, size\]\} viewBox="0 0 100 100" aria-hidden="true" focusable="false">/);
  assert.doesNotMatch(c.replace(/\/\*[\s\S]*?\*\//g, ''), /<filter|feGaussianBlur|blur|<animate|<style/, '註解以外沒有模糊、動畫或內嵌樣式');
  const defs = read('src/components/SvgDefs.astro');
  assert.match(defs, /<radialGradient id="sp-blue">/);
  assert.match(defs, /<radialGradient id="sp-holo">/);
  assert.doesNotMatch(defs, /<filter|feGaussianBlur/);
});

test('點綴的樣式：只放在留白（--margin 的正中間）、固定不動；手機、列印、高對比模式不畫', () => {
  const y2k = read('src/styles/y2k.css');
  const block = y2k.slice(y2k.indexOf('背景點綴：柔邊四芒星'), y2k.indexOf('@media (forced-colors: active) { .sparkle'));
  assert.match(block, /\.sparkle\.left \{ left: calc\(var\(--margin\) \/ -2\); \}/);
  assert.match(block, /\.sparkle\.right \{ left: calc\(100% \+ var\(--margin\) \/ 2\); \}/);
  assert.match(block, /pointer-events: none/);
  assert.doesNotMatch(block, /animation|transition|@keyframes|filter\s*:/);
  assert.match(y2k, /@media \(max-width: 767px\) \{ \.sparkle \{ display: none; \} \}/);
  assert.match(y2k, /@media print \{ \.sparkle \{ display: none; \} \}/);
  assert.match(y2k, /@media \(forced-colors: active\) \{ \.sparkle \{ display: none; \} \}/);
});
