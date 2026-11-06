import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');
const caseSrc = read('src/layouts/Case.astro');
const red = read('src/content/projects/red-brick-era-of-northern-taiwan.md');
const tartan = read('src/content/projects/from-tartan-to-floral-fabric.md');
const pancouver = read('src/content/projects/pancouver-hakka-house.md');

test('D-C119 專案頁採策展手帳，案例頁保留視窗標題列', () => {
  assert.match(caseSrc, /project \? 'project-content' : 'win cwin'/);
  assert.match(caseSrc, /!project && <div class="tbar">/);
  assert.match(caseSrc, /aria-label=\{u\.project\.shown\}/);
  // 提問句換行：中文在「，」之後與「｜」處分段，每段一個 span（委託人 2026-11-06：注意換行）
  assert.match(caseSrc, /q\.split\('｜'\)\.flatMap\(\(seg\) => seg\.split\(\/\(\?<=，\)\/\)\)/);
  assert.match(caseSrc, /quoteParts\(x\.quote\)\.map\(\(t\) => <span>\{t\}<\/span>\)/);
  assert.match(tartan, /quote: \{ zh: 你認為什麼東西｜最能代表自己的文化？/, '沒有逗號的問句用「｜」標出斷點');
});

test('紅磚與格紋展演資料在 shows；Pancouver 不設 shows', () => {
  assert.equal((red.match(/^  - city:/gm) ?? []).length, 2);
  assert.equal((tartan.match(/^  - city:/gm) ?? []).length, 2);
  assert.match(red, /city: \{ zh: 多倫多, en: Toronto \}/);
  assert.match(red, /city: \{ zh: 溫哥華, en: Vancouver \}/);
  assert.doesNotMatch(red, /k: \{ zh: 展出, en: Shown \}/);
  assert.doesNotMatch(tartan, /k: \{ zh: 展出, en: Shown \}/);
  assert.doesNotMatch(pancouver, /^shows:/m);
});
