import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate, layout, stats, sectorCounts, DomeError, GEOMETRY, FACTS, type Tx } from '../src/lib/dome.ts';

const raw = JSON.parse(readFileSync(new URL('../src/data/dome/transactions.json', import.meta.url), 'utf8'));
const rows = validate(raw.rows);

test('真實資料通過檢查：180 筆、45／63／72、只有 5 個欄位', () => {
  assert.equal(rows.length, 180);
  assert.deepEqual(Object.keys(raw).sort(), ['note', 'rows', 'source']);
});

test('多出欄位 → E-DOME-02', () => {
  const bad = structuredClone(raw.rows);
  bad[0].total_wan = 1000;
  assert.throws(() => validate(bad), (e: unknown) => e instanceof DomeError && e.code === 'E-DOME-02');
});

test('少一筆、期別筆數不符、日期出界 → E-DOME-01', () => {
  const isCode01 = (e: unknown) => e instanceof DomeError && e.code === 'E-DOME-01';
  assert.throws(() => validate(raw.rows.slice(1)), isCode01);
  const moved = structuredClone(raw.rows);
  moved.find((r: Tx) => r.period === 'plan').period = 'halt';
  assert.throws(() => validate(moved), isCode01);
  const late = structuredClone(raw.rows);
  late.find((r: Tx) => r.period === 'plan').date = '2016-01-01';
  assert.throws(() => validate(late), isCode01);
});

test('統計重現規格的數字（spec §1、§8.2；AD 5.9 表 1）', () => {
  const s = stats(rows);
  assert.deepEqual(s.periods.map((p) => p.medianDist_m), [983, 953, 1010]);
  assert.deepEqual(s.periods.map((p) => [p.firstMonth, p.lastMonth]), [
    ['2012-08', '2014-09'],
    ['2015-07', '2020-07'],
    ['2020-08', '2025-03'],
  ]);
  assert.equal(s.minDist_m, 252);
  assert.equal(s.maxDist_m, 1900);
  assert.equal(s.within1250, 178);
  assert.deepEqual(
    s.bands.map((b) => [b.n.plan, b.n.halt, b.n.operate]),
    [[3, 7, 6], [20, 28, 29], [22, 28, 36], [0, 0, 1], [0, 0, 0]],
  );
});

test('環標籤放在樣本最少的方位：東南 7 筆（spec 8.2）', () => {
  const l = layout(rows);
  assert.equal(l.labelBearing, 135);
  assert.equal(l.labelSectorN, 7);
  assert.equal(sectorCounts(rows).reduce((a, b) => a + b), 180);
});

test('同址 32 處；錯開後距離保持原值，偏移不超過 30°，所以沒有「×N」', () => {
  const l = layout(rows);
  assert.equal(l.sharedSites, 32);
  assert.equal(l.dots.length, 180);
  assert.equal(l.stacks.length, 0);
  assert.ok(l.maxOffsetDeg > 0 && l.maxOffsetDeg <= GEOMETRY.collapseDeg);
  const scale = GEOMETRY.radius2500 / FACTS.samplingRadius_m;
  const radii = l.dots.map((d) => Math.hypot(d.x - l.center, d.y - l.center) / scale).sort((a, b) => a - b);
  const dists = rows.map((r) => r.dist_m).sort((a, b) => a - b);
  radii.forEach((r, i) => assert.ok(Math.abs(r - dists[i]) < 1, `第 ${i} 點半徑 ${r} m ≠ ${dists[i]} m`));
});

test('偏移超過 30° 的同址組改成一點加「×N」（P-02）', () => {
  const many: Tx[] = Array.from({ length: 40 }, (_, i) => ({ id: i, date: '2016-01-01', period: 'halt', dist_m: 300, bearing: 10 }));
  const l = layout(many);
  assert.equal(l.dots.length, 0);
  assert.deepEqual(l.stacks.map((s) => s.n), [40]);
});

test('HTML 只會拿到 x、y、期別', () => {
  const l = layout(rows);
  assert.deepEqual(Object.keys(l.dots[0]).sort(), ['period', 'x', 'y']);
});

test('所有標籤都在圖框內，手機出血時不會被裁掉（D-A20、D-A21）', () => {
  const l = layout(rows);
  for (const r of l.rings) if (r.label) assert.ok(r.label.x >= 0 && r.label.x <= 100 && r.label.y >= 0 && r.label.y <= 100);
  for (const e of l.extremes) assert.ok(e.label.x >= 0 && e.label.x <= 100 && e.label.y >= 0 && e.label.y <= 100, e.kind);
  assert.deepEqual([l.samplingLabel.x, l.samplingLabel.y], [100, 100]); // 東南 → 右下角
});

test('錯開間距以手機 375px、點徑 5px＋1px 為準', () => {
  assert.equal(GEOMETRY.step, (6 / 375) * 100);
  assert.equal(layout(rows).maxOffsetDeg, 12.2);
});
