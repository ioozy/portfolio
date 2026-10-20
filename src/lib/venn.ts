/**
 * 視角篩選的三圓文氏圖（spec 6.4；AD 5.5；G1 K07、G2 R-08）。build 時算好幾何，輸出靜態 SVG；瀏覽器端不算。
 * 契約：純函式，不依賴 Astro；元件（Venn.astro）、integrity（graph.ts）、測試共用。
 *
 * 幾何
 *   - 每個集合畫成圓，面積對應件數（只算精選）；重疊對應真實交集。形狀固定，選取只改深淺（CSS）。
 *   - 件數為 0 的交集不重疊（含三重交集）：兩圓的圓心距 ≥ 半徑和 ＋ 最小間隙，這是硬條件，不是誤差。
 *   - 面積不可能全部精確：例如 Place∩People ＝ 0、而 Story 同時與兩者各交 1 件時，Story 圓不可能被兩個不相交的圓完全蓋住，
 *     一定會有一塊「只屬於 Story」的面積，件數卻是 0。演算法在「零交集不接觸」的前提下，把各區面積與件數的差降到最小，
 *     誤差寫進 build log（[venn]），件數一律用文字標出（面積只是輔助，AD 5.5、R16）。
 *   - 搜尋方式：圓心距的格點搜尋再逐步縮小範圍，沒有亂數，每次 build 結果相同。不用 metaball、d3-contour。
 *
 * 版面（px，原尺寸；SVG 的 width／height 就是這組數字，容器更窄時等比縮小）
 *   - 寬 WIDTH（桌面旁注欄 M 在 1200 寬只有 162.75px，所以 160）。
 *   - 區域裡的數字是「剛好屬於這個組合的作品數」，圓外的集合名稱旁邊是該集合的總件數（和按鈕上的件數一樣）。
 */

export const VENN = {
  /** 圖的寬度 px（M 欄在 1200 寬 162.75px；手機展開後 ≤240px，P-16） */
  width: 160,
  /** 圓與左右邊界的留白 px（集合名稱寬於圓時由 clamp 處理） */
  padX: 4,
  /** 圓外標籤的高度 px（13px 字加上下留白） */
  labelBand: 22,
  /** 零交集的兩圓之間至少留的間隙 px（描邊 1px 之外還要看得出沒有接觸） */
  minGapPx: 4,
  /** 區域標籤（一位數）的半寬、半高 px；區域內切圓半徑小於它就放不下，要拉引線（目前不實作，回報問題） */
  numHalfW: 6,
  numHalfH: 8,
} as const;

export interface VennSetInput {
  id: string;
  /** 該集合的作品數 */
  total: number;
}

/** 輸入：集合與「剛好屬於某個組合」的作品數。key＝集合 id 依 order 排序後用 '+' 連接 */
export interface VennCounts {
  order: string[];
  total: Record<string, number>;
  exact: Record<string, number>;
}

export const comboKey = (ids: string[], order: string[]): string => order.filter((i) => ids.includes(i)).join('+');

/** 從作品的視角清單數出各集合總數與各組合的件數；沒有作品的集合不畫 */
export function countWorks(works: { id?: string; lenses: readonly string[] }[], order: readonly string[]): VennCounts {
  const total: Record<string, number> = {};
  const exact: Record<string, number> = {};
  for (const id of order) total[id] = 0;
  for (const w of works) {
    const ids = order.filter((i) => w.lenses.includes(i));
    if (!ids.length) continue;
    for (const id of ids) total[id]++;
    const k = comboKey(ids, [...order]);
    exact[k] = (exact[k] ?? 0) + 1;
  }
  return { order: order.filter((i) => total[i] > 0), total, exact };
}

/* ───────── 幾何基礎 ───────── */

/** 兩圓交集面積（解析解） */
export function lensArea(r1: number, r2: number, d: number): number {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const c = 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return a + b - c;
}

/** 解出面積為 target 的圓心距（lensArea 對 d 單調遞減，二分法） */
export function distanceForOverlap(r1: number, r2: number, target: number): number {
  const max = r1 + r2;
  const min = Math.abs(r1 - r2);
  if (target <= 0) return max;
  if (target >= Math.PI * Math.min(r1, r2) ** 2 - 1e-9) return min;
  let lo = min, hi = max;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (lensArea(r1, r2, mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

interface C { x: number; y: number; r: number }

/** 三圓共同交集面積（格點取樣；step 越小越準） */
function tripleArea(c: C[], step: number): number {
  const small = c.reduce((a, b) => (b.r < a.r ? b : a));
  let n = 0;
  for (let y = small.y - small.r; y <= small.y + small.r; y += step) {
    for (let x = small.x - small.r; x <= small.x + small.r; x += step) {
      if (c.every((k) => (x - k.x) ** 2 + (y - k.y) ** 2 <= k.r * k.r)) n++;
    }
  }
  return n * step * step;
}

/* ───────── 版面 ───────── */

export interface VennCircle { id: string; cx: number; cy: number; r: number; total: number }
export interface VennRegion {
  /** 組合（集合 id 依 order，用 '+' 連接） */
  key: string;
  ids: string[];
  /** 剛好屬於這個組合的作品數 */
  count: number;
  /** 畫出來的面積，單位：件（和 count 同一把尺） */
  area: number;
  /** 數字的位置（區域內離邊界最遠的點） */
  x: number;
  y: number;
  /** 以數字為中心、能放進區域的最大半徑 px */
  room: number;
}
export interface VennLabel { id: string; text: string; total: number; x: number; y: number; anchor: 'start' | 'middle' | 'end' }

export interface VennLayout {
  width: number;
  height: number;
  circles: VennCircle[];
  regions: VennRegion[];
  /** 集合名稱＋總件數的位置（圓外） */
  labels: VennLabel[];
  /** px² 對應 1 件 */
  pxPerWork: number;
  /** 各區面積與件數的差（單位：件）；零交集的區域一定是 0 */
  errors: { key: string; count: number; area: number; diff: number }[];
}

const EPS = 1e-6;

/** 解出三圓（或一、兩圓）的圓心，單位：件（面積單位，半徑 √(n/π)） */
function solve(counts: VennCounts, gap: number): { ids: string[]; pos: C[] } {
  const ids = counts.order;
  const r = ids.map((i) => Math.sqrt(counts.total[i] / Math.PI));
  const inter = (a: number, b: number) => Object.entries(counts.exact).filter(([k]) => k.split('+').includes(ids[a]) && k.split('+').includes(ids[b])).reduce((s, [, n]) => s + n, 0);

  if (ids.length === 1) return { ids, pos: [{ x: 0, y: 0, r: r[0] }] };
  if (ids.length === 2) {
    const d = inter(0, 1) === 0 ? r[0] + r[1] + gap : distanceForOverlap(r[0], r[1], inter(0, 1));
    return { ids, pos: [{ x: 0, y: 0, r: r[0] }, { x: d, y: 0, r: r[1] }] };
  }

  // 三個集合：用三個圓心距定位（三角形的三邊）。
  //   有共同作品的一對：d 在「幾乎重合」到「幾乎相切」之間搜尋（理想距離只是起點，不是範圍：三圓兩兩相交又不能有共同區時，要比理想距離遠很多）；
  //   沒有共同作品的一對：d ≥ r_i + r_j + gap（硬條件，不接觸）。
  const pairs: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const target = pairs.map(([a, b]) => inter(a, b));
  const lo: number[] = [], hi: number[] = [];
  pairs.forEach(([a, b], k) => {
    const sum = r[a] + r[b];
    if (target[k] === 0) { lo[k] = sum + gap; hi[k] = (sum + gap) * 1.5; }
    else { lo[k] = Math.max(Math.abs(r[a] - r[b]), 1e-3) + EPS; hi[k] = Math.max(lo[k], sum - 0.02 * Math.min(r[a], r[b])); }
  });
  const exactOf = (key: string) => counts.exact[key] ?? 0;
  const keyOf = (idx: number[]) => comboKey(idx.map((i) => ids[i]), ids);
  const targets: Record<string, number> = {
    [keyOf([0, 1, 2])]: exactOf(keyOf([0, 1, 2])),
    [keyOf([0, 1])]: exactOf(keyOf([0, 1])), [keyOf([0, 2])]: exactOf(keyOf([0, 2])), [keyOf([1, 2])]: exactOf(keyOf([1, 2])),
    [keyOf([0])]: exactOf(keyOf([0])), [keyOf([1])]: exactOf(keyOf([1])), [keyOf([2])]: exactOf(keyOf([2])),
  };

  const place = (d: number[]): C[] | undefined => {
    const [d01, d02, d12] = d;
    if (d01 < EPS) return undefined;
    // 三角不等式
    if (d01 + d02 < d12 || d01 + d12 < d02 || d02 + d12 < d01) return undefined;
    const x = (d01 * d01 + d02 * d02 - d12 * d12) / (2 * d01);
    const y = Math.sqrt(Math.max(0, d02 * d02 - x * x));
    return [{ x: 0, y: 0, r: r[0] }, { x: d01, y: 0, r: r[1] }, { x, y, r: r[2] }];
  };

  /** 各區面積（單位：件）與損失；損失 ＝ 各區（面積 − 件數）² ，零件數的交集區另外加重 */
  const regionAreas = (c: C[], step: number) => {
    const L01 = lensArea(r[0], r[1], Math.hypot(c[0].x - c[1].x, c[0].y - c[1].y));
    const L02 = lensArea(r[0], r[2], Math.hypot(c[0].x - c[2].x, c[0].y - c[2].y));
    const L12 = lensArea(r[1], r[2], Math.hypot(c[1].x - c[2].x, c[1].y - c[2].y));
    const T = L01 > 0 && L02 > 0 && L12 > 0 ? tripleArea(c, step) : 0;
    const A = r.map((x) => Math.PI * x * x);
    return {
      [keyOf([0, 1, 2])]: T,
      [keyOf([0, 1])]: L01 - T, [keyOf([0, 2])]: L02 - T, [keyOf([1, 2])]: L12 - T,
      [keyOf([0])]: A[0] - L01 - L02 + T, [keyOf([1])]: A[1] - L01 - L12 + T, [keyOf([2])]: A[2] - L02 - L12 + T,
    } as Record<string, number>;
  };
  const step = Math.min(...r) / 8;
  const loss = (d: number[]): number => {
    const c = place(d);
    if (!c) return Infinity;
    const areas = regionAreas(c, step);
    let s = 0;
    for (const [k, t] of Object.entries(targets)) {
      const w = t === 0 && k.includes("+") ? 1e5 : 1; // 件數為 0 的交集區：面積要壓到 0（硬條件，權重遠大於面積誤差）
      s += w * (areas[k] - t) ** 2;
      if (t > 0) s += 1e4 * Math.max(0, 0.12 * Math.min(t, 1) - areas[k]) ** 2; // 有作品的區域一定要畫得出來（不能為了省面積誤差把它擠成 0）
    }
    return s;
  };

  // 第 1 階段：整個範圍的粗格點（每個距離 10 點），留下最好的 3 個不同的點；第 2 階段：各自以它為中心、逐步縮小範圍（4 次，每次每個距離 8 點）
  const grid = (range: [number, number][], n: number) => range.map(([a, b]) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)));
  const starts: { d: number[]; v: number }[] = [];
  const g0 = grid(lo.map((l, k) => [l, hi[k]] as [number, number]), 10);
  for (const d0 of g0[0]) for (const d1 of g0[1]) for (const d2 of g0[2]) {
    const v = loss([d0, d1, d2]);
    if (Number.isFinite(v)) starts.push({ d: [d0, d1, d2], v });
  }
  // 環狀起點：三圓兩兩只重疊一小塊、沒有共同區（沒有共同作品的一對仍是 d ≥ 半徑和＋間隙）。兩兩相交又不能有共同區的資料（例：三個集合兩兩各有共同作品、沒有任何作品同屬三個）只有這一類配置
  for (const f0 of [0.08, 0.2, 0.4]) for (const f1 of [0.08, 0.2, 0.4]) for (const f2 of [0.08, 0.2, 0.4]) {
    const d = pairs.map(([a, b], k) => (target[k] === 0 ? lo[k] : Math.max(lo[k], r[a] + r[b] - [f0, f1, f2][k] * Math.min(r[a], r[b]))));
    const v = loss(d);
    if (Number.isFinite(v)) starts.push({ d, v });
  }
  if (!starts.length) throw new Error('[venn] 找不到可放置的三圓配置');
  starts.sort((a, b) => a.v - b.v || a.d[0] - b.d[0] || a.d[1] - b.d[1] || a.d[2] - b.d[2]);
  let best = starts[0];
  for (const st of starts.slice(0, 3)) {
    let cur = st;
    let width = lo.map((l, k) => (hi[k] - l) / 9);
    for (let pass = 0; pass < 4; pass++) {
      const range = cur.d.map((c, k) => [Math.max(lo[k], c - 1.5 * width[k]), Math.max(lo[k], Math.min(hi[k] > lo[k] ? hi[k] : Infinity, c + 1.5 * width[k]))] as [number, number]);
      const g = grid(range, 8);
      for (const d0 of g[0]) for (const d1 of g[1]) for (const d2 of g[2]) {
        const v = loss([d0, d1, d2]);
        if (v < cur.v - 1e-12) cur = { d: [d0, d1, d2], v };
      }
      width = range.map(([a, b]) => (b - a) / 7);
    }
    if (cur.v < best.v - 1e-12) best = cur;
  }
  // 收尾：沒有任何作品同屬三個集合時，共同區一定要是 0（硬條件）。格點搜尋停在「幾乎是 0」就停了，這裡把重疊最大的一對往外推（每次 0.4%），直到細格點取樣找不到任何共同點
  const d = best.d.slice();
  if (targets[keyOf([0, 1, 2])] === 0) {
    const fine = Math.min(...r) / 60;
    for (let it = 0; it < 800; it++) {
      const c = place(d);
      if (!c) break;
      const lens = pairs.map(([a, b]) => lensArea(r[a], r[b], Math.hypot(c[a].x - c[b].x, c[a].y - c[b].y)));
      if (!lens.every((x) => x > 0)) break;
      if (tripleArea(c, fine) === 0) { pairs.forEach((_, i) => { if (target[i] > 0) d[i] *= 1.008; }); break; } // 再各推 0.8%：格點取樣找不到的細縫，畫出來時不會剩 1–2px
      let k = -1;
      lens.forEach((x, i) => { if (target[i] > 0 && (k < 0 || x > lens[k])) k = i; });
      if (k < 0) break;
      d[k] *= 1.004;
    }
  }
  const pos = place(d);
  if (!pos) throw new Error('[venn] 找不到可放置的三圓配置');
  return { ids, pos };
}

/** 區域內離所有圓邊界最遠的點（掃描格點，步長 0.5px；同分取先掃到的，所以每次 build 結果相同） */
function pole(circles: VennCircle[], ids: string[], bounds: { x0: number; y0: number; x1: number; y1: number }): { x: number; y: number; room: number } | undefined {
  let best: { x: number; y: number; room: number } | undefined;
  for (let y = bounds.y0; y <= bounds.y1; y += 0.5) {
    for (let x = bounds.x0; x <= bounds.x1; x += 0.5) {
      let m = Infinity;
      for (const c of circles) {
        const d = Math.hypot(x - c.cx, y - c.cy);
        m = Math.min(m, ids.includes(c.id) ? c.r - d : d - c.r);
      }
      if (m > 0 && (!best || m > best.room + 1e-9)) best = { x, y, room: m };
    }
  }
  return best;
}

export function layoutVenn(counts: VennCounts, opts: { width?: number; labelText?: (id: string) => string } = {}): VennLayout {
  const W = opts.width ?? VENN.width;
  if (!counts.order.length) return { width: W, height: 0, circles: [], regions: [], labels: [], pxPerWork: 0, errors: [] };
  const inner = W - 2 * VENN.padX;
  // 零交集的圓對要留 minGapPx 的間隙，間隙以「長度單位」算進求解；比例尺 k（px／單位）又取決於解，所以迭代到收斂（再解 2 次，間隙誤差 <0.25px，已在 minGapPx 之外另加 0.25px）
  let gapUnits = 0;
  let sol = solve(counts, gapUnits);
  const extent = (pos: C[]) => ({
    x0: Math.min(...pos.map((c) => c.x - c.r)), x1: Math.max(...pos.map((c) => c.x + c.r)),
    y0: Math.min(...pos.map((c) => c.y - c.r)), y1: Math.max(...pos.map((c) => c.y + c.r)),
  });
  for (let i = 0; i < 2; i++) {
    const e = extent(sol.pos);
    const k0 = inner / (e.x1 - e.x0);
    gapUnits = (VENN.minGapPx + 0.25) / k0;
    sol = solve(counts, gapUnits);
  }
  const { ids, pos } = sol;
  const { x0: nx0, x1: nx1, y0: ny0, y1: ny1 } = extent(pos);
  const k = inner / (nx1 - nx0);

  // 標籤在圓外：圓心 y 低於整體平均的放上面，其餘放下面
  const meanY = pos.reduce((s, c) => s + c.y, 0) / pos.length;
  const above = pos.map((c) => c.y <= meanY + EPS);
  const anyAbove = above.some(Boolean), anyBelow = above.some((v) => !v);
  const top = anyAbove ? VENN.labelBand : 0;
  const bottom = anyBelow ? VENN.labelBand : 0;
  const H = Math.ceil(top + (ny1 - ny0) * k + bottom);

  const circles: VennCircle[] = ids.map((id, i) => ({
    id,
    cx: VENN.padX + (pos[i].x - nx0) * k,
    cy: top + (pos[i].y - ny0) * k,
    r: pos[i].r * k,
    total: counts.total[id],
  }));
  const pxPerWork = Math.PI * (circles[0].r ** 2) / counts.total[ids[0]];

  // 各區：面積（格點估算，0.5px）與數字位置
  const bounds = { x0: 0, y0: 0, x1: W, y1: H };
  const combos = new Map<string, string[]>();
  const sub = (list: string[]): string[][] => (list.length === 0 ? [[]] : sub(list.slice(1)).flatMap((s) => [s, [list[0], ...s]]));
  for (const s of sub([...ids])) if (s.length) combos.set(comboKey(s, ids), ids.filter((i) => s.includes(i)));
  const areaPx = new Map<string, number>();
  for (let y = bounds.y0 + 0.25; y < bounds.y1; y += 0.5) {
    for (let x = bounds.x0 + 0.25; x < bounds.x1; x += 0.5) {
      const inside = circles.filter((c) => (x - c.cx) ** 2 + (y - c.cy) ** 2 < c.r * c.r).map((c) => c.id);
      if (!inside.length) continue;
      const key = comboKey(inside, ids);
      areaPx.set(key, (areaPx.get(key) ?? 0) + 0.25);
    }
  }
  const regions: VennRegion[] = [];
  const errors: VennLayout['errors'] = [];
  for (const [key, cids] of combos) {
    const count = counts.exact[key] ?? 0;
    const area = (areaPx.get(key) ?? 0) / pxPerWork;
    errors.push({ key, count, area, diff: area - count });
    if (!areaPx.has(key)) continue;
    const p = pole(circles, cids, bounds);
    if (p) regions.push({ key, ids: cids, count, area, x: p.x, y: p.y, room: p.room });
  }

  // 集合名稱＋總件數：圓外，上方的基線在圓頂上 6px，下方的基線在圓底下 16px（13px 字高約 10px）。貼近圖邊時改成靠邊對齊，字不出界
  const labels: VennLabel[] = circles.map((c, i) => {
    const text = opts.labelText ? opts.labelText(c.id) : c.id;
    const w = (text.length + 2) * 7.2; // 概估字寬：13px 的 Instrument Sans，一個字元平均約 7px，加上全形空格與件數
    const anchor: VennLabel['anchor'] = c.cx - w / 2 < 0 ? 'start' : c.cx + w / 2 > W ? 'end' : 'middle';
    return { id: c.id, text, total: c.total, x: anchor === 'start' ? 0 : anchor === 'end' ? W : c.cx, y: above[i] ? c.cy - c.r - 6 : c.cy + c.r + 16, anchor };
  });
  return { width: W, height: H, circles, regions, labels, pxPerWork, errors };
}

/* ───────── 檢查 ───────── */

export interface VennProblem { code: 'E-VENN-01' | 'E-VENN-02' | 'E-VENN-03' | 'E-VENN-04'; message: string }

/**
 * build 時的驗證（spec 6.4、9.4）：
 *   E-VENN-01 件數為 0 的交集不接觸（兩圓之間 ≥ minGapPx；三重交集的共同區為 0）
 *   E-VENN-02 每件作品只落在它所屬的集合：它的組合有一個區域、區域內的數字位置只在該組合的圓裡，不在別的圓裡
 *   E-VENN-03 集合的圓面積對應件數（面積比誤差 ≤ 1%）
 *   E-VENN-04 區域的數字放得進區域（room ≥ 數字的半高）
 */
export function checkVenn(layout: VennLayout, counts: VennCounts, works: { id: string; lenses: readonly string[] }[] = []): VennProblem[] {
  const out: VennProblem[] = [];
  const ids = counts.order;
  const circ = new Map(layout.circles.map((c) => [c.id, c]));
  const inter = (a: string, b: string) => Object.entries(counts.exact).filter(([k]) => k.split('+').includes(a) && k.split('+').includes(b)).reduce((s, [, n]) => s + n, 0);

  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = circ.get(ids[i])!, b = circ.get(ids[j])!;
    const gap = Math.hypot(a.cx - b.cx, a.cy - b.cy) - a.r - b.r;
    if (inter(ids[i], ids[j]) === 0 && gap < VENN.minGapPx - 1e-6)
      out.push({ code: 'E-VENN-01', message: `${ids[i]} 與 ${ids[j]} 沒有共同作品，兩圓卻只隔 ${gap.toFixed(1)}px（要 ≥ ${VENN.minGapPx}px；重疊或接觸會畫出不存在的交集）` });
    if (inter(ids[i], ids[j]) > 0 && gap >= 0)
      out.push({ code: 'E-VENN-01', message: `${ids[i]} 與 ${ids[j]} 有 ${inter(ids[i], ids[j])} 件共同作品，兩圓卻沒有重疊` });
  }
  for (const e of layout.errors) {
    const cids = e.key.split('+');
    if (cids.length >= 2 && e.count === 0 && e.area > 0.0005)
      out.push({ code: 'E-VENN-01', message: `${e.key} 沒有作品，卻畫出面積 ${e.area.toFixed(3)} 件（件數為 0 的組合不能重疊）` });
  }

  const regionByKey = new Map(layout.regions.map((r) => [r.key, r]));
  for (const w of works) {
    const mine = ids.filter((i) => w.lenses.includes(i));
    if (!mine.length) continue;
    const key = comboKey(mine, ids);
    const r = regionByKey.get(key);
    if (!r) { out.push({ code: 'E-VENN-02', message: `作品 ${w.id}（${key}）在圖上沒有對應的區域` }); continue; }
    const inside = layout.circles.filter((c) => Math.hypot(r.x - c.cx, r.y - c.cy) < c.r).map((c) => c.id);
    if (comboKey(inside, ids) !== key) out.push({ code: 'E-VENN-02', message: `作品 ${w.id} 的數字落在 ${inside.join('+') || '圓外'}，應該只在 ${key}` });
  }
  for (const r of layout.regions) {
    if (r.count > 0 && r.room < VENN.numHalfH) out.push({ code: 'E-VENN-04', message: `${r.key} 的區域太小（內切半徑 ${r.room.toFixed(1)}px），放不下數字；調整集合件數或加引線` });
  }
  for (const id of ids) {
    const c = circ.get(id)!;
    const err = Math.abs((Math.PI * c.r * c.r) / layout.pxPerWork / counts.total[id] - 1);
    if (err > 0.01) out.push({ code: 'E-VENN-03', message: `${id} 的圓面積與件數 ${counts.total[id]} 不成比例（誤差 ${(err * 100).toFixed(1)}%）` });
  }
  return out;
}

/** build log：各區的件數、畫出的面積、差；最大誤差 */
export function reportVenn(layout: VennLayout): string[] {
  const rows = layout.errors.map((e) => `${e.key} 件數 ${e.count}、面積 ${e.area.toFixed(2)}（${e.diff >= 0 ? '+' : '−'}${Math.abs(e.diff).toFixed(2)}）`);
  const max = layout.errors.reduce((m, e) => Math.max(m, Math.abs(e.diff)), 0);
  return [...rows, `面積誤差最大 ${max.toFixed(2)} 件；零交集的區域 ${layout.errors.filter((e) => e.key.includes('+') && e.count === 0).every((e) => e.area <= 0.0005) ? '都不重疊' : '有重疊'}`];
}
