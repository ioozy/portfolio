// 經歷地層（spec 6.5；G1 K08–K10；故事線 N-5）：時間窗、段、讀數、元件與腳本的契約。純函式用捏造的最小輸入逐條試。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildStrata, windowOf, indexIn, segmentOf, readoutLine, stateAt, addMonths, segLabelFits, SEG_LABEL, WINDOW_MONTHS, type ReadoutTexts } from '../src/lib/strata.ts';

type Strat = Parameters<typeof buildStrata>[0][number];
type Role = Parameters<typeof buildStrata>[1][number];
const strat = (id: string, order: number, over: Record<string, unknown> = {}) =>
  ({ id, data: { order, label: { zh: id }, type: 'internship', highlight: false, ...over } }) as unknown as Strat;
const role = (id: string, stratum: string, start: string, end: string, verified = true, segment?: { zh: string; en?: string }) =>
  ({ id, data: { period: { start, end, verified }, stratum: { id: stratum }, ...(segment ? { segment } : {}) } }) as unknown as Role;

const layers = [strat('acsea', 1, { link: { id: 'canada' } }), strat('kpmg', 2, { highlight: true, link: { id: 'kpmg-advisory' } }), strat('dome', 3, { type: 'research', highlight: true, link: { id: 'taipei-dome' } }), strat('campus', 4)];
const roles = [
  role('acsea', 'acsea', '2026-07', '2026-09'),
  role('kpmg', 'kpmg', '2025-07', '2026-06'),
  role('dome', 'dome', '2025-02', '2025-12', false),
];

test('時間窗：60 個月，最後一個月是 asOf；月份位置夾在 0..59', () => {
  const w = windowOf('2026-10');
  assert.equal(w.months, WINDOW_MONTHS);
  assert.equal(w.start, '2021-11');
  assert.equal(addMonths(w.start, 59), '2026-10');
  assert.equal(indexIn(w, '2021-11'), 0);
  assert.equal(indexIn(w, '2026-10'), 59);
  assert.equal(indexIn(w, '2025-08'), 45);
  assert.equal(indexIn(w, '2019-01'), 0, '窗外夾到左端');
  assert.equal(indexIn(w, '2030-01'), 59, '窗外夾到右端');
});

test('段：含頭尾的月份位置；超出時間窗的部分裁掉；完全在窗外回傳 undefined', () => {
  const w = windowOf('2026-10');
  assert.deepEqual(segmentOf(w, { start: '2025-07', end: '2026-06', verified: true }), { i0: 44, i1: 55 });
  assert.deepEqual(segmentOf(w, { start: '2020-01', end: '2022-02', verified: true }), { i0: 0, i1: 3 });
  assert.equal(segmentOf(w, { start: '2018-01', end: '2020-12', verified: true }), undefined);
  assert.equal(segmentOf(w, { start: '2027-01', end: '2027-06', verified: true }), undefined);
});

test('buildStrata：由新到舊（order）；期間只取該層的角色；未來的角色不畫；present 以 asOf 計；沒有角色的層沒有段', () => {
  const m = buildStrata(layers, [...roles, role('future', 'campus', '2027-01', '2027-06'), role('now', 'campus', '2026-01', 'present' as never)], '2026-10', (slug) => ({ canada: 5, 'kpmg-advisory': 2, 'taipei-dome': 1 })[slug]);
  assert.deepEqual(m.layers.map((l) => l.id), ['acsea', 'kpmg', 'dome', 'campus']);
  assert.deepEqual(m.layers[3].spans, [{ start: '2026-01', end: '2026-10', present: true, verified: true }], 'present＝asOf（並標 present，手機清單寫「現在」）；2027 的角色不畫');
  assert.deepEqual(m.layers.map((l) => l.no), [5, 2, 1, undefined], '連到精選作品的層帶編號，讀數指回 No. n');
  const empty = buildStrata(layers, [], '2026-10');
  assert.ok(empty.layers.every((l) => l.spans.length === 0));
  assert.ok(Array.from({ length: 60 }, (_, i) => addMonths(empty.window.start, i)).every((ym) => empty.at(ym).counted.length === 0));
});

test('N-5：「同時進行」只用已查證的期間：大巨蛋未查證時 2025.08 只有 KPMG 一項，件數也不把它算進去；查證後變 2 項', () => {
  const m = buildStrata(layers, roles, '2026-10');
  const at = m.at('2025-08');
  assert.deepEqual(at.counted.map((l) => l.id), ['kpmg']);
  assert.deepEqual(at.pending.map((l) => l.id), ['dome'], '未查證的另外列出，不算進件數');
  assert.equal(m.at('2025-08').counted.length, 1);
  assert.equal(stateAt(m.layers[2], '2025-08'), 'unverified');
  const verified = buildStrata(layers, roles.map((r) => (r.id === 'dome' ? role('dome', 'dome', '2025-02', '2025-12', true) : r)), '2026-10');
  assert.deepEqual(verified.at('2025-08').counted.map((l) => l.id), ['kpmg', 'dome']);
  assert.equal(verified.at('2025-08').counted.length, 2);
  assert.equal(verified.at('2025-08').pending.length, 0);
  // 重疊區間之外：2025.02–06 只有大巨蛋；2026.01 只有 KPMG
  assert.deepEqual(verified.at('2025-03').counted.map((l) => l.id), ['dome']);
  assert.deepEqual(verified.at('2026-01').counted.map((l) => l.id), ['kpmg']);
});

const T: ReadoutTexts = {
  many: (m, n, l) => `${m}　同時進行 ${n} 項：${l}`,
  one: (m, l) => `${m}　進行中：${l}`,
  none: (m) => `${m}　沒有進行中的項目`,
  pending: (l) => `（期間未查證，未計入：${l}）`,
};
test('讀數：兩項以上才寫「同時進行 n 項」；一項寫「進行中」；沒有就說沒有；未查證的另外接在後面、不算進 n（純文字）', () => {
  assert.equal(readoutLine(T, '2025.08', ['KPMG（No. 2）', '大巨蛋（No. 1）'], [], '、'), '2025.08　同時進行 2 項：KPMG（No. 2）、大巨蛋（No. 1）');
  assert.equal(readoutLine(T, '2025.08', ['KPMG'], [], '、'), '2025.08　進行中：KPMG');
  assert.equal(readoutLine(T, '2025.08', ['KPMG'], ['大巨蛋〔未查證〕'], '、'), '2025.08　進行中：KPMG（期間未查證，未計入：大巨蛋〔未查證〕）');
  assert.equal(readoutLine(T, '2023.01', [], [], '、'), '2023.01　沒有進行中的項目');
  assert.doesNotMatch(readoutLine(T, '2025.08', ['KPMG'], ['大巨蛋'], '、'), /同時進行 2/);
});

/* ───────── 升遷分段（D-A55）：同一層兩段，段首標角色，兩段之間的空白期不畫 ───────── */
const promo = [role('m', 'campus', '2023-02', '2023-09', true, { zh: '組員', en: 'Member' }), role('l', 'campus', '2024-06', '2025-06', true, { zh: '組長', en: 'Lead' })];

test('升遷分段：同一層的兩個角色是同一層的兩段（依開始月份排序），各帶段首角色；沒有 segment 的角色不帶 role', () => {
  const m = buildStrata(layers, [...promo, ...roles], '2026-10');
  const campus = m.layers.find((l) => l.id === 'campus')!;
  assert.deepEqual(campus.spans, [
    { start: '2023-02', end: '2023-09', verified: true, role: { zh: '組員', en: 'Member' } },
    { start: '2024-06', end: '2025-06', verified: true, role: { zh: '組長', en: 'Lead' } },
  ]);
  assert.equal(m.layers.find((l) => l.id === 'kpmg')!.spans[0].role, undefined, '單一角色的層不標段首');
  const reversed = buildStrata(layers, [promo[1], promo[0]], '2026-10').layers.find((l) => l.id === 'campus')!;
  assert.deepEqual(reversed.spans.map((s) => s.role!.zh), ['組員', '組長'], '資料檔的順序不影響');
});

test('升遷分段：空白期不畫、不算同時進行；兩段各自用自己的 verified（只有一段未查證時，只有那一段是虛線、不計入）', () => {
  const m = buildStrata(layers, promo, '2026-10');
  const campus = m.layers.find((l) => l.id === 'campus')!;
  const w = m.window;
  const [a, b] = campus.spans.map((s) => segmentOf(w, s)!);
  assert.ok(b.i0 - a.i1 > 1, '兩段之間至少隔一個月');
  assert.equal(stateAt(campus, '2024-01'), 'none');
  assert.equal(m.at('2024-01').counted.length, 0);
  assert.equal(m.at('2023-05').counted.length, 1);
  assert.equal(m.at('2024-09').counted.length, 1);
  const half = buildStrata(layers, [promo[0], role('l', 'campus', '2024-06', '2025-06', false, { zh: '組長' })], '2026-10');
  const c2 = half.layers.find((l) => l.id === 'campus')!;
  assert.equal(stateAt(c2, '2023-05'), 'verified');
  assert.equal(stateAt(c2, '2024-09'), 'unverified');
  assert.deepEqual(half.at('2024-09').pending.map((l) => l.id), ['campus']);
});

test('段首角色放得進才寫：以估計寬度比對（組員 8 個月放得下；太短的段不寫；英文 Member 比 組員 寬，窄版面不寫）', () => {
  assert.ok(segLabelFits(8, '組員'));
  assert.ok(segLabelFits(13, '組長'));
  assert.ok(!segLabelFits(2, '組員'), '2 個月的段放不下兩個字');
  assert.ok(!segLabelFits(8, 'Member'), '桌面 1200 寬時 8 個月約 54px，Libre Franklin 的 Member 約 51px 加左右 8px 放不下：不寫，不讓字超出色帶');
  assert.ok(segLabelFits(10, 'Member') && segLabelFits(13, 'Lead'));
  assert.ok(!segLabelFits(5, 'Member'));
  // 估計的月寬不高於實測最窄的版面（1200 寬：408px／60＝6.8px；768 寬 479px／60＝7.98px）
  assert.ok(SEG_LABEL.pxPerMonth <= 408 / 60 + 1e-9);
});
