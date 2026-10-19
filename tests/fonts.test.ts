// 字型預算與具名實例的選法（Q-07 附）、字集、unicode-range、備用字型的度量。讀檔的腳本是 scripts/font-report.ts；這裡測純函式，不需要字型檔。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  closestInstance, checkBudget, checkFileBudgets, checkPageTotals, pageFonts, FONT_BUDGET_KB,
  unicodeRange, expandRanges, inRanges, LATIN_RANGES, ZH_EXCLUDED_RANGES, fallbackOverrides, SYSTEM_METRICS,
} from '../src/lib/fonts.ts';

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
  assert.deepEqual(checkBudget([{ file: 'SourceSerif4-zh-600.woff2', kb: 24 }, { file: 'LibreFranklin-400.woff2', kb: 20 }]), []);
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

/* ───────── 字集、unicode-range、度量、各頁合計 ───────── */

test('unicodeRange：排序、去重、合併相鄰，至少 4 位十六進位大寫', () => {
  assert.equal(unicodeRange([0x2014, 0x20, 0x21, 0x22, 0x2014, 0xb7]), 'U+0020-0022, U+00B7, U+2014');
  assert.equal(unicodeRange([]), '');
  assert.equal(unicodeRange([0x1f600]), 'U+1F600');
});

test('中文頁字面排除的標點（R-02）：U+00B7、U+2014、U+2018–201D、U+2026；U+2013（期間的「–」）與 U+2212（負號）留在西文字面', () => {
  const inZh = (cp: number) => inRanges(cp, LATIN_RANGES) && !inRanges(cp, ZH_EXCLUDED_RANGES);
  for (const cp of [0xb7, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026]) assert.equal(inZh(cp), false, `U+${cp.toString(16)}`);
  for (const cp of [0x2013, 0x2212, 0x41, 0x35, 0x2e, 0xe9]) assert.equal(inZh(cp), true, `U+${cp.toString(16)}`);
  assert.equal(expandRanges([[1, 3], [7, 7]]).join(), '1,2,3,7');
});

test('備用字型的度量覆寫：capsize 算式（size-adjust＝字寬比；上下度量以調整後的 em 為單位）', () => {
  // Source Sans 3 400：字寬 418/1000，Arial 913/2048 → 0.418 ÷ 0.44580 ＝ 93.7639%；上 1024、下 400
  const o = fallbackOverrides({ ascent: 1024, descent: -400, lineGap: 0, unitsPerEm: 1000, xWidthAvg: 418 }, SYSTEM_METRICS.Arial);
  assert.deepEqual(o, { sizeAdjust: '93.7639%', ascent: '109.2105%', descent: '42.6604%', lineGap: '0%' });
  // 備用字和網頁字同寬同度量時：100%，上下度量就是網頁字自己的值
  const same = fallbackOverrides({ ascent: 1000, descent: -250, lineGap: 100, unitsPerEm: 1000, xWidthAvg: 500 }, { ascent: 0, descent: 0, lineGap: 0, unitsPerEm: 1000, xWidthAvg: 500 });
  assert.deepEqual(same, { sizeAdjust: '100%', ascent: '100%', descent: '25%', lineGap: '10%' });
});

test('各頁載入的字型：中文頁用 zh 檔、英文頁用 en 檔、案例頁多真斜體；首頁合計 ≤140 KB、案例頁 ≤210 KB', () => {
  const files = [
    { file: 'GenRyuMin2TW-B.abcd1234.woff2', kb: 40 },
    { file: 'SourceSerif4-zh-600.woff2', kb: 20 },
    { file: 'SourceSerif4-en-400-600.woff2', kb: 33 },
    { file: 'SourceSerif4-Italic-400.woff2', kb: 19 },
    { file: 'LibreFranklin-400-600.woff2', kb: 23 },
  ];
  assert.deepEqual(pageFonts(files, 'homeZh').map((f) => f.file), ['GenRyuMin2TW-B.abcd1234.woff2', 'SourceSerif4-zh-600.woff2', 'LibreFranklin-400-600.woff2']);
  assert.deepEqual(pageFonts(files, 'homeEn').map((f) => f.file), ['GenRyuMin2TW-B.abcd1234.woff2', 'SourceSerif4-en-400-600.woff2', 'LibreFranklin-400-600.woff2']);
  const { totals, problems } = checkPageTotals(files);
  assert.deepEqual(totals, { homeZh: 83, homeEn: 96, caseZh: 102, caseEn: 115 });
  assert.deepEqual(problems, []);
  // 中文標題字 90 KB（已經超過它自己的 80 KB，這裡只看合計）：中文首頁 133 還在 140 內；英文首頁 146 超過；案例頁 152／165 都在 210 內
  const big = checkPageTotals(files.map((f) => (f.file.startsWith('GenRyu') ? { ...f, kb: 90 } : f)));
  assert.deepEqual(big.totals, { homeZh: 133, homeEn: 146, caseZh: 152, caseEn: 165 });
  assert.equal(big.problems.length, 1);
  assert.match(big.problems[0].message, /^英文首頁合計 146 KB，超過預算 140 KB$/);
});

test('英文頁 Source Serif 4 超過 50 KB 會被抓到（保留 opsz 的檔 77 KB 就是這樣），訊息指向同一條退路', () => {
  const r = checkFileBudgets([{ file: 'SourceSerif4-en-400-600.woff2', kb: 77.5 }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].level, 'error');
  assert.match(r[0].message, /opsz 最接近 20/);
  assert.deepEqual(checkFileBudgets([{ file: 'SourceSerif4-en-400-600.woff2', kb: 32.7 }]), []);
  assert.equal(FONT_BUDGET_KB.sourceSerifEn, 50);
});
