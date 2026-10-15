/**
 * 大巨蛋 180 筆交易點圖：資料檢查、幾何、統計（spec §8.2）。
 *
 * 輸入：`src/data/dome/transactions.json` 的 rows，只有 id, date, period, dist_m, bearing。
 * 輸出：每一點的 x、y、期別（HTML 只輸出這三樣，不送出日期與 id）；環與標籤位置；讀數與表 1 的統計。
 * 失敗：
 *   E-DOME-01 筆數不是 180、各期不是 45／63／72、日期不在該期的樣本範圍、數值超出範圍
 *   E-DOME-02 欄位不是剛好 5 個
 * 這兩個錯誤在任何模式都讓 build 失敗，刻意不提供退路開關（docs/maintenance.md）。
 * 處理方式：資料應該永遠不變，用 `git checkout src/data/dome/` 還原。
 */

export const PERIODS = ['plan', 'halt', 'operate'] as const;
export type PeriodId = (typeof PERIODS)[number];

export interface Tx {
  id: number;
  date: string;
  period: PeriodId;
  dist_m: number;
  bearing: number;
}

/** 資料事實（spec §1；docs/data-note.md） */
export const FACTS = {
  total: 180,
  n: { plan: 45, halt: 63, operate: 72 },
  /** 各期實際交易日期的月份範圍（data-note） */
  months: {
    plan: ['2012-08', '2014-09'],
    halt: ['2015-07', '2020-07'],
    operate: ['2020-08', '2025-03'],
  },
  samplingRadius_m: 2500,
} as const;

/** 只允許這 5 個欄位（spec §8.2、CLAUDE.md） */
export const FIELDS = ['bearing', 'date', 'dist_m', 'id', 'period'] as const;

/**
 * 幾何參數（D-A20、D-A21）。座標空間是 0–100，輸出時直接當百分比用：
 * SVG 不設 viewBox、位置寫百分比，所以各寬度的幾何完全相同（spec 8.2「所有斷點用同一套幾何」）；
 * 點徑、字級、線寬寫 px，不隨圖縮放，所以手機上不會小於規格（點 5px、中文 13px）。
 */
export const GEOMETRY = {
  size: 100,
  /** 2.5 km 虛線外框貼齊圖的邊緣；所有標籤都放在外框內，手機出血時不會被裁掉 */
  radius2500: 50,
  /** 錯開間距以最擠的手機版為準：375px 寬時點徑 5px＋1px（spec 8.2、AD 5.9），換成百分比 */
  step: ((5 + 1) / 375) * 100,
  /** 標籤估算用的最窄寬度（px）與字級（AD 6.1：13px） */
  narrowPx: 375,
  labelPx: 13,
  ringStep_m: 500, //    實線環間距（spec 8.2：0.5 km 一圈）
  collapseDeg: 30, //    偏移超過這個角度就改成一點加「×N」（spec 8.2、P-02）
  sectors: 8, //         環標籤的方位：以 8 個 45° 扇區計，取樣本最少者（spec 8.2：目前東南 7 筆）
  /** 引線長＝3 個錯開間距：同址最多 7 筆，錯開後半寬是 3 個間距，標籤才會離開點群 */
  leaderSteps: 3,
} as const;

export type Geometry = typeof GEOMETRY;

export class DomeError extends Error {
  code: 'E-DOME-01' | 'E-DOME-02';
  constructor(code: 'E-DOME-01' | 'E-DOME-02', message: string) {
    super(`[${code}] ${message}（src/data/dome/transactions.json）`);
    this.code = code;
    this.name = 'DomeError';
  }
}

const isPeriod = (p: unknown): p is PeriodId => PERIODS.includes(p as PeriodId);

/** 檢查原始資料；不符就 throw DomeError。回傳型別正確的 rows */
export function validate(raw: unknown[]): Tx[] {
  raw.forEach((r, i) => {
    const keys = r && typeof r === 'object' ? Object.keys(r).sort() : [];
    if (keys.join() !== FIELDS.join()) {
      throw new DomeError('E-DOME-02', `第 ${i + 1} 筆的欄位是 [${keys.join(', ')}]，只允許 [${FIELDS.join(', ')}]`);
    }
  });
  const rows = raw as Tx[];
  if (rows.length !== FACTS.total) {
    throw new DomeError('E-DOME-01', `總數 ${rows.length} 筆，應為 ${FACTS.total} 筆`);
  }
  for (const p of PERIODS) {
    const n = rows.filter((r) => r.period === p).length;
    if (n !== FACTS.n[p]) throw new DomeError('E-DOME-01', `${p} 有 ${n} 筆，應為 ${FACTS.n[p]} 筆`);
  }
  for (const r of rows) {
    if (!isPeriod(r.period)) throw new DomeError('E-DOME-01', `id ${r.id} 的 period「${r.period}」不在 ${PERIODS.join('／')}`);
    const m = r.date.slice(0, 7);
    const [lo, hi] = FACTS.months[r.period];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date) || m < lo || m > hi) {
      throw new DomeError('E-DOME-01', `id ${r.id} 的日期 ${r.date} 不在 ${r.period} 的樣本範圍 ${lo}～${hi}`);
    }
    if (!(r.dist_m > 0 && r.dist_m <= FACTS.samplingRadius_m)) {
      throw new DomeError('E-DOME-01', `id ${r.id} 的距離 ${r.dist_m} m 超出 0～${FACTS.samplingRadius_m} m`);
    }
    if (!(r.bearing >= 0 && r.bearing < 360)) {
      throw new DomeError('E-DOME-01', `id ${r.id} 的方位 ${r.bearing} 不在 0～360`);
    }
  }
  return rows;
}

/* ───────── 幾何 ───────── */

export interface Dot {
  x: number;
  y: number;
  period: PeriodId;
}

/** 偏移超過 collapseDeg 的同址組：畫成一個點加「×N」 */
export interface Stack {
  x: number;
  y: number;
  n: number;
  periods: PeriodId[];
}

export interface Ring {
  r: number;
  m: number;
  dashed: boolean;
}

export type Anchor = 'start' | 'middle' | 'end';

export interface Label {
  x: number;
  y: number;
  anchor: Anchor;
  /** 基線相對 y 的位移（em） */
  dy: number;
}

export interface Extreme {
  kind: 'nearest' | 'farthest';
  dist_m: number;
  x: number;
  y: number;
  /** 引線終點與標籤 */
  label: Label;
}

/** 估算標籤寬度用的文字（中文 1em、拉丁 0.55em，TS 4.2 的估法） */
export interface LabelText {
  center: string;
  nearest: (m: number) => string;
  farthest: (m: number) => string;
  ring: (m: number) => string;
}

export interface Layout {
  size: number;
  center: number;
  dots: Dot[];
  stacks: Stack[];
  rings: (Ring & { label?: Label })[];
  /** 抽樣範圍（虛線環）標籤：放在最靠近環標籤方位的那個角 */
  samplingLabel: { x: number; y: number; anchor: Anchor; top: boolean };
  /** 環標籤所在的方位角（度），以及該扇區的筆數 */
  labelBearing: number;
  labelSectorN: number;
  extremes: Extreme[];
  /** 同址錯開後的最大方位偏移（度），寫進圖說（spec 8.2 圖說第 4 點） */
  maxOffsetDeg: number;
  /** 有 2 筆以上的同址處數 */
  sharedSites: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** 方位等距：圓心在中央，北在上，方位角順時針（spec 8.2） */
function polar(c: number, r: number, bearing: number): [number, number] {
  return [c + r * Math.sin(rad(bearing)), c - r * Math.cos(rad(bearing))];
}

const byDateThenId = (a: Tx, b: Tx) => a.date.localeCompare(b.date) || a.id - b.id;

export function sectorCounts(rows: Tx[], sectors: number = GEOMETRY.sectors): number[] {
  const width = 360 / sectors;
  const counts = new Array<number>(sectors).fill(0);
  for (const r of rows) counts[Math.floor(((r.bearing + width / 2) % 360) / width)]++;
  return counts;
}

const ZH_TEXT: LabelText = {
  center: '大巨蛋',
  nearest: (m) => `最近 ${m.toLocaleString('en-US')} m`,
  farthest: (m) => `最遠 ${m.toLocaleString('en-US')} m`,
  ring: (m) => `${m / 1000} km`,
};

const emWidth = (s: string) => [...s].reduce((w, ch) => w + (/[\u2E80-\uFFEF]/.test(ch) ? 1 : 0.55), 0);

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 標籤在 0–100 座標裡的外框（以最窄寬度估算，最保守） */
function boxOf(l: Label, text: string, g: Geometry): Box {
  const px = (100 / g.narrowPx) * g.labelPx;
  const w = emWidth(text) * px;
  const x0 = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - w : l.x - w / 2;
  const base = l.y + l.dy * px;
  return { x0, x1: x0 + w, y0: base - 0.8 * px, y1: base + 0.2 * px };
}
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const inside = (b: Box, size: number) => b.x0 >= 0 && b.y0 >= 0 && b.x1 <= size && b.y1 <= size;

/** 依方位決定標籤朝哪一側展開：往右的方位 start、往左 end、正上下 middle */
function anchorFor(bearing: number): Anchor {
  const s = Math.sin(rad(bearing));
  return s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle';
}

export function layout(rows: Tx[], g: Geometry = GEOMETRY, text: LabelText = ZH_TEXT): Layout {
  const c = g.size / 2;
  const scale = g.radius2500 / FACTS.samplingRadius_m;

  // 同址：距離與方位完全相同（同一門牌區間的地理編碼結果）
  const groups = new Map<string, Tx[]>();
  for (const r of rows) {
    const k = `${r.dist_m}|${r.bearing}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }

  const dots: Dot[] = [];
  const stacks: Stack[] = [];
  const at = new Map<number, [number, number]>(); // id → 畫出來的位置（只在 build 內部用，不輸出）
  let maxOffsetDeg = 0;

  for (const grp of groups.values()) {
    grp.sort(byDateThenId);
    const r = grp[0].dist_m * scale;
    // 沿同一距離環錯開：弧長間距＝step，以真實方位為中心；距離保持原值（spec 8.2、P-02）
    const stepDeg = deg(g.step / r);
    const halfSpan = ((grp.length - 1) / 2) * stepDeg;
    if (grp.length > 1 && halfSpan > g.collapseDeg) {
      const [x, y] = polar(c, r, grp[0].bearing);
      stacks.push({ x: round2(x), y: round2(y), n: grp.length, periods: [...new Set(grp.map((t) => t.period))] });
      for (const t of grp) at.set(t.id, [x, y]);
      continue;
    }
    maxOffsetDeg = Math.max(maxOffsetDeg, halfSpan);
    grp.forEach((t, i) => {
      const [x, y] = polar(c, r, t.bearing + (i - (grp.length - 1) / 2) * stepDeg);
      at.set(t.id, [x, y]);
      dots.push({ x: round2(x), y: round2(y), period: t.period });
    });
  }

  const counts = sectorCounts(rows, g.sectors);
  const min = Math.min(...counts);
  const labelBearing = (counts.indexOf(min) * 360) / g.sectors;

  // 環標籤：在樣本最少的方位，緊貼各環的內側（spec 8.2）
  const px = (100 / g.narrowPx) * g.labelPx;
  const ringAnchor: Anchor = Math.sin(rad(labelBearing)) >= 0 ? 'end' : 'start';
  const rings: Layout['rings'] = [];
  const placed: Box[] = [];
  for (let m = g.ringStep_m; m < FACTS.samplingRadius_m; m += g.ringStep_m) {
    const [x, y] = polar(c, m * scale, labelBearing);
    const label: Label = { x: round2(x + (ringAnchor === 'end' ? -0.25 : 0.25) * px), y: round2(y), anchor: ringAnchor, dy: -0.3 };
    placed.push(boxOf(label, text.ring(m), g));
    rings.push({ r: round2(m * scale), m, dashed: false, label });
  }
  rings.push({ r: round2(FACTS.samplingRadius_m * scale), m: FACTS.samplingRadius_m, dashed: true });

  // 抽樣範圍標籤：放在最靠近環標籤方位的那個角（外框外、畫布內，那裡沒有點）
  const right = Math.sin(rad(labelBearing)) >= 0;
  const bottom = -Math.cos(rad(labelBearing)) >= 0;
  const samplingLabel = { x: right ? g.size : 0, y: bottom ? g.size : 0, anchor: (right ? 'end' : 'start') as Anchor, top: !bottom };

  // 圓心標籤：在方形右側
  const centerLabel: Label = { x: c, y: c, anchor: 'start', dy: 0.35 };
  placed.push(boxOf(centerLabel, text.center, g));

  // 極值：8 個方位 × 2 種引線長裡，挑標籤壓到最少點、不出界、不壓到其他標籤的那個（build 時算出）
  const dotBoxes = dots.map((d) => ({ x0: d.x - 0.8, x1: d.x + 0.8, y0: d.y - 0.8, y1: d.y + 0.8 }));
  const nearest = rows.reduce((a, b) => (b.dist_m < a.dist_m ? b : a));
  const farthest = rows.reduce((a, b) => (b.dist_m > a.dist_m ? b : a));
  const extremes: Extreme[] = (
    [
      ['nearest', nearest, text.nearest(nearest.dist_m)],
      ['farthest', farthest, text.farthest(farthest.dist_m)],
    ] as const
  ).map(([kind, t, label]) => {
    const [x, y] = at.get(t.id)!;
    let best: { score: number; l: Label } | undefined;
    for (let k = 0; k < 16; k++) {
      const b = (k % 8) * 45; // 8 個方位；後 8 個用兩倍長的引線
      const len = g.leaderSteps * g.step * (k < 8 ? 1 : 2);
      const lx = x + len * Math.sin(rad(b));
      const ly = y - len * Math.cos(rad(b));
      const anchor = anchorFor(b);
      const dy = anchor !== 'middle' ? 0.35 : -Math.cos(rad(b)) > 0 ? 1 : -0.3;
      const l: Label = { x: round2(lx), y: round2(ly), anchor, dy };
      const box = boxOf(l, label, g);
      const score =
        dotBoxes.filter((d) => overlap(d, box)).length + (inside(box, g.size) ? 0 : 1000) + placed.filter((p) => overlap(p, box)).length * 100 + k * 0.01;
      if (!best || score < best.score) best = { score, l };
    }
    placed.push(boxOf(best!.l, label, g));
    return { kind, dist_m: t.dist_m, x: round2(x), y: round2(y), label: best!.l };
  });

  return {
    size: g.size,
    center: c,
    dots,
    stacks,
    rings,
    samplingLabel,
    labelBearing,
    labelSectorN: min,
    extremes,
    maxOffsetDeg: Math.round(maxOffsetDeg * 10) / 10,
    sharedSites: [...groups.values()].filter((v) => v.length > 1).length,
  };
}

/* ───────── 統計（讀數、表 1、文字摘要） ───────── */

export interface PeriodStats {
  id: PeriodId;
  n: number;
  medianDist_m: number;
  /** 依樣本日期（spec 8.2）：YYYY-MM */
  firstMonth: string;
  lastMonth: string;
}

export interface Band {
  from_m: number;
  to_m: number;
  n: Record<PeriodId, number>;
}

export interface Stats {
  total: number;
  periods: PeriodStats[];
  minDist_m: number;
  maxDist_m: number;
  /** 1.25 km 內的筆數（spec §1：178 筆） */
  within1250: number;
  /** 表 1：距離帶 × 時期（AD 5.9）；區間是 [from, to)，最後一帶含 2.5 km */
  bands: Band[];
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

export function stats(rows: Tx[]): Stats {
  const periods = PERIODS.map((id): PeriodStats => {
    const ps = rows.filter((r) => r.period === id);
    const dates = ps.map((r) => r.date).sort();
    return {
      id,
      n: ps.length,
      medianDist_m: median(ps.map((r) => r.dist_m)),
      firstMonth: dates[0].slice(0, 7),
      lastMonth: dates[dates.length - 1].slice(0, 7),
    };
  });
  const bands: Band[] = [];
  for (let from = 0; from < FACTS.samplingRadius_m; from += 500) {
    const to = from + 500;
    const inBand = (d: number) => d >= from && (to === FACTS.samplingRadius_m ? d <= to : d < to);
    bands.push({
      from_m: from,
      to_m: to,
      n: Object.fromEntries(PERIODS.map((p) => [p, rows.filter((r) => r.period === p && inBand(r.dist_m)).length])) as Record<PeriodId, number>,
    });
  }
  const d = rows.map((r) => r.dist_m);
  return {
    total: rows.length,
    periods,
    minDist_m: Math.min(...d),
    maxDist_m: Math.max(...d),
    within1250: d.filter((x) => x <= 1250).length,
    bands,
  };
}
