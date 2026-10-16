// 經歷地層（spec 6.5；G1 K08–K10；故事線 N-5）：時間窗、段、地表線、讀數、元件與腳本的契約。純函式用捏造的最小輸入逐條試。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildStrata, windowOf, indexIn, segmentOf, runsOf, readoutLine, stateAt, addMonths, WINDOW_MONTHS, type ReadoutTexts } from '../src/lib/strata.ts';

type Strat = Parameters<typeof buildStrata>[0][number];
type Role = Parameters<typeof buildStrata>[1][number];
const strat = (id: string, order: number, over: Record<string, unknown> = {}) =>
  ({ id, data: { order, label: { zh: id }, type: 'internship', highlight: false, ...over } }) as unknown as Strat;
const role = (id: string, stratum: string, start: string, end: string, verified = true) =>
  ({ id, data: { period: { start, end, verified }, stratum: { id: stratum } } }) as unknown as Role;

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
  assert.deepEqual(m.layers[3].spans, [{ start: '2026-01', end: '2026-10', verified: true }], 'present＝asOf；2027 的角色不畫');
  assert.deepEqual(m.layers.map((l) => l.no), [5, 2, 1, undefined], '連到精選作品的層帶編號，讀數指回 No. n');
  const empty = buildStrata(layers, [], '2026-10');
  assert.ok(empty.layers.every((l) => l.spans.length === 0));
  assert.deepEqual(empty.counts, Array(60).fill(0));
});

test('N-5：「同時進行」只用已查證的期間：大巨蛋未查證時 2025.08 只有 KPMG 一項，地表線也不把它算進去；查證後變 2 項', () => {
  const m = buildStrata(layers, roles, '2026-10');
  const at = m.at('2025-08');
  assert.deepEqual(at.counted.map((l) => l.id), ['kpmg']);
  assert.deepEqual(at.pending.map((l) => l.id), ['dome'], '未查證的另外列出，不算進件數');
  assert.equal(m.counts[indexIn(m.window, '2025-08')], 1);
  assert.equal(stateAt(m.layers[2], '2025-08'), 'unverified');
  const verified = buildStrata(layers, roles.map((r) => (r.id === 'dome' ? role('dome', 'dome', '2025-02', '2025-12', true) : r)), '2026-10');
  assert.deepEqual(verified.at('2025-08').counted.map((l) => l.id), ['kpmg', 'dome']);
  assert.equal(verified.counts[indexIn(verified.window, '2025-08')], 2);
  assert.equal(verified.at('2025-08').pending.length, 0);
  // 重疊區間之外：2025.02–06 只有大巨蛋；2026.01 只有 KPMG
  assert.deepEqual(verified.at('2025-03').counted.map((l) => l.id), ['dome']);
  assert.deepEqual(verified.at('2026-01').counted.map((l) => l.id), ['kpmg']);
});

test('地表線：連續相同件數合成一段，整個時間窗不留空；只有水平與垂直（階梯）', () => {
  const m = buildStrata(layers, roles.map((r) => (r.id === 'dome' ? role('dome', 'dome', '2025-02', '2025-12', true) : r)), '2026-10');
  const runs = runsOf(m.counts);
  assert.equal(runs[0].i0, 0);
  assert.equal(runs.at(-1)!.i1, 59);
  runs.forEach((r, k) => { if (k) assert.equal(r.i0, runs[k - 1].i1 + 1, '一段接一段'); });
  // 0（2025.01 以前）→ 1（大巨蛋）→ 2（重疊）→ 1（KPMG，接著 ACSEA 也是 1，合成一段）→ 0（2026.10）
  assert.deepEqual(runs.map((r) => r.n), [0, 1, 2, 1, 0]);
  assert.deepEqual(runs.filter((r) => r.n === 2).map((r) => [r.i0, r.i1]), [[indexIn(m.window, '2025-07'), indexIn(m.window, '2025-12')]], '同時進行 2 項的月份＝重疊區間 2025.07–2025.12');
  assert.deepEqual(runsOf([0, 0, 1, 1, 0]), [{ i0: 0, i1: 1, n: 0 }, { i0: 2, i1: 3, n: 1 }, { i0: 4, i1: 4, n: 0 }]);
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

/* ───────── 元件與腳本的契約 ───────── */
const strip = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const comp = readFileSync('src/components/Strata.astro', 'utf8');
const script = readFileSync('src/scripts/strata.ts', 'utf8');
const style = [...comp.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => strip(m[1])).join('\n');

test('列高 44px＝--target；地表線區高度＝--strata-top（sizes.ts 與 tokens.css 一致）', async () => {
  const { STRATA } = await import('../src/lib/sizes.ts');
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  assert.equal(`${STRATA.top}px`, css.match(/--strata-top:\s*([^;]+);/)![1].trim());
  assert.equal(`${STRATA.row}px`, css.match(/--target:\s*([^;]+);/)![1].trim());
  assert.match(style, /\.layers li \{[^}]*height:\s*var\(--target\)/, '左欄每列高 --target');
  assert.match(style, /grid-template-rows:\s*var\(--strata-top\) auto var\(--target\)/, '地表線區、層、尺規帶');
});

test('各層是連結、讀數是純文字：名稱是 <a>，讀數行（data-readout）和 svg 裡沒有 <a>', () => {
  const body = strip(comp);
  assert.match(body, /<a href=\{localePath\(locale, `\/work\/\$\{l\.link\}\/`\)\}>\{name\(l\)\}<\/a>/);
  const readout = body.match(/<p class="readout[^>]*data-readout>[^<]*<\/p>/)![0];
  assert.doesNotMatch(readout, /<a[\s>]/);
  const svg = body.match(/<svg class="strata-svg"[\s\S]*?<\/svg>\s*<input/)![0];
  assert.doesNotMatch(svg, /<a[\s>]|href=/);
  assert.match(svg, /aria-hidden="true"/);
});

test('尺規是原生 range：aria-label「選擇月份」、aria-valuetext 報讀、沒有 live region；touch-action: pan-y；沒有 JS 時 hidden', () => {
  assert.match(comp, /<input class="slider" type="range" min="0" max=\{N - 1\} step="1" value=\{di\} aria-label=\{u\.experience\.month\} aria-valuetext=\{defaultLine\} hidden data-js-only \/>/);
  assert.match(style, /touch-action:\s*pan-y/);
  assert.doesNotMatch(strip(comp) + script, /aria-live|role="status"|role="alert"/);
  assert.match(script, /aria-valuetext/);
  assert.match(script, /input\.hidden = false/);
  // 鍵盤 ←→ 移動：原生 range 的方向鍵每次一個 step（step="1"＝一個月）；腳本沒有另外攔截鍵盤（不會壞掉原生行為）
  assert.doesNotMatch(script, /keydown|keyup|preventDefault/);
});

test('沒有動畫（減少動態時瞬間切換）：地層沒有 transition、animation、@keyframes；游標瞬間移動；沒有跟隨游標的線', () => {
  assert.doesNotMatch(style, /transition|animation|@keyframes|scroll-behavior/);
  assert.doesNotMatch(script, /animate\(|requestAnimationFrame|setTimeout|mousemove|pointermove/);
});

test('0 行或極少 JS：地層只有 src/scripts/strata.ts，≤ 40 行程式（不含註解與空行）；Venn、PeriodEffects 沒有 <script>', () => {
  const code = script.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).length;
  assert.ok(code <= 40, `strata.ts 有 ${code} 行`);
  assert.equal((comp.match(/<script>/g) ?? []).length, 1);
  assert.match(comp, /<script>\s*import '~\/scripts\/strata\.ts';\s*<\/script>/);
  for (const f of ['src/components/Venn.astro', 'src/components/figures/PeriodEffects.astro']) assert.doesNotMatch(readFileSync(f, 'utf8'), /<script/, f);
});

test('顏色只用 token；類型圖樣用 --ink-3，只有 highlight 用 --place／--place-wash；未查證的段畫虛線外框', () => {
  assert.doesNotMatch(style, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  assert.match(style, /\.bar \{[^}]*stroke:\s*var\(--ink-3\)/);
  assert.match(style, /\.bar\.hl \{[^}]*stroke:\s*var\(--place\)/);
  assert.match(style, /pattern \.wash \{[^}]*fill:\s*var\(--place-wash\)/);
  assert.match(style, /\.bar\.unverified \{[^}]*stroke-dasharray/);
  assert.match(style, /\.ground path \{[^}]*stroke:\s*var\(--ink\)[^}]*stroke-width:\s*var\(--stroke-obj\)/, '地表線 1.25px 墨色');
});

test('手機維持清單（<768 不顯示 SVG 與尺規），並有迷你時間條與預設月份的 1px 線', () => {
  assert.match(style, /\.ground-label, \.plot \{ display: none; \}/);
  assert.match(style, /@media \(min-width: 768px\)[\s\S]*?\.plot \{ display: block;/);
  assert.match(comp, /<svg class="mini" height="8"/);
  assert.match(comp, /class="mini-now"/);
  assert.match(style, /\.mini-now \{[^}]*stroke-width:\s*var\(--rule\)/);
});
