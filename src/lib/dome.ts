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
 * 幾何參數。單位是 SVG 使用者單位，桌面版 1 單位＝1px。
 * 標「暫用」的值規格沒有寫，見 docs/pending.md，決定後只改這裡。
 */
export const GEOMETRY = {
  size: 560, //            畫布邊長（AD 5.9：桌面 560×560）
  radius2500: 280, //      2.5 km 虛線外框的半徑。暫用：貼齊畫布邊緣（Q-08）
  dot: 6, //               點徑（spec 8.2、AD 5.9：桌面 6px）
  gap: 1, //               同址錯開時，相鄰兩點中心距＝點徑＋1（AD 5.9）
  ringStep_m: 500, //      實線環間距（spec 8.2：0.5 km 一圈）
  collapseDeg: 30, //      偏移超過這個角度就改成一點加「×N」（spec 8.2、P-02）
  sectors: 8, //           環標籤的方位：以 8 個 45° 扇區計，取樣本最少者（spec 8.2：目前東南 7 筆）
  centerMark: 6, //        圓心空心方形邊長。暫用：沿用 AD 5.9 圓心記號的 6px，形狀依 spec 改方形（Q-09）
  northTick: 8, //         北方刻度長度。暫用（Q-09）
  leader: 24, //           最近、最遠兩點的引線長度。暫用（Q-09）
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

export interface Extreme {
  kind: 'nearest' | 'farthest';
  dist_m: number;
  x: number;
  y: number;
  /** 引線終點 */
  lx: number;
  ly: number;
}

export interface Layout {
  size: number;
  center: number;
  dots: Dot[];
  stacks: Stack[];
  rings: Ring[];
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
const round1 = (v: number) => Math.round(v * 10) / 10;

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

export function layout(rows: Tx[], g: Geometry = GEOMETRY): Layout {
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
    // 沿同一距離環錯開：弧長間距＝點徑＋gap，以真實方位為中心；距離保持原值（spec 8.2、P-02）
    const stepDeg = deg((g.dot + g.gap) / r);
    const halfSpan = ((grp.length - 1) / 2) * stepDeg;
    if (grp.length > 1 && halfSpan > g.collapseDeg) {
      const [x, y] = polar(c, r, grp[0].bearing);
      stacks.push({ x: round1(x), y: round1(y), n: grp.length, periods: [...new Set(grp.map((t) => t.period))] });
      for (const t of grp) at.set(t.id, [x, y]);
      continue;
    }
    maxOffsetDeg = Math.max(maxOffsetDeg, halfSpan);
    grp.forEach((t, i) => {
      const [x, y] = polar(c, r, t.bearing + (i - (grp.length - 1) / 2) * stepDeg);
      at.set(t.id, [x, y]);
      dots.push({ x: round1(x), y: round1(y), period: t.period });
    });
  }

  const rings: Ring[] = [];
  for (let m = g.ringStep_m; m < FACTS.samplingRadius_m; m += g.ringStep_m) rings.push({ r: round1(m * scale), m, dashed: false });
  rings.push({ r: round1(FACTS.samplingRadius_m * scale), m: FACTS.samplingRadius_m, dashed: true });

  const counts = sectorCounts(rows, g.sectors);
  const min = Math.min(...counts);
  const sector = counts.indexOf(min);

  const nearest = rows.reduce((a, b) => (b.dist_m < a.dist_m ? b : a));
  const farthest = rows.reduce((a, b) => (b.dist_m > a.dist_m ? b : a));
  const extremes: Extreme[] = (
    [
      ['nearest', nearest],
      ['farthest', farthest],
    ] as const
  ).map(([kind, t]) => {
    const [x, y] = at.get(t.id)!;
    const [lx, ly] = polar(c, t.dist_m * scale + g.leader, t.bearing);
    return { kind, dist_m: t.dist_m, x: round1(x), y: round1(y), lx: round1(lx), ly: round1(ly) };
  });

  return {
    size: g.size,
    center: c,
    dots,
    stacks,
    rings,
    labelBearing: (sector * 360) / g.sectors,
    labelSectorN: min,
    extremes,
    maxOffsetDeg: Math.round(maxOffsetDeg * 10) / 10,
    sharedSites: [...groups.values()].filter((v) => v.length > 1).length,
  };
}

/** 依方位與半徑求座標（給元件放標籤用） */
export function pointAt(l: Pick<Layout, 'center'>, r: number, bearing: number): { x: number; y: number } {
  const [x, y] = polar(l.center, r, bearing);
  return { x: round1(x), y: round1(y) };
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
