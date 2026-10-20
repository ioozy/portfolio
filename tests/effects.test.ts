// 大巨蛋 圖 2：時期效果（spec 8.3；G1 K06；研究方法審查的條件）。幾何在 src/lib/effects.ts，資料只讀 study.yaml 與樣本統計；元件只畫。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fig2Layout, FIG2, type Fig2Input } from '../src/lib/effects.ts';

/** 真實的期別日期（docs/data-note.md）與 study.yaml 的報告值 */
const input = (over: Partial<Fig2Input> = {}): Fig2Input => ({
  periods: [
    { id: 'plan', label: '計畫期', reference: false, n: 45, firstMonth: '2012-08', lastMonth: '2014-09' },
    { id: 'halt', label: '停工期', reference: false, n: 63, firstMonth: '2015-07', lastMonth: '2020-07' },
    { id: 'operate', label: '復工至營運期', reference: true, n: 72, firstMonth: '2020-08', lastMonth: '2025-03' },
  ],
  effects: [
    { period: 'plan', reported: -10.23, sig: 'tbc' },
    { period: 'halt', reported: -11.43, sig: 'tbc' },
    { period: 'operate', reported: 0, sig: 'ref' },
  ],
  ...over,
});
const seg = (f: ReturnType<typeof fig2Layout>, id: string) => f.segs.find((s) => s.id === id)!;

test('真實時間軸：從第一個樣本的年份 1 月到最後一個樣本的年份 12 月（2012–2025，168 個月）；線段長度＝時期的月數', () => {
  const f = fig2Layout(input());
  assert.deepEqual(f.domain, { start: '2012-01', months: 168 });
  assert.deepEqual([seg(f, 'plan').i0, seg(f, 'plan').i1], [7, 32], '2012.08–2014.09＝26 個月');
  assert.deepEqual([seg(f, 'halt').i0, seg(f, 'halt').i1], [42, 102], '2015.07–2020.07＝61 個月');
  assert.deepEqual([seg(f, 'operate').i0, seg(f, 'operate').i1], [103, 158], '2020.08–2025.03＝56 個月');
  assert.deepEqual(f.xTicks.map((t) => t.year), [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  assert.ok(f.xTicks.every((t, i) => t.i === i * 12));
});

test('論文定義的起訖（study.yaml 的 defined）填了就用它，沒填用樣本日期（依樣本日期）', () => {
  const sample = fig2Layout(input());
  assert.equal(seg(sample, 'plan').defined, false);
  const defined = fig2Layout(input({ periods: input().periods.map((p) => (p.id === 'plan' ? { ...p, defined: { start: '2012-01', end: '2014-12' } } : p)) }));
  assert.equal(seg(defined, 'plan').defined, true);
  assert.deepEqual([seg(defined, 'plan').i0, seg(defined, 'plan').i1], [0, 35]);
});

test('0 的位置是零線；參照期的值定義為 0，畫在零線上；計畫期、停工期在零線下方，高度＝報告值（每 1% 一格）', () => {
  const f = fig2Layout(input());
  assert.equal(f.zeroY, FIG2.top);
  assert.equal(seg(f, 'operate').y, f.zeroY);
  assert.equal(seg(f, 'operate').value, 0);
  assert.ok(Math.abs(seg(f, 'plan').y - (f.zeroY + 10.23 * FIG2.perUnit)) < 1e-9);
  assert.ok(Math.abs(seg(f, 'halt').y - (f.zeroY + 11.43 * FIG2.perUnit)) < 1e-9);
  // 參照期的報告值不是 0（資料寫錯）也畫在零線上
  const f2 = fig2Layout(input({ effects: input().effects.map((e) => (e.period === 'operate' ? { ...e, reported: 3 } : e)) }));
  assert.equal(seg(f2, 'operate').y, f2.zeroY);
});

test('縱軸只標 0、−5%、−10%、−15%；報告值超出時往下延伸', () => {
  assert.deepEqual(fig2Layout(input()).yTicks.map((t) => t.value), [0, -5, -10, -15]);
  const deep = fig2Layout(input({ effects: input().effects.map((e) => (e.period === 'halt' ? { ...e, reported: -17 } : e)) }));
  assert.deepEqual(deep.yTicks.map((t) => t.value), [0, -5, -10, -15, -20]);
});

test('沒有樣本的空檔（2014.10–2015.06）照實留白、標「無樣本」；相鄰（停工期→復工期）沒有空檔', () => {
  const f = fig2Layout(input());
  assert.deepEqual(f.gaps, [{ i0: 33, i1: 41 }]);
});

test('不畫垂直連接線：圖的模型裡只有水平的線段（每段一個 y）、沒有任何連接兩段的元素', () => {
  const f = fig2Layout(input());
  for (const s of f.segs) assert.equal(typeof s.y, 'number');
  assert.equal(Object.keys(f).filter((k) => /connect|riser|step|vertical/i.test(k)).length, 0);
  // 元件：<line class="seg …"> 的 y1＝y2，沒有垂直的 seg；信賴區間以外沒有任何 y1≠y2 的 line
  const comp = readFileSync('src/components/figures/PeriodEffects.astro', 'utf8');
  assert.match(comp, /class:list=\{\['seg', s\.reference \? 'ref' : 'effect'\]\} x1=\{pct\(s\.i0\)\} x2=\{pct\(s\.i1 \+ 1\)\} y1=\{s\.y\} y2=\{s\.y\}/);
  const lines = [...comp.matchAll(/<line\b[^>]*>/g)].map((m) => m[0]).filter((l) => !/class="ci"/.test(l));
  for (const l of lines) {
    const y1 = l.match(/\by1=\{?"?([^\s}"]+)/)?.[1], y2 = l.match(/\by2=\{?"?([^\s}"/]+)/)?.[1];
    const x1 = l.match(/\bx1=\{?"?([^\s}"]+)/)?.[1], x2 = l.match(/\bx2=\{?"?([^\s}"/]+)/)?.[1];
    // 水平線 y1＝y2；垂直的只有年份刻度（x1＝x2，在尺規上）
    assert.ok(y1 === y2 || x1 === x2, `既不水平也不是刻度：${l}`);
    if (x1 === x2 && y1 !== y2) assert.match(l, /class="tick"/, `垂直的線只能是日期刻度：${l}`);
  }
});

test('沒有標準誤就不畫信賴區間：effects 沒有 se → 每段都沒有 ci；有 se 才有（±1.96 se）', () => {
  assert.ok(fig2Layout(input()).segs.every((s) => s.ci === undefined));
  const f = fig2Layout(input({ effects: input().effects.map((e) => (e.period === 'halt' ? { ...e, se: 2 } : e)) }));
  assert.ok(seg(f, 'halt').ci);
  assert.ok(Math.abs(seg(f, 'halt').ci!.lo - (f.zeroY - (-11.43 + 1.96 * 2) * FIG2.perUnit)) < 1e-9);
  assert.equal(seg(f, 'plan').ci, undefined, '沒有 se 的那一期仍然不畫');
  assert.equal(seg(f, 'operate').ci, undefined, '參照期沒有區間');
  // 元件只在 ci 存在時才畫
  assert.match(readFileSync('src/components/figures/PeriodEffects.astro', 'utf8'), /f\.segs\.filter\(\(s\) => s\.ci\)\.map/);
});

test('尺規在最低的元素之下；整張圖的高度含尺規帶', () => {
  const f = fig2Layout(input());
  assert.ok(f.axisY > Math.max(...f.segs.map((s) => s.y)) + FIG2.below - 1);
  assert.equal(f.height, f.axisY + FIG2.axisBand);
});

test('資料只讀 study.yaml 與樣本統計：元件沒有寫死的報告值、期別名稱、日期', () => {
  const comp = readFileSync('src/components/figures/PeriodEffects.astro', 'utf8');
  assert.doesNotMatch(comp.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, ''), /10\.23|11\.43|計畫期|停工期|復工至營運期|2012|2025|Planning|Construction halt|Post-restart/);
  assert.match(comp, /study\.effects/);
  assert.match(comp, /study\.periods/);
  assert.match(comp, /dome\.stats\.periods/);
  const ts = readFileSync('src/lib/effects.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(ts, /10\.23|11\.43|2012|2025/);
});

test('標示：日期刻度標「依樣本日期」、圖說寫「各期是相對參照期的平均差異，不代表期內走勢」、零線與參照期有標、n 有標；圖 1 與圖 2 不連動；只放案例頁', () => {
  const comp = readFileSync('src/components/figures/PeriodEffects.astro', 'utf8');
  assert.match(comp, /u\.dome\.byDate/);
  assert.match(comp, /e\.caption/);
  assert.match(comp, /class="zero"/);
  assert.match(comp, /e\.reference\(s\.label\)/);
  assert.match(comp, /e\.n\(s\.n\)/);
  assert.match(comp, /e\.noSamples/);
  // 不連動：沒有 radio、沒有讀圖 1 的狀態、沒有事件
  assert.doesNotMatch(comp.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, ''), /dome-period|type="radio"|:has\(|<script|<input|onclick/);
  const index = readFileSync('src/pages/[...locale]/index.astro', 'utf8');
  assert.doesNotMatch(index, /PeriodEffects/, '只放案例頁');
  assert.match(readFileSync('src/layouts/Case.astro', 'utf8'), /<PeriodEffects/);
  const ui = readFileSync('src/i18n/ui.ts', 'utf8');
  assert.match(ui, /caption: '各期是相對參照期的平均差異，不代表期內走勢'/);
  assert.match(ui, /reference: \(_label: string\) => '參照期（定義為 0）'/);
  assert.match(ui, /noSamples: '無樣本'/);
});

test('顏色只用 token：計畫期、停工期 --place 2px（--stroke-key）、參照期 --ink-2 虛線（定案後 --ink-3 刪除）、零線 --ink', () => {
  const comp = readFileSync('src/components/figures/PeriodEffects.astro', 'utf8');
  const style = [...comp.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  assert.doesNotMatch(style, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  assert.match(style, /\.seg \{[^}]*stroke-width:\s*var\(--stroke-key\)/);
  assert.match(style, /\.seg\.effect \{[^}]*stroke:\s*var\(--place\)/);
  assert.match(style, /\.seg\.ref \{[^}]*stroke:\s*var\(--ink-2\)[^}]*stroke-dasharray/);
  assert.match(style, /\.zero \{[^}]*stroke:\s*var\(--ink\)/);
  assert.doesNotMatch(style, /transition|animation|@keyframes/);
});
