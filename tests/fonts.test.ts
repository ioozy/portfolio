// 字型預算與具名實例的選法（Q-07 附）。讀檔的腳本是 scripts/font-report.ts；這裡測純函式，不需要字型檔。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closestInstance, checkBudget, FONT_BUDGET_KB } from '../src/lib/fonts.ts';

// Source Serif 4 的具名光學尺寸（Caption、SmText、Text、Subhead、Display）：這裡的 opsz 值是示意，實際值由 fvar 決定
const NAMED = {
  Caption: { opsz: 8, wght: 400 },
  SmText: { opsz: 10, wght: 400 },
  Text: { opsz: 16, wght: 400 },
  Subhead: { opsz: 24, wght: 400 },
  Display: { opsz: 60, wght: 400 },
};

test('預算超過時的退路：opsz 最接近 20 的具名實例', () => {
  assert.deepEqual(closestInstance(NAMED, 'opsz', 20), { name: 'Text', value: 16 }); // |16−20|＝|24−20|＝4，距離相同取較小的
  assert.deepEqual(closestInstance({ ...NAMED, Subhead: { opsz: 20, wght: 400 } }), { name: 'Subhead', value: 20 });
});

test('距離相同時取較小的 opsz', () => {
  assert.deepEqual(closestInstance({ A: { opsz: 16 }, B: { opsz: 24 } }, 'opsz', 20), { name: 'A', value: 16 });
  assert.deepEqual(closestInstance({ A: { opsz: 18 }, B: { opsz: 24 } }, 'opsz', 20), { name: 'A', value: 18 });
  assert.equal(closestInstance({ A: { wght: 400 } }, 'opsz', 20), undefined);
  assert.equal(closestInstance({}), undefined);
});

test('預算：中文頁 Source Serif 4 超過 25 KB、中文標題字超過 80 KB（65 起警告）、合計超過 140 KB 都會被抓到', () => {
  assert.deepEqual(checkBudget([{ file: 'SourceSerif4-zh-600.woff2', kb: 24 }, { file: 'SourceSans3-400.woff2', kb: 20 }]), []);
  const serif = checkBudget([{ file: 'SourceSerif4-zh-600.woff2', kb: 31 }]);
  assert.equal(serif.length, 1);
  assert.equal(serif[0].level, 'error');
  assert.match(serif[0].message, /opsz 最接近 20/);
  assert.equal(checkBudget([{ file: 'GenRyuMin2TW-B-subset.woff2', kb: 70 }])[0].level, 'warn');
  assert.equal(checkBudget([{ file: 'GenRyuMin2TW-B-subset.woff2', kb: 81 }])[0].level, 'error');
  assert.equal(checkBudget([{ file: 'a.woff2', kb: 100 }, { file: 'b.woff2', kb: 41 }])[0].level, 'error');
  assert.equal(FONT_BUDGET_KB.sourceSerifZh, 25);
});

test('腳本讀字型用的 fontkitten 還在（Astro 換掉它時這裡先報錯）', async () => {
  const m = await import('fontkitten');
  assert.equal(typeof m.create, 'function');
});
