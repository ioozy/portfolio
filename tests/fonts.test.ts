// 字型預算、字集、unicode-range、備用字型的度量（D-C19：Chiron GoRound TC＋Instrument Sans＋Allura＋Departure Mono；D-C36 草寫 Ballet 換成 Allura）。
// 讀檔的腳本是 scripts/font-report.ts；這裡測純函式，不需要字型檔。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  roleOf, checkBudget, checkFileBudgets, checkPageTotals, pageFonts, FONT_BUDGET_KB,
  unicodeRange, expandRanges, inRanges, LATIN_RANGES, DECOR_RANGES, ZH_EXCLUDED_RANGES, fallbackOverrides, SYSTEM_METRICS,
  CJK_FAMILY, CJK_WEIGHTS, CJK_SOURCE,
} from '../src/lib/fonts.ts';

test('字型檔依檔名歸類：中文 zh／en 檔、Instrument Sans（含斜體）、Allura、Departure Mono', () => {
  assert.equal(roleOf('ChironGoRoundTC-zh.abcd1234.woff2'), 'cjkZh');
  assert.equal(roleOf('ChironGoRoundTC-en.abcd1234.woff2'), 'cjkEn');
  assert.equal(roleOf('InstrumentSans.woff2'), 'instrument');
  assert.equal(roleOf('InstrumentSans-Italic.woff2'), 'instrument');
  assert.equal(roleOf('Allura.woff2'), 'allura');
  assert.equal(roleOf('DepartureMono.woff2'), 'departure');
  assert.equal(roleOf('GenRyuMin2TW-B.woff2'), undefined); // 已移除的舊字型不再歸類
});

test('預算：中文字（zh 檔）超過 490 KB 是錯、470 KB 起警告（D-C163、D-C219）；英文檔、Instrument、Allura、Departure 各有上限', () => {
  assert.deepEqual(checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 206 }, { file: 'InstrumentSans.woff2', kb: 76 }]), []);
  assert.deepEqual(checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 460 }]), [], 'D-C219：470 KB 以下不警告');
  assert.equal(checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 475 }])[0].level, 'warn');
  assert.equal(checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 491 }])[0].level, 'error');
  assert.equal(checkFileBudgets([{ file: 'ChironGoRoundTC-en.woff2', kb: 41 }])[0].level, 'error');
  assert.equal(checkFileBudgets([{ file: 'InstrumentSans.woff2', kb: 91 }])[0].level, 'error');
  assert.equal(checkFileBudgets([{ file: 'Allura.woff2', kb: 41 }])[0].level, 'error');
  assert.equal(checkFileBudgets([{ file: 'DepartureMono.woff2', kb: 10.5 }])[0].level, 'error');
  assert.deepEqual(checkFileBudgets([{ file: 'ChironGoRoundTC-en.woff2', kb: 31.1 }, { file: 'Allura.woff2', kb: 14.6 }, { file: 'DepartureMono.woff2', kb: 4.4 }]), []);
  const total = checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 480 }, { file: 'InstrumentSans.woff2', kb: 90 }, { file: 'Allura.woff2', kb: 40 }]); // 合計 610 KB 在 680 KB 內；只有 zh 檔接近上限的警告
  assert.deepEqual(total.map((x) => x.level), ['warn']);
  assert.ok(checkBudget([{ file: 'ChironGoRoundTC-zh.woff2', kb: 480 }, { file: 'InstrumentSans.woff2', kb: 90 }, { file: 'Allura.woff2', kb: 40 }, { file: 'DepartureMono.woff2', kb: 10 }, { file: 'x.woff2', kb: 70 }]).some((x) => x.level === 'error' && /680 KB/.test(x.message))); // 合計 690 KB
  assert.deepEqual(FONT_BUDGET_KB, { cjkZh: 490, cjkZhWarn: 470, cjkEn: 40, instrument: 90, allura: 40, departure: 10, pageZh: 680, pageEn: 260 });
});

test('腳本讀字型用的 fontkitten 還在（Astro 換掉它時這裡先報錯）', async () => {
  const m = await import('fontkitten');
  assert.equal(typeof m.create, 'function');
});

test('中文字：來源檔在 fonts-src/、字族名、字重範圍限縮到實際用的 400–900', () => {
  assert.equal(CJK_SOURCE, 'fonts-src/ChironGoRoundTC-wght.ttf');
  assert.equal(CJK_FAMILY, 'Chiron GoRound TC');
  assert.deepEqual(CJK_WEIGHTS, { min: 400, max: 900 });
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

test('箭頭 U+2190–2199 在西文字集裡（導讀、上一件／下一件、外部連結用）；裝飾字面（斜體、Allura）只收基本拉丁與英文標點', () => {
  for (const cp of [0x2190, 0x2192, 0x2197, 0x2199]) {
    assert.equal(inRanges(cp, LATIN_RANGES), true, `latin U+${cp.toString(16)}`);
    assert.equal(inRanges(cp, DECOR_RANGES), true, `decor U+${cp.toString(16)}`);
  }
  assert.equal(inRanges(0xe9, DECOR_RANGES), false); // é 不進裝飾字面
  assert.equal(inRanges(0xe9, LATIN_RANGES), true); // 但進 Instrument Sans 正體（Marché 之類的字）
});

test('備用字型的度量覆寫：capsize 算式（size-adjust＝字寬比；上下度量以調整後的 em 為單位）', () => {
  // 字寬 418/1000，Arial 913/2048 → 0.418 ÷ 0.44580 ＝ 93.7639%；上 1024、下 400
  const o = fallbackOverrides({ ascent: 1024, descent: -400, lineGap: 0, unitsPerEm: 1000, xWidthAvg: 418 }, SYSTEM_METRICS.Arial);
  assert.deepEqual(o, { sizeAdjust: '93.7639%', ascent: '109.2105%', descent: '42.6604%', lineGap: '0%' });
  // 備用字和網頁字同寬同度量時：100%，上下度量就是網頁字自己的值
  const same = fallbackOverrides({ ascent: 1000, descent: -250, lineGap: 100, unitsPerEm: 1000, xWidthAvg: 500 }, { ascent: 0, descent: 0, lineGap: 0, unitsPerEm: 1000, xWidthAvg: 500 });
  assert.deepEqual(same, { sizeAdjust: '100%', ascent: '100%', descent: '25%', lineGap: '10%' });
});

test('各頁載入的字型：中文頁載入全部、英文頁不載入 zh 檔；中文頁合計 ≤680 KB、英文頁 ≤260 KB', () => {
  const files = [
    { file: 'ChironGoRoundTC-zh.abcd1234.woff2', kb: 206 },
    { file: 'ChironGoRoundTC-en.abcd1234.woff2', kb: 31 },
    { file: 'InstrumentSans.woff2', kb: 76 },
    { file: 'InstrumentSans-Italic.woff2', kb: 61 },
    { file: 'Allura.woff2', kb: 28 },
    { file: 'DepartureMono.woff2', kb: 4 },
  ];
  const names = (k: 'homeZh' | 'homeEn' | 'caseZh' | 'caseEn') => pageFonts(files, k).map((f) => f.file);
  assert.equal(names('homeZh').length, 6);
  assert.equal(names('caseZh').length, 6);
  assert.equal(names('homeEn').length, 5);
  assert.equal(names('caseEn').includes('ChironGoRoundTC-zh.abcd1234.woff2'), false);
  assert.equal(names('homeEn').includes('ChironGoRoundTC-en.abcd1234.woff2'), true);
  const { totals, problems } = checkPageTotals(files);
  assert.deepEqual(totals, { homeZh: 406, homeEn: 200, caseZh: 406, caseEn: 200 });
  assert.deepEqual(problems, []);
  // 中文字 490 KB（上限）時：中文頁 690 KB 超過 680（D-C219）；英文頁不受影響
  const big = checkPageTotals(files.map((f) => (f.file.includes('-zh') ? { ...f, kb: 490 } : f)));
  assert.equal(big.problems.length, 2);
  assert.match(big.problems[0].message, /^中文首頁合計 690 KB，超過預算 680 KB$/);
  // 英文頁超過 260 KB：英文檔漲到 100 KB 時抓到
  const wide = checkPageTotals(files.map((f) => (f.file.includes('-en') ? { ...f, kb: 100 } : f)));
  assert.deepEqual(wide.problems.map((p) => p.message), ['英文首頁合計 269 KB，超過預算 260 KB', '英文案例頁合計 269 KB，超過預算 260 KB']);
});
