import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validate, layout, stats, sectorCounts, stepOf, inspect, boxAt, emWidth, dotRadii, dotDiameterAt, plotWidth, checkPlotWidths, haloRuns,
  DomeError, GEOMETRY, FACTS, ZH_TEXT, LABEL_BOX, ringOf, inRing, RING_STEPS, PERIODS, type Tx, type LabelText, type Layout,
} from '../src/lib/dome.ts';
import { ui } from '../src/i18n/ui.ts';
import { meters, km } from '../src/i18n/format.ts';
import { lines } from '../src/lib/text.ts';

const raw = JSON.parse(readFileSync(new URL('../src/data/dome/transactions.json', import.meta.url), 'utf8'));
const rows = validate(raw.rows);
const G = GEOMETRY;

/**
 * 英文標籤：直接讀 ui.ts 的實際字串（F-4，UX 定稿），build 的 layout() 也是這樣組的（graph.ts），測試不另外抄一份。
 * 放得下的上限（0.6em 計）：抽樣範圍每行 6／8／12 字元（AD R-04）；圓心最多 5 字元；最近點最多 14 字元；最遠點最多 13 字元
 * （「Farthest 1,900 m」16 字元放不下，所以定稿是「Far 1,900 m」，見下面的測試）
 */
const textsOf = (u: typeof ui.en.dome): LabelText => ({
  center: u.center,
  nearest: (m) => u.nearest(meters(m)),
  farthest: (m) => u.farthest(meters(m)),
  ring: km,
  sampling: lines(u.sampling),
});
const EN_DRAFT: LabelText = textsOf(ui.en.dome);
const both = layout(rows, G, [ZH_TEXT, EN_DRAFT]);
const zhOnly = layout(rows, G, [ZH_TEXT]);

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

/* ───────── 審查 HM#6：圖 1 的距離環計數與表 1 同一條規則（含下限、不含上限）；圖說的範圍由資料算出 ───────── */
test('距離環計數與表 1 一致：「小於 1 km」＝表 1 前兩個距離帶合計（93 筆）；剛好 1,000 m 的 3 筆歸 1–1.5 km 帶，不算在 1 km 環裡', () => {
  const s = stats(rows);
  const band = (i: number) => PERIODS.reduce((n, p) => n + s.bands[i].n[p], 0);
  assert.equal(rows.filter((r) => r.dist_m === 1000).length, 3);
  assert.equal(s.within[500], band(0));
  assert.equal(s.within[1000], band(0) + band(1), '圖 1 的 1 km 環＝表 1 的 0–0.5 與 0.5–1 km 兩帶');
  assert.equal(s.within[1000], 93);
  assert.equal(s.within[1250], 178);
  for (const r of rows.filter((x) => x.dist_m === 1000)) assert.equal(ringOf(r.dist_m), 1250);
  for (const m of RING_STEPS) for (const r of rows) assert.equal(inRing(r.dist_m, m), r.dist_m < m);
  // 表 1 本身：每一帶含下限、不含上限（最後一帶含 2.5 km）；各期合計是 45／63／72
  assert.deepEqual(PERIODS.map((p) => s.bands.reduce((n, b) => n + b.n[p], 0)), [45, 63, 72]);
});

test('圖 1 圖說「樣本集中在距大巨蛋 0.25–1.25 km」：範圍由 transactions.json 算出（最近 252 m 往下取整到 250 m，最外環 1.25 km），而且樣本確實集中在這裡（178／180）', () => {
  const s = stats(rows);
  assert.deepEqual(s.concentrated, { from_m: 250, to_m: 1250 });
  const inside = rows.filter((r) => r.dist_m >= s.concentrated.from_m && r.dist_m < s.concentrated.to_m).length;
  assert.equal(inside, 178);
  assert.ok(inside / rows.length >= 0.98, '集中＝98% 以上在範圍內；資料變了就要改圖說');
  assert.match(ui.zh.dome.caption(180, 178, '15.9', '0.25', '1.25'), /樣本集中在距大巨蛋 0\.25–1\.25 km。/);
  assert.match(ui.en.dome.caption(180, 178, '15.9', '0.25', '1.25'), /Most sales lie 0\.25–1\.25 km from the Dome\./);
  // 元件從統計取值，不寫死數字
  assert.match(readFileSync('src/components/figures/DomeDots.astro', 'utf8'), /String\(s\.concentrated\.from_m \/ 1000\), String\(s\.concentrated\.to_m \/ 1000\)/);
});

test('表 1 表題「各距離帶、各期的成交筆數」與註「距離帶含下限、不含上限」；狀態列寫「距離小於 N km」（中英）', () => {
  assert.equal(ui.zh.dome.tableTitle, '各距離帶、各期的成交筆數');
  assert.equal(ui.zh.dome.tableNote, '距離帶含下限、不含上限；最後一帶含 2.5 km。');
  assert.match(ui.en.dome.tableNote, /includes its lower bound and excludes its upper bound/);
  assert.match(ui.zh.dome.rings.status(1000, 93, 180), /標出距離小於 1 km 的 93 筆/);
  assert.match(ui.en.dome.rings.status(1000, 93, 180), /93 sale locations under 1 km/);
  const comp = readFileSync('src/components/figures/DomeDots.astro', 'utf8');
  assert.match(comp, /<caption><span class="no">\{u\.table\(tableNo\)\}<\/span>\{'　'\}\{u\.dome\.tableTitle\}<\/caption>/);
  assert.match(comp, /<p class="band-note">\{u\.dome\.tableNote\}<\/p>/);
});

/* ───────── 字框假設（R-04 第 5 點）：寫進測試，兩邊不再各算各的 ───────── */

test('字框假設：漢字 1em、拉丁與數字與空格 0.6em；基線上 0.8em 下 0.2em；四周各加 2px', () => {
  assert.deepEqual({ ...LABEL_BOX }, { cjkEm: 1, latinEm: 0.6, ascentEm: 0.8, descentEm: 0.2, padPx: 2 });
  assert.equal(emWidth('大巨蛋'), 3);
  assert.equal(emWidth('（無樣本）'), 5);
  assert.ok(Math.abs(emWidth('Nearest 252 m') - 13 * 0.6) < 1e-9);
  assert.ok(Math.abs(emWidth('最近 252 m') - (2 + 6 * 0.6)) < 1e-9); // 最近(2) ＋ 空格、2、5、2、空格、m（6 個拉丁字元）
  // 一個 start 標籤在 320px、錨點 (50%, 50%)、dx 0.5em、dy 0：字框＝起點右 6.5px，寬 3em ×13px，高從基線上 10.4px 到下 2.6px
  const b = boxAt({ x: 50, y: 50, anchor: 'start', dx: 0.5, dy: 0 }, 3, 320, G, 0);
  assert.deepEqual([b.x0, b.x1, b.y0, b.y1].map((v) => Math.round(v * 100) / 100), [166.5, 205.5, 149.6, 162.6]);
  const p = boxAt({ x: 50, y: 50, anchor: 'start', dx: 0.5, dy: 0 }, 3, 320, G, LABEL_BOX.padPx);
  assert.deepEqual([p.x0, p.x1, p.y0, p.y1].map((v) => Math.round(v * 100) / 100), [164.5, 207.5, 147.6, 164.6]);
  assert.equal(G.labelPx, 13);
});

test('標籤寬度一律取中英較寬者：只放中文時英文寬的標籤不會被漏算', () => {
  const wideEn = layout(rows, G, [ZH_TEXT, { ...EN_DRAFT, center: 'Taipei Dome' }]);
  assert.ok(wideEn.problems.some((p) => p.startsWith('圓心標籤')), '英文圓心標籤 11 字元（6.6em）放不下，要被擋下');
  assert.deepEqual(zhOnly.problems, []);
});

/* ───────── 驗收（R-04）：每個標籤壓到的點數＝0，在每一個圖寬 ───────── */

test('圖寬：手機 min(視窗, 375)、平板 520、桌面 5 欄（1200 是 445、1440 以上是 527）', () => {
  assert.equal(plotWidth(G, 320), 320);
  assert.equal(plotWidth(G, 375), 375);
  assert.equal(plotWidth(G, 414), 375);
  assert.equal(plotWidth(G, 768), 520);
  assert.equal(plotWidth(G, 1199), 520);
  assert.equal(Math.round(plotWidth(G, 1200)), 445);
  assert.equal(Math.round(plotWidth(G, 1440)), 527);
  assert.equal(Math.round(plotWidth(G, 1920)), 527);
  assert.ok(checkPlotWidths().includes(320) && checkPlotWidths().includes(375));
});

test('所有標籤壓到 0 個點：320、375、520（平板）、445（桌面 1200）、527（桌面 1440），中英取寬', () => {
  assert.deepEqual(both.problems, []);
  const widths = Object.keys(both.hits).map(Number);
  for (const w of [320, 375, 520]) assert.ok(widths.includes(w), `沒有檢查圖寬 ${w}`);
  assert.ok(widths.some((w) => Math.round(w) === 445) && widths.some((w) => Math.round(w) === 527), '桌面的 5 欄圖寬');
  for (const [w, byName] of Object.entries(both.hits)) {
    assert.ok(Object.keys(byName).length >= 8, `圖寬 ${w}：標籤數`);
    for (const [name, n] of Object.entries(byName)) assert.equal(n, 0, `圖寬 ${w}px：${name} 壓到 ${n} 個點`);
  }
});

test('驗收檢查本身擋得住：把標籤放到點最密的地方，inspect 回報壓到點、出界與互壓', () => {
  const d = both.dots[0];
  const bad: Pick<Layout, 'dots' | 'placed' | 'center'> = {
    dots: both.dots,
    center: both.center,
    placed: [
      { name: '壞標籤 A', parts: [{ label: { x: d.x, y: d.y, anchor: 'start', dx: -0.2, dy: 0.3 }, wEm: 4 }] },
      { name: '壞標籤 B', parts: [{ label: { x: d.x, y: d.y, anchor: 'start', dx: 0, dy: 0.3 }, wEm: 4 }] },
      { name: '出界標籤', parts: [{ label: { x: 100, y: 50, anchor: 'start', dx: 0, dy: 0 }, wEm: 3 }] },
    ],
  };
  const r = inspect(bad, G, [320]);
  assert.ok(r.hits[320]['壞標籤 A'] > 0, '壓到點');
  assert.ok(r.problems.some((p) => p.includes('壞標籤 A') && p.includes('壓到') && p.includes('個點')));
  assert.ok(r.problems.some((p) => p.includes('壞標籤 A') && p.includes('壞標籤 B')), '互壓');
  assert.ok(r.problems.some((p) => p.includes('出界標籤') && p.includes('離圖邊')), '出界');
});

test('字框假設改了，結果就會變：latinEm 加大，英文標籤的檢查結果不同（兩邊不會各算各的）', () => {
  const l = layout(rows, G, [ZH_TEXT, EN_DRAFT]);
  const narrow = inspect(l, G, [320]);
  const wider = { ...l, placed: l.placed.map((p) => ({ ...p, parts: p.parts.map((q) => ({ ...q, wEm: q.wEm * 1.5 })) })) };
  assert.ok(inspect(wider, G, [320]).problems.length > narrow.problems.length, '字寬放大 1.5 倍後要出現問題');
});

test('AD 的位置排第一：圓心右上、環標籤在環外側、抽樣範圍在左下角三行並有引線', () => {
  // 圓心：右上（起點右 0.5em、基線上 0.6em）
  assert.deepEqual(zhOnly.centerLabel, { x: 50, y: 50, anchor: 'start', dx: 0.5, dy: -0.6 });
  // 環標籤：東南扇區，外側（右 0.25em、基線下 1em），所有環共用一個方位
  assert.ok(zhOnly.labelBearing >= 112.5 && zhOnly.labelBearing <= 157.5, String(zhOnly.labelBearing));
  assert.equal(zhOnly.labelSectorN, 7);
  assert.equal(sectorCounts(rows).reduce((a, b) => a + b), 180);
  for (const r of zhOnly.rings.filter((x) => x.label)) {
    assert.equal(r.label!.anchor, 'start');
    assert.equal(r.label!.dx, 0.25);
    assert.equal(r.label!.dy, 1);
  }
  // 抽樣範圍：左下角，最短的在最上面，左對齊、離圖左邊 6px，末行離圖底 6px，行距 1.2em，一條引線。
  // 字塊從圖角往內量固定的 px（錨點是圖角 0%／100%），所以每個圖寬都一樣（F-3）
  const s = zhOnly.sampling;
  assert.equal(s.lines.length, 3);
  assert.ok(s.lines.every((l) => l.anchor === 'start' && l.x === 0 && l.y === 100));
  assert.deepEqual(s.lines.map((l) => Math.round((l.dy - s.lines[0].dy) * 100) / 100), [0, 1.2, 2.4]);
  for (const W of [320, 375, 445, 527, 640]) {
    const boxes = s.lines.map((l, k) => boxAt(l, emWidth(ZH_TEXT.sampling[k]), W, G));
    assert.ok(boxes.every((b) => Math.abs(b.x0 - G.edgePx) < 0.01), `圖寬 ${W}：左緣離圖左邊 6px`);
    assert.ok(Math.abs(W - boxes[2].y1 - G.edgePx) < 0.01, `圖寬 ${W}：末行字框下緣離圖底 6px（基線 6px＋0.2em）`);
  }
  assert.ok(s.leader.x2 < 50 && s.leader.y2 > 50, '引線指向西南（225°）的空帶');
});

test('外框 47%：抽樣範圍標籤在 320 寬放得下；48%、50% 放不下（AD R-04 的替代方案被否決的理由）', () => {
  assert.equal(G.radius2500, 47);
  assert.deepEqual(layout(rows, { ...G, radius2500: 47 }, [ZH_TEXT, EN_DRAFT]).problems, []);
  for (const r of [48, 50]) {
    const l = layout(rows, { ...G, radius2500: r }, [ZH_TEXT, EN_DRAFT]);
    assert.ok(l.problems.some((p) => p.includes('抽樣範圍')), `外框 ${r}% 應該被擋下：${l.problems.join('；')}`);
  }
});

test('抽樣範圍英文每行超過上限（6／8／12 字元）會被擋下', () => {
  const l = layout(rows, G, [ZH_TEXT, { ...EN_DRAFT, sampling: ['2.5 km', 'Sampled to', '(no samples here)'] }]);
  assert.ok(l.problems.some((p) => p.includes('抽樣範圍')), l.problems.join('；'));
});

test('英文極值標籤太寬放不下會被擋下：「Farthest 1,900 m」（16 字元）→ E-DOME-03', () => {
  const l = layout(rows, G, [ZH_TEXT, { ...EN_DRAFT, farthest: (m) => `Farthest ${m.toLocaleString('en-US')} m` }]);
  assert.ok(l.problems.some((p) => p.startsWith('最遠點標籤')), l.problems.join('；'));
});

test('研究方法審查重算的預期值（含鬆開）：320–640 寬壓點 0、抽樣範圍角落離虛線約 3.1px、引線尖端 2,200 m、最大總偏移 15.9°', () => {
  const ins = inspect(zhOnly, G, [320, 360, 375, 414, 445, 520, 527, 560, 640]);
  assert.deepEqual(ins.problems, []);
  for (const byName of Object.values(ins.hits)) for (const n of Object.values(byName)) assert.equal(n, 0);
  assert.ok(Math.abs(ins.samplingClearance[320] - 3.1) < 0.3, `角落標籤離虛線 ${ins.samplingClearance[320].toFixed(2)}px`);
  assert.ok(Object.values(ins.samplingClearance).every((c) => c >= G.clearancePx));
  const tip = zhOnly.sampling.leader;
  const scale = G.radius2500 / FACTS.samplingRadius_m;
  assert.ok(Math.abs(Math.hypot(tip.x2 - 50, tip.y2 - 50) / scale - 2200) < 2, '引線尖端在 2.2 km');
  assert.equal(zhOnly.maxOffsetDeg, 15.9);
  assert.equal(zhOnly.labelBearing, 139);
});

test('抽樣範圍標籤的引線尖端落在 1.9–2.5 km 的空帶內（最遠的樣本是 1,900 m），並指向「（無樣本）」那一側的西南', () => {
  const scale = G.radius2500 / FACTS.samplingRadius_m;
  for (const l of [zhOnly, both]) {
    const t = l.sampling.leader;
    const m = Math.hypot(t.x2 - 50, t.y2 - 50) / scale;
    assert.ok(m > 1900 && m < 2500, `引線尖端 ${m.toFixed(0)} m`);
    assert.ok(m > stats(rows).maxDist_m, '尖端比最遠的樣本還遠');
  }
});

test('引線不穿過任何點與標籤：每個有引線的標籤，在每個圖寬都沒有穿過點或其他標籤', () => {
  const ins = inspect(both, G, [320, 360, 375, 445, 520, 527, 640]);
  assert.ok(!ins.problems.some((p) => p.includes('引線')), ins.problems.join('；'));
  for (const byName of Object.values(ins.leaderHits)) for (const [name, n] of Object.entries(byName)) assert.equal(n, 0, `${name} 的引線穿過 ${n} 個點`);
});

test('引線檢查擋得住：一條橫穿環標籤與點群的線會被抓到', () => {
  const crossing: Pick<Layout, 'dots' | 'placed' | 'center'> = {
    dots: both.dots,
    center: both.center,
    placed: [
      ...both.placed.filter((p) => p.name.includes('環標籤')),
      { name: '壞引線', parts: [{ label: { x: 10, y: 10, anchor: 'start', dx: 0, dy: 0 }, wEm: 2 }], leader: { x1: 0, y1: 50, x2: 100, y2: 50 } },
    ],
  };
  const r = inspect(crossing, G, [320]);
  assert.ok(r.problems.some((p) => p.includes('壞引線') && p.includes('穿過')), r.problems.join('；'));
  assert.ok(r.leaderHits[320]['壞引線'] > 0, '穿過點');
});

const GAP_WIDTHS = [320, 360, 375, 414, 445.13, 520, 526.79, 560, 640];

test('F-3 抽樣範圍標籤的引線起點跟著字塊：中、英、每個圖寬，起點離字框 ≤4px（水平、垂直各外推 2px＝2.83px）', () => {
  for (const [name, l] of [['中文', zhOnly], ['中英取寬', both]] as const) {
    const ins = inspect(l, G, GAP_WIDTHS);
    for (const w of GAP_WIDTHS) {
      const gap = ins.leaderStartGap[w]['抽樣範圍標籤'];
      assert.ok(gap <= G.leaderStartMaxPx, `${name} 圖寬 ${w}px：起點離字框 ${gap.toFixed(2)}px`);
      assert.ok(Math.abs(gap - Math.hypot(G.leaderGapPx, G.leaderGapPx)) < 0.05, `${name} 圖寬 ${w}px：起點離字框 ${gap.toFixed(2)}px，應該是 2.83px（和圖寬無關）`);
    }
  }
});

test('F-3 檢查擋得住：起點用 320 寬的百分比算（舊做法），320 寬沒事、527 寬離字框約 45px，inspect 回報', () => {
  // 舊做法（PL G2 複審指出）：字塊錨點與引線起點都是在 320 寬算出的 %，字塊的寬度是 px
  const px = G.labelPx;
  const w1 = emWidth(ZH_TEXT.sampling[0]) * px;
  const lastBase = 320 - G.edgePx - LABEL_BOX.descentEm * px;
  const topY = lastBase - 2.4 * px - LABEL_BOX.ascentEm * px;
  const old: Pick<Layout, 'dots' | 'placed' | 'center'> = {
    dots: zhOnly.dots,
    center: zhOnly.center,
    placed: [
      {
        name: '抽樣範圍標籤',
        parts: ZH_TEXT.sampling.map((t, k) => ({ label: { x: (G.edgePx / 320) * 100, y: (lastBase / 320) * 100, anchor: 'start' as const, dx: 0, dy: -1.2 * (2 - k) }, wEm: emWidth(t) })),
        leader: { x1: ((G.edgePx + w1 + 2) / 320) * 100, y1: ((topY - 2) / 320) * 100, x2: zhOnly.sampling.leader.x2, y2: zhOnly.sampling.leader.y2 },
      },
    ],
  };
  const r = inspect(old, G, [320, 527]);
  assert.ok(r.leaderStartGap[320]['抽樣範圍標籤'] < 4, '320 寬時舊做法沒事');
  assert.ok(r.leaderStartGap[527]['抽樣範圍標籤'] > 40, `527 寬離字框 ${r.leaderStartGap[527]['抽樣範圍標籤'].toFixed(1)}px`);
  assert.ok(r.problems.some((p) => p.includes('引線起點') && p.includes('527')), r.problems.join('；'));
  assert.ok(!r.problems.some((p) => p.includes('引線起點') && p.includes('320')));
});

test('F-2 極值標籤的引線起點離點的外緣 2px（手機點 2px；桌面點大 0.5px，所以 1.5px），每個圖寬', () => {
  const ins = inspect(both, G, GAP_WIDTHS);
  for (const w of GAP_WIDTHS) {
    const expected = G.dotPx.mobile / 2 + G.pointLeaderGapPx - dotDiameterAt(G, w) / 2;
    for (const name of ['最近點標籤', '最遠點標籤']) {
      const gap = ins.leaderStartGap[w][name];
      assert.ok(Math.abs(gap - expected) < 0.1, `圖寬 ${w}px ${name}：起點離點 ${gap.toFixed(2)}px，應該約 ${expected}px`);
      assert.ok(gap >= 1.49 && gap <= 2.05, `離點 ${gap.toFixed(3)}px`);
    }
  }
});

test('F-4 英文標籤是 UX 定稿的字串，而且每個圖寬都放得下（Dome／Nearest 252 m／Far 1,900 m／2.5 km｜radius｜(no samples)）', () => {
  assert.equal(EN_DRAFT.center, 'Dome');
  assert.equal(EN_DRAFT.nearest(252), 'Nearest 252 m');
  assert.equal(EN_DRAFT.farthest(1900), 'Far 1,900 m');
  assert.deepEqual(EN_DRAFT.sampling, ['2.5 km', 'radius', '(no samples)']);
  assert.deepEqual(both.problems, []);
  assert.ok(emWidth(EN_DRAFT.farthest(1900)) <= 13 * 0.6 + 1e-9, '最遠點 ≤13 字元');
  assert.ok(emWidth(EN_DRAFT.nearest(252)) <= 14 * 0.6 + 1e-9, '最近點 ≤14 字元');
});

test('F-2 標籤的紙色描邊：一般瀏覽器用 paint-order；og（explicit）每個標籤前面多畫一份只有描邊的字', () => {
  const items = [{ t: 'a' }, { t: 'b' }];
  assert.deepEqual(haloRuns(items, false).map((r) => [r.t, r.under]), [['a', false], ['b', false]]);
  assert.deepEqual(haloRuns(items, true).map((r) => [r.t, r.under]), [['a', true], ['a', false], ['b', true], ['b', false]]);
  const svg = readFileSync(new URL('../src/components/figures/DomeSvg.astro', import.meta.url), 'utf8');
  assert.match(svg, /\.labels text\s*\{[^}]*stroke:\s*var\(--paper\);[^}]*stroke-width:\s*var\(--label-halo\);[^}]*paint-order:\s*stroke/);
  assert.match(svg, /\.leader\s*\{[^}]*stroke:\s*var\(--ink-2\)/, '引線和字同色（AD 60 第 2 點）');
  assert.match(svg, /\.ring\s*\{[^}]*stroke:\s*var\(--ui\);[^}]*opacity:\s*\.55/, '距離環是鈷藍、半透明（ab2；定案後 --ink-4 刪除），比引線的 ink-2 淡，不會被讀成半徑');
  assert.match(svg, /\.tick\s*\{[^}]*stroke:\s*var\(--fold-edge\)/, '北方刻度用 --fold-edge（白底上 3.12:1）');
  assert.match(svg, /\.explicit \.labels text\.under\s*\{[^}]*fill:\s*none/);
});

test('極值：引線從點的外緣起，標籤壓 0 個點，引線不穿過其他點', () => {
  assert.equal(both.extremes.length, 2);
  for (const w of Object.keys(both.hits)) {
    assert.equal(both.hits[w]['最近點標籤'], 0);
    assert.equal(both.hits[w]['最遠點標籤'], 0);
  }
  const ins = inspect(both, G, [320, 375, 445, 527]);
  for (const byName of Object.values(ins.leaderHits)) for (const [name, n] of Object.entries(byName)) assert.equal(n, 0, `${name} 的引線穿過 ${n} 個點`);
});

/* ───────── 點：公式、錯開、鬆開（D-T27） ───────── */

test('點徑＝墨色外緣：空心 r＝(D − 描邊)／2、實心 r＝D／2；手機 5px、桌面 6px', () => {
  assert.deepEqual(dotRadii(G, 'mobile'), { D: 5, base: 2, top: 2.5 });
  assert.deepEqual(dotRadii(G, 'desktop'), { D: 6, base: 2.5, top: 3 });
  for (const s of ['mobile', 'desktop'] as const) {
    const r = dotRadii(G, s);
    assert.equal(r.base * 2 + G.strokePx, r.D, '空心點外緣＝D');
    assert.equal(r.top * 2, r.D, '實心點填色直徑＝D');
  }
  assert.equal(dotDiameterAt(G, 375), 5);
  assert.equal(dotDiameterAt(G, 445), 6);
  assert.ok(G.haloPx <= G.dotPx.mobile / 3, '描邊 ≤ 手機點徑的 1/3，實心部分才看得到');
});

test('錯開間距以最窄寬度 320px、手機點徑 5px＋間隙 1px 為準', () => {
  assert.equal(stepOf(G), (6 / 320) * 100);
});

test('同址 32 處；錯開加鬆開後距離保持原值，沒有「×N」', () => {
  const l = zhOnly;
  assert.equal(l.sharedSites, 32);
  assert.equal(l.dots.length, 180);
  assert.equal(l.stacks.length, 0);
  const scale = G.radius2500 / FACTS.samplingRadius_m;
  const byId = [...rows].sort((a, b) => a.id - b.id); // dots 依 id 排序輸出
  l.dots.forEach((d, i) => {
    const r = Math.hypot(d.x - l.center, d.y - l.center) / scale;
    assert.ok(Math.abs(r - byId[i].dist_m) < 1, `id ${byId[i].id}：半徑 ${r.toFixed(1)} m ≠ ${byId[i].dist_m} m`);
    assert.equal(d.period, byId[i].period);
  });
});

test('D-T27：鬆開本身每點 ≤5°，總偏移 <30°，任兩點中心距 ≥ 半個手機點徑（320px）', () => {
  assert.ok(zhOnly.relaxMaxDeg > 0 && zhOnly.relaxMaxDeg <= G.relaxMaxDeg, `鬆開最大 ${zhOnly.relaxMaxDeg}°`);
  assert.ok(zhOnly.maxOffsetDeg > 0 && zhOnly.maxOffsetDeg < G.collapseDeg, `總偏移 ${zhOnly.maxOffsetDeg}°`);
  assert.ok(zhOnly.movedCount > 72 && zhOnly.movedCount <= 180, `被移動的筆數 ${zhOnly.movedCount}`);
  assert.equal(zhOnly.problems.filter((p) => p.includes('鬆開')).length, 0);
  const min = minPairPx(zhOnly);
  assert.ok(min >= G.relaxMinPx - 0.1, `最近的兩點中心距 ${min.toFixed(2)}px`);
});

/** 320px 時任兩點中心的最短距離（px） */
function minPairPx(l: Layout): number {
  let m = Infinity;
  for (let i = 0; i < l.dots.length; i++) for (let j = i + 1; j < l.dots.length; j++) m = Math.min(m, Math.hypot(l.dots[i].x - l.dots[j].x, l.dots[i].y - l.dots[j].y) * 3.2);
  return m;
}

test('D-T27 的檢查擋得住：不鬆開（relaxMinPx＝0）時有兩點的中心距 <2.5px，只做同址錯開時偏移較小', () => {
  const off = layout(rows, { ...G, relaxMinPx: 0 }, [ZH_TEXT]);
  assert.ok(minPairPx(off) < G.relaxMinPx, `不鬆開時最近的兩點是 ${minPairPx(off).toFixed(2)}px`);
  assert.equal(off.relaxMaxDeg, 0);
  assert.ok(off.maxOffsetDeg < zhOnly.maxOffsetDeg);
});

test('D-T27：每次 build 結果相同，也不受輸入順序影響', () => {
  const again = layout(rows, G, [ZH_TEXT]);
  assert.deepEqual(again.dots, zhOnly.dots);
  assert.deepEqual(again.placed, zhOnly.placed);
  const shuffled = [...rows].reverse();
  assert.deepEqual(layout(shuffled, G, [ZH_TEXT]).dots, zhOnly.dots);
});

test('圖說的 N° 取自實際畫出的點：最大偏移＝每個點畫出的方位與原值的最大差', () => {
  const byId = [...rows].sort((a, b) => a.id - b.id);
  let max = 0;
  zhOnly.dots.forEach((d, i) => {
    const ang = (Math.atan2(d.x - 50, 50 - d.y) * 180) / Math.PI;
    const diff = Math.abs((((ang - byId[i].bearing) % 360) + 540) % 360 - 180);
    max = Math.max(max, diff);
  });
  assert.ok(Math.abs(max - zhOnly.maxOffsetDeg) < 0.2, `量到 ${max.toFixed(2)}°，layout 寫 ${zhOnly.maxOffsetDeg}°`);
});

test('偏移超過 30° 的同址組改成一點加「×N」（P-02）', () => {
  const many: Tx[] = Array.from({ length: 40 }, (_, i) => ({ id: i, date: '2016-01-01', period: 'halt', dist_m: 300, bearing: 10 }));
  const l = layout(many);
  assert.equal(l.dots.length, 0);
  assert.deepEqual(l.stacks.map((s) => s.n), [40]);
});

test('手機點徑＋間隙到 11px 都不會出現「×N」；12px 起 7 筆那處會合併（外框 47%）', () => {
  const at = (sum: number) => layout(rows, { ...G, dotPx: { desktop: 6, mobile: sum - 1 }, gapPx: 1 }, [ZH_TEXT]);
  assert.equal(at(11).stacks.length, 0);
  assert.deepEqual(at(12).stacks.map((s) => s.n), [7]);
  assert.ok(G.dotPx.mobile + G.gapPx <= 11, '現行的點徑加間隙要在這個上限內');
});

test('HTML 只會拿到 x、y、期別，以及距離環代號 ring（距離環篩選用；只有 500／1000／1250／2500 四個值，不是距離本身）', () => {
  assert.deepEqual(Object.keys(zhOnly.dots[0]).sort(), ['period', 'ring', 'x', 'y']);
  for (const d of zhOnly.dots) assert.ok([500, 1000, 1250, 2500].includes(d.ring), `ring ${d.ring}`);
  for (const st of zhOnly.stacks) assert.ok([500, 1000, 1250, 2500].includes(st.ring));
});

test('距離環篩選：ringOf 取最小的、包得住的環（含下限、不含上限，和表 1 同一條規則）；各環的筆數是累計，距離小於 1.25 km 的 178 筆（spec §1）', () => {
  assert.deepEqual([499, 500, 501, 999, 1000, 1001, 1249, 1250, 1251, 2500].map(ringOf), [500, 1000, 1000, 1000, 1250, 1250, 1250, 2500, 2500, 2500]);
  const s = stats(rows);
  assert.equal(s.within[1250], s.within1250);
  assert.equal(s.within[1250], 178);
  assert.ok(s.within[500] <= s.within[1000] && s.within[1000] <= s.within[1250]);
  // 畫出來的點（含「×N」合併處的每一筆）依 ring 分組，累計起來和統計一致
  const drawn = (max: number) => zhOnly.dots.filter((d) => d.ring <= max).length + zhOnly.stacks.filter((x) => x.ring <= max).reduce((n, x) => n + x.n, 0);
  for (const m of [500, 1000, 1250] as const) assert.equal(drawn(m), s.within[m], `${m} m 以內`);
});
