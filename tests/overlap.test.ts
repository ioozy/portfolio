// 規格列的「同時期」（故事線 N-5；PL、CD、HR）：只用 verified: true 的月份精度期間；任一方未查證或只有年份就不輸出；寫出重疊區間。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlapOf, simultaneous } from '../src/lib/overlap.ts';

const p = (start: string, end: string, verified = true) => ({ start, end, verified });
const w = (id: string, start: string, end: string, verified = true, featured?: number) => ({ id, data: { period: p(start, end, verified), featured } });

test('重疊區間：兩段期間月份的交集（含頭尾），寫出起訖', () => {
  assert.deepEqual(overlapOf(p('2025-02', '2025-12'), p('2025-07', '2026-06'), '2026-10'), { start: '2025-07', end: '2025-12' });
  assert.deepEqual(overlapOf(p('2025-07', '2026-06'), p('2025-02', '2025-12'), '2026-10'), { start: '2025-07', end: '2025-12' }, '順序不影響');
  assert.deepEqual(overlapOf(p('2025-12', '2026-03'), p('2025-07', '2025-12'), '2026-10'), { start: '2025-12', end: '2025-12' }, '只重疊 1 個月也算');
});

test('沒有重疊（只差 1 個月也不算）→ undefined；ACSEA（2026.07–09）和 KPMG（到 2026.06）不同時', () => {
  assert.equal(overlapOf(p('2025-07', '2026-06'), p('2026-07', '2026-09'), '2026-10'), undefined);
});

test('N-5：任一方未查證就不輸出（verified: false 包含「只知道年份」的期間，例如雨山祭 2025）', () => {
  assert.equal(overlapOf(p('2025-02', '2025-12', false), p('2025-07', '2026-06'), '2026-10'), undefined, '大巨蛋期間未查證');
  assert.equal(overlapOf(p('2025-07', '2026-06'), p('2025-01', '2025-12', false), '2026-10'), undefined, '雨山祭只有年份');
  assert.equal(overlapOf(p('2025-02', '2025-12', false), p('2025-07', '2026-06', false), '2026-10'), undefined);
  assert.ok(overlapOf(p('2025-02', '2025-12', true), p('2025-07', '2026-06', true), '2026-10'));
});

test('進行中（end: present）以 asOf 計', () => {
  assert.deepEqual(overlapOf(p('2026-01', 'present'), p('2025-07', '2026-06'), '2026-03'), { start: '2026-01', end: '2026-03' });
  assert.equal(overlapOf(p('2027-01', 'present'), p('2025-07', '2026-06'), '2026-10'), undefined);
});

test('simultaneous：不含自己；精選的在前（依編號），其餘依開始月份由新到舊；最多 2 件；沒有重疊就是空陣列', () => {
  const self = w('kpmg', '2025-07', '2026-06', true, 2);
  const all = [
    self,
    w('dome', '2025-02', '2025-12', true, 1),
    w('chiayi', '2025-09', '2025-10', true),
    w('older', '2025-08', '2025-08', true),
    w('yushan', '2025-01', '2025-12', false, 3), // 只有年份：未查證
    w('canada', '2026-07', '2026-09', true, 5), // 不重疊
  ];
  const hits = simultaneous(self, all, '2026-10');
  assert.deepEqual(hits.map((h) => h.work.id), ['dome', 'chiayi'], '精選在前、最多 2 件，未查證與不重疊的不出現');
  assert.deepEqual(hits[0], { work: all[1], start: '2025-07', end: '2025-12' });
  assert.deepEqual(simultaneous(self, all, '2026-10', 5).map((h) => h.work.id), ['dome', 'chiayi', 'older']);
  assert.deepEqual(simultaneous(all[1], [all[1], all[4]], '2026-10'), [], '另一方未查證：不輸出');
  assert.deepEqual(simultaneous(w('x', '2020-01', '2020-02'), all, '2026-10'), []);
});

test('Case.astro 只在有重疊時輸出「同時期」這一行，並寫出重疊區間', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/layouts/Case.astro', 'utf8');
  assert.match(src, /\{same\.length > 0 && \(\s*<div><dt>\{u\.meta\.overlap\}<\/dt>/);
  assert.match(src, /monthRange\(x\.start, x\.end, locale\)/);
  assert.match(src, /simultaneous\(work, g\.works, g\.asOf\)/);
});
