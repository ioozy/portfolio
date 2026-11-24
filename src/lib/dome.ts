/**
 * 大巨蛋 180 筆交易點圖：資料檢查、幾何、標籤放置、統計（spec §8.2）。
 *
 * 輸入：`src/data/dome/transactions.json` 的 rows，只有 id, date, period, dist_m, bearing。
 * 輸出：每一點的 x、y、期別（HTML 只輸出這三樣，不送出日期與 id）；環與標籤位置；讀數與表 1 的統計。
 * 失敗：
 *   E-DOME-01 筆數不是 180、各期不是 45／63／72、日期不在該期的樣本範圍、數值超出範圍
 *   E-DOME-02 欄位不是剛好 5 個
 *   E-DOME-03 標籤放不下（壓到點、出界、互壓、離虛線太近）或鬆開後仍有重疊（strict：預覽警告，正式版擋下）
 * E-DOME-01、02 在任何模式都讓 build 失敗，刻意不提供退路開關（docs/maintenance.md）。
 * 處理方式：資料應該永遠不變，用 `git checkout src/data/dome/` 還原。
 *
 * 壓點、出界、互壓的計算只有這個檔案的一套（measure／boxAt／circleHitsBox）：layout() 用它挑位置，
 * inspect() 用同一組函式在各種圖寬重新檢查，tests/dome.test.ts 只呼叫它們，不另外算（R-04）。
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
 * 字框假設（AD 40-G2 R-04 第 5 點；TS 4.2 的估法）：標籤的碰撞框從字串估出來，不量實際字型。
 * 漢字與全形標點寬 1em；拉丁字母、數字、空格一律 0.6em（大寫比 0.55 寬，取保守值）；
 * 高度從基線往上 0.8em、往下 0.2em；碰撞框四周各加 padPx。tests/dome.test.ts 把這些數字釘住，改了就要同時改測試與決策紀錄。
 */
export const LABEL_BOX = { cjkEm: 1, latinEm: 0.6, ascentEm: 0.8, descentEm: 0.2, padPx: 2 } as const;

/**
 * 幾何參數（Q-08、Q-09、R-04）。座標空間是 0–100，輸出時直接當百分比用：
 * SVG 不設 viewBox、位置寫百分比，所以各寬度的幾何完全相同（spec 8.2「所有斷點用同一套幾何」）；
 * 點徑、字級、線寬寫 px，不隨圖縮放。位置在最窄的支援寬度 minPlotPx 算一次，驗收在每一個圖寬再檢查一次（inspect）。
 * 和 tokens.css 同名的值由 tests/tokens-sync.test.ts 核對；其餘是計算參數。
 */
export const GEOMETRY = {
  size: 100,
  /** 最窄的支援寬度（TS 7：320px 不出現水平捲動） */
  minPlotPx: 320,
  /** --dot-d、--dot-d-m：點的外徑（墨色外緣），平板與桌面／手機（AD 5.9） */
  dotPx: { desktop: 6, mobile: 5 },
  /** --dot-gap：同址錯開後，相鄰兩點外緣之間的間隙 */
  gapPx: 1,
  /** --dot-halo：實心點的紙色描邊（paint-order: stroke，畫在填色下面，不算進點徑） */
  haloPx: 1,
  /** --rule：空心點與各環的描邊 */
  strokePx: 1,
  /** --plot-frame：2.5 km 外框的半徑（佔圖寬的 %） */
  radius2500: 47,
  /** --fs-label：圖內標籤字級 */
  labelPx: 13,
  /** --plot-w-m、--plot-w-t、--plot-cols：各寬度的圖寬（見 plotWidth） */
  plot: { mobileMax: 375, tablet: 520, cols: 5 },
  /** 抽樣範圍標籤和虛線外框至少留的距離（px，標籤字框不含 padPx） */
  clearancePx: 2,
  /** 任何標籤離圖邊至少這麼遠（px） */
  edgePx: 6,
  /** 抽樣範圍標籤的引線起點和第一行字框右上角（右下角候選是左上角）之間的距離（px，水平、垂直各這麼遠） */
  leaderGapPx: 2,
  /** 引線起點離它所指的東西（抽樣範圍標籤的字框、極值標籤指向的點的外緣）最多這麼遠（px，F-3）：所有圖寬都要成立 */
  leaderStartMaxPx: 4,
  /** 極值標籤的引線起點離點的外緣多遠（px；AD 60 第 2 點：2px）。從手機點徑量，桌面點大 0.5px，所以桌面是 1.5px */
  pointLeaderGapPx: 2,
  ringStep_m: 500, //    實線環間距（spec 8.2：0.5 km 一圈）
  collapseDeg: 30, //    偏移超過這個角度就改成一點加「×N」（spec 8.2、P-02）
  sectors: 8, //         環標籤的方位：以 8 個 45° 扇區計，取樣本最少者（spec 8.2、K05）
  /** 環標籤方位：從扇區中心起，每 searchDeg 往兩側找，取第一個所有環標籤都壓 0 點的方位 */
  searchDeg: 1,
  /** 極值引線長＝錯開間距的 from–to 倍（AD 5.9：16 方位 × 3–12 個間距，取最短的無碰撞解）；放不下時第二層：32 方位 × 到 fallbackTo 個間距 */
  leaderSteps: { from: 3, to: 12, fallbackTo: 20 },
  /** 抽樣範圍標籤的引線指向的空帶中點：2.2 km、225°（1.9 km 以外沒有樣本，AD R-04） */
  samplingAim: { m: 2200, bearing: 225 },
  /** D-T27：鬆開後任兩點中心距至少是手機點徑的一半（px，在 minPlotPx 量） */
  relaxMinPx: 2.5,
  /** D-T27：鬆開本身每點最多移動這個角度（測試用；實際由 build 算出） */
  relaxMaxDeg: 5,
};

/** 錯開間距（%）：手機點徑＋間隙，在最窄寬度換成百分比 */
export const stepOf = (g: { dotPx: { mobile: number }; gapPx: number; minPlotPx: number }) => ((g.dotPx.mobile + g.gapPx) / g.minPlotPx) * 100;

export type Geometry = typeof GEOMETRY;

/** 點的外徑（px）：圖寬 ≤ 手機上限（出血的手機圖）用手機點徑，其餘用桌面點徑 */
export const dotDiameterAt = (g: Geometry, plotW: number): number => (plotW <= g.plot.mobileMax ? g.dotPx.mobile : g.dotPx.desktop);

/**
 * 點的半徑公式，全站只有這一組（Q-09、R-04）：點徑 D＝墨色外緣。
 * 空心（底層）：r＝(D − 描邊)／2，描邊 strokePx，外緣剛好是 D；
 * 實心（上層）：r＝D／2，填色直徑＝D，紙色描邊 haloPx 用 paint-order: stroke 畫在填色下面，只露出外側、不算進點徑。
 * SVG 的 r 屬性寫手機值，≥768 用 CSS r 放大（不支援 CSS r 的瀏覽器退回較小的手機尺寸，點不會相碰）；og 圖用桌面值寫進屬性。
 */
export function dotRadii(g: Geometry, size: 'mobile' | 'desktop') {
  const D = g.dotPx[size];
  return { D, base: (D - g.strokePx) / 2, top: D / 2 };
}

/**
 * 圖寬（px）：手機＝視窗寬，不超過 plot.mobileMax（出血到兩側外邊距，不用 100vw）；平板 plot.tablet；
 * 桌面＝cols 欄寬（12 欄網格：版心＝min(視窗 − 2 × 外邊距, 1300)，外邊距 clamp(24, 4vw, 72)，欄間 25.5）。
 * tests/tokens-sync.test.ts 核對這些數字和 tokens.css 一致；G3 在瀏覽器量實際圖寬。
 */
export function plotWidth(g: Geometry, viewport: number): number {
  if (viewport < 768) return Math.min(viewport, g.plot.mobileMax);
  if (viewport < 1200) return g.plot.tablet;
  const margin = Math.min(72, Math.max(24, viewport * 0.04));
  const content = Math.min(viewport - 2 * margin, 1300);
  const gutter = 25.5;
  const col = (content - 11 * gutter) / 12;
  return g.plot.cols * col + (g.plot.cols - 1) * gutter;
}

/** 驗收用的視窗寬：最窄、常見手機、平板、桌面最窄與最寬（R-04：320、375、768、1440；1200 是 5 欄最窄、1920 版心封頂） */
export const CHECK_VIEWPORTS = [320, 360, 375, 414, 768, 1024, 1200, 1440, 1920] as const;
export const checkPlotWidths = (g: Geometry = GEOMETRY): number[] => [...new Set(CHECK_VIEWPORTS.map((v) => Math.round(plotWidth(g, v) * 100) / 100))];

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

/**
 * 距離環篩選（視覺方向定案：點圖視窗的 0.5／1／1.25 km 按鈕）：每個點屬於「最小的、包得住它的環」。
 * 輸出只有環的代號（500／1000／1250／2500＝環外），不送出距離本身（spec §8.2：HTML 只輸出位置與期別）。
 */
export const RING_STEPS = [500, 1000, 1250] as const;
export type RingId = (typeof RING_STEPS)[number] | 2500;
/**
 * 距離環與表 1 的計數規則（審查 HM#6，PM 決定）：含下限、不含上限。距離剛好 1,000 m 的 3 筆在「1–1.5 km」帶，也不算在「小於 1 km」的環裡，
 * 所以圖 1 的狀態列（小於 1 km：93 筆）和表 1 前兩個距離帶的合計（93 筆）一致。
 */
export const inRing = (dist_m: number, ring_m: number): boolean => dist_m < ring_m;
export const ringOf = (dist_m: number): RingId => RING_STEPS.find((m) => inRing(dist_m, m)) ?? 2500;

export interface Dot {
  x: number;
  y: number;
  period: PeriodId;
  /** 最小的、包得住這個點的距離環（m） */
  ring: RingId;
}

/** 偏移超過 collapseDeg 的同址組：畫成一個點加「×N」 */
export interface Stack {
  x: number;
  y: number;
  n: number;
  periods: PeriodId[];
  ring: RingId;
}

export interface Ring {
  r: number;
  m: number;
  dashed: boolean;
}

export type Anchor = 'start' | 'middle' | 'end';

/**
 * 標籤：錨點 (x, y) 是圖寬的 %（在 minPlotPx 算一次，各寬度共用）；dx、dy 是錨點到文字起點／基線的位移，單位 em（＝固定的 px，不隨圖縮放）。
 * 字框的上下左右由 anchor 與 dx、dy 決定（見 boxAt）。
 */
export interface Label {
  x: number;
  y: number;
  anchor: Anchor;
  dx: number;
  dy: number;
}

/**
 * 線段，座標是圖寬的 %。起點可以再加固定的 px 位移（x1Px、y1Px）：起點 ＝ (x1% × W + x1Px, y1% × W + y1Px)。
 * 起點跟著字塊的引線用它（F-3）：字塊從圖角往內量固定的 px，起點也從同一個圖角往內量同樣的 px，圖越寬兩者的距離不變；
 * 終點仍是 % （指向 2.2 km 的空帶，隨圖縮放）。SVG 的 line 屬性可以各自用不同的單位，起點的 % 錨點用巢狀 svg 表示（見 DomeSvg）。
 */
export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x1Px?: number;
  y1Px?: number;
}

export interface Extreme {
  kind: 'nearest' | 'farthest';
  dist_m: number;
  x: number;
  y: number;
  label: Label;
  /** 從離點的外緣 pointLeaderGapPx 處到標籤錨點的引線 */
  leader: Required<Seg>;
}

/** 標籤的一行（單行標籤只有一行；抽樣範圍有 3 行）和它的估算寬度（em，中英取較寬者） */
export interface Part {
  label: Label;
  wEm: number;
}

/** 放好的標籤，inspect() 逐個、逐圖寬檢查 */
export interface Placed {
  name: string;
  parts: Part[];
  leader?: Seg;
}

/** 估算標籤寬度用的文字（中文 1em、拉丁 0.6em，LABEL_BOX）。中英各一份，取較寬者，兩種語言共用同一套位置 */
export interface LabelText {
  center: string;
  nearest: (m: number) => string;
  farthest: (m: number) => string;
  ring: (m: number) => string;
  /** 抽樣範圍標籤，一個元素一行（由上到下：最短的在最上面，角落的三角形下面比較寬） */
  sampling: string[];
}

export interface Inspection {
  /** 圖寬 → 標籤名 → 壓到幾個點 */
  hits: Record<string, Record<string, number>>;
  /** 引線壓到幾個點（不含它指向的那一點） */
  leaderHits: Record<string, Record<string, number>>;
  /** 抽樣範圍標籤各行離虛線外框的最近距離（px，字框不含 padPx），取各行最小值 */
  samplingClearance: Record<string, number>;
  /** 圖寬 → 標籤名 → 引線起點離它所指的東西多遠（px）：抽樣範圍是離字框，極值是離點的外緣（F-3） */
  leaderStartGap: Record<string, Record<string, number>>;
  problems: string[];
}

export interface Layout {
  size: number;
  center: number;
  dots: Dot[];
  stacks: Stack[];
  rings: (Ring & { label?: Label })[];
  /** 圓心標籤 */
  centerLabel: Label;
  /** 抽樣範圍標籤：左下角三行加一條引線，指向 1.9–2.5 km 的空帶 */
  sampling: { lines: Label[]; leader: Required<Seg> };
  /** 環標籤所在的方位角（度），以及所在扇區的筆數 */
  labelBearing: number;
  labelSectorN: number;
  extremes: Extreme[];
  /** 所有標籤（給 inspect 與測試） */
  placed: Placed[];
  /** 同址錯開加鬆開之後的最大方位偏移（度），寫進圖說（spec 8.2 圖說第 4 點）；由實際畫出的點算出 */
  maxOffsetDeg: number;
  /** 鬆開（D-T27）本身的最大方位偏移（度） */
  relaxMaxDeg: number;
  /** 方位被改動的點數（同址錯開或鬆開），寫進圖說 */
  movedCount: number;
  /** 有 2 筆以上的同址處數 */
  sharedSites: number;
  /** 每個圖寬、每個標籤壓到的點數（build log 印出；問題另外列在 problems） */
  hits: Inspection['hits'];
  /** 標籤放不下的問題（壓到點、出界、互壓、離虛線太近、鬆開沒收斂）；integrity 以 E-DOME-03 回報 */
  problems: string[];
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const round2 = (v: number) => Math.round(v * 100) / 100;
/** 角度差，落在 (−180, 180] */
const angDiff = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

/** 方位等距：圓心在中央，北在上，方位角順時針（spec 8.2） */
function polar(c: number, r: number, bearing: number): [number, number] {
  return [c + r * Math.sin(rad(bearing)), c - r * Math.cos(rad(bearing))];
}

export function sectorCounts(rows: Tx[], sectors: number = GEOMETRY.sectors): number[] {
  const width = 360 / sectors;
  const counts = new Array<number>(sectors).fill(0);
  for (const r of rows) counts[Math.floor(((r.bearing + width / 2) % 360) / width)]++;
  return counts;
}

export const ZH_TEXT: LabelText = {
  center: '大巨蛋',
  nearest: (m) => `最近 ${m.toLocaleString('en-US')} m`,
  farthest: (m) => `最遠 ${m.toLocaleString('en-US')} m`,
  ring: (m) => `${m / 1000} km`,
  sampling: ['2.5 km', '抽樣範圍', '（無樣本）'],
};

/** 估算寬度（em）：漢字與全形標點 cjkEm，其餘（拉丁字母、數字、空格）latinEm（LABEL_BOX） */
export const emWidth = (s: string) => [...s].reduce((w, ch) => w + (/[⺀-￯]/.test(ch) ? LABEL_BOX.cjkEm : LABEL_BOX.latinEm), 0);

/* ───────── 字框與碰撞：全站只有這一組算法 ───────── */

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 標籤在圖寬 W（px）時的字框；pad＝四周外加的 px（碰撞檢查用 LABEL_BOX.padPx，出界、離圖邊用 0） */
export function boxAt(l: Label, wEm: number, W: number, g: Geometry, pad = 0): Box {
  const px = g.labelPx;
  const w = wEm * px;
  const X = (l.x * W) / 100 + l.dx * px;
  const x0 = l.anchor === 'start' ? X : l.anchor === 'end' ? X - w : X - w / 2;
  const base = (l.y * W) / 100 + l.dy * px;
  return { x0: x0 - pad, x1: x0 + w + pad, y0: base - LABEL_BOX.ascentEm * px - pad, y1: base + LABEL_BOX.descentEm * px + pad };
}
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/** 圓（圓心、半徑）和字框相碰 */
export function circleHitsBox(cx: number, cy: number, r: number, b: Box): boolean {
  const dx = Math.max(b.x0 - cx, 0, cx - b.x1);
  const dy = Math.max(b.y0 - cy, 0, cy - b.y1);
  return dx * dx + dy * dy < r * r;
}
/** 點到線段的距離 */
const distToSeg = (px: number, py: number, s: Seg) => {
  const vx = s.x2 - s.x1, vy = s.y2 - s.y1;
  const t = Math.max(0, Math.min(1, ((px - s.x1) * vx + (py - s.y1) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (s.x1 + t * vx), py - (s.y1 + t * vy));
};
/** 線段和字框相交（Liang–Barsky） */
function segHitsBox(s: Seg, b: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  for (const [p, q] of [[-dx, s.x1 - b.x0], [dx, b.x1 - s.x1], [-dy, s.y1 - b.y0], [dy, b.y1 - s.y1]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
/** 字框離圖邊不到 edgePx（容許 0.01px 的進位誤差：貼著圖角的標籤用 em 位移，6px／13px 除不盡） */
const outOfEdge = (b: Box, W: number, g: Geometry) => {
  const e = g.edgePx - 0.01;
  return b.x0 < e || b.y0 < e || b.x1 > W - e || b.y1 > W - e;
};
/** 字框到點 (cx, cy) 的最近距離 */
const nearestTo = (b: Box, cx: number, cy: number) => Math.hypot(Math.max(b.x0 - cx, 0, cx - b.x1), Math.max(b.y0 - cy, 0, cy - b.y1));
const scaleSeg = (s: Seg, W: number): Seg => ({ x1: (s.x1 * W) / 100 + (s.x1Px ?? 0), y1: (s.y1 * W) / 100 + (s.y1Px ?? 0), x2: (s.x2 * W) / 100, y2: (s.y2 * W) / 100 });

interface Ctx {
  g: Geometry;
  dots: Dot[];
  /** 已經放好的標籤 */
  placed: Placed[];
  widths: number[];
}

/** 一組標籤行在圖寬 W 的檢查結果 */
function measure(parts: Part[], leader: Seg | undefined, W: number, ctx: Ctx, ownDot?: { x: number; y: number }) {
  const { g } = ctx;
  const r = dotDiameterAt(g, W) / 2;
  const pad = LABEL_BOX.padPx;
  const boxes = parts.map((p) => boxAt(p.label, p.wEm, W, g, pad));
  const raw = parts.map((p) => boxAt(p.label, p.wEm, W, g, 0));
  const hits = ctx.dots.reduce((n, d) => n + (boxes.some((b) => circleHitsBox((d.x * W) / 100, (d.y * W) / 100, r, b)) ? 1 : 0), 0);
  const edge = raw.filter((b) => outOfEdge(b, W, g)).length;
  const overlaps = ctx.placed.reduce(
    (n, p) => n + p.parts.filter((q) => boxes.some((b) => overlap(b, boxAt(q.label, q.wEm, W, g, pad)))).length,
    0,
  );
  let leaderHits = 0;
  let crossings = 0;
  if (leader) {
    const s = scaleSeg(leader, W);
    leaderHits = ctx.dots.filter((d) => !(ownDot && Math.hypot(d.x - ownDot.x, d.y - ownDot.y) < 0.02) && distToSeg((d.x * W) / 100, (d.y * W) / 100, s) < r).length; // 引線指向的那一點不算（座標只差進位誤差）
    // 引線不穿過其他標籤
    crossings += ctx.placed.reduce((n, p) => n + p.parts.filter((q) => segHitsBox(s, boxAt(q.label, q.wEm, W, g, pad))).length, 0);
  }
  // 其他標籤的引線不穿過這個標籤
  for (const p of ctx.placed) if (p.leader) crossings += boxes.filter((b) => segHitsBox(scaleSeg(p.leader!, W), b)).length;
  return { hits, edge, overlaps: overlaps + crossings, leaderHits, raw };
}

/** 候選的總分（越低越好）：壓到的點、出界、互壓、引線壓點；各圖寬加總 */
function cost(parts: Part[], leader: Seg | undefined, ctx: Ctx, ownDot?: { x: number; y: number }, extra?: (raw: Box[], W: number) => number): number {
  let total = 0;
  for (const W of ctx.widths) {
    const m = measure(parts, leader, W, ctx, ownDot);
    total += m.hits + m.edge * 1000 + m.overlaps * 100 + m.leaderHits + (extra ? extra(m.raw, W) : 0);
  }
  return total;
}

/** 依 anchor 決定標籤朝哪一側展開：往右的方位 start、往左 end、正上下 middle */
function anchorFor(bearing: number): Anchor {
  const s = Math.sin(rad(bearing));
  return s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle';
}

/** 檢查已經放好的版面（任意圖寬）：每個標籤壓到幾個點、出界、互壓、抽樣範圍離虛線。layout() 自己也用它產生 hits 與 problems */
export function inspect(l: Pick<Layout, 'dots' | 'placed' | 'center'>, g: Geometry = GEOMETRY, widths: number[] = checkPlotWidths(g)): Inspection {
  const hits: Inspection['hits'] = {};
  const leaderHits: Inspection['leaderHits'] = {};
  const samplingClearance: Inspection['samplingClearance'] = {};
  const leaderStartGap: Inspection['leaderStartGap'] = {};
  const problems: string[] = [];
  const pad = LABEL_BOX.padPx;
  for (const W of widths) {
    const r = dotDiameterAt(g, W) / 2;
    hits[W] = {};
    leaderHits[W] = {};
    leaderStartGap[W] = {};
    const R = (g.radius2500 * W) / 100;
    l.placed.forEach((p, i) => {
      const boxes = p.parts.map((q) => boxAt(q.label, q.wEm, W, g, pad));
      const raw = p.parts.map((q) => boxAt(q.label, q.wEm, W, g, 0));
      const n = l.dots.filter((d) => boxes.some((b) => circleHitsBox((d.x * W) / 100, (d.y * W) / 100, r, b))).length;
      hits[W][p.name] = n;
      if (n > 0) problems.push(`${p.name} 在圖寬 ${W}px 壓到 ${n} 個點`);
      if (raw.some((b) => outOfEdge(b, W, g)))
        problems.push(`${p.name} 在圖寬 ${W}px 離圖邊不到 ${g.edgePx}px 或出界`);
      for (const q of l.placed.slice(i + 1)) {
        if (q.parts.some((u) => boxes.some((b) => overlap(b, boxAt(u.label, u.wEm, W, g, pad))))) problems.push(`${p.name} 在圖寬 ${W}px 壓到 ${q.name}`);
      }
      if (p.leader) {
        const s = scaleSeg(p.leader, W);
        // 極值標籤的引線以它指的那一點為錨點（x1、y1 是點心的 %，起點再往外 x1Px、y1Px）；抽樣範圍的錨點是圖角，沒有「自己的點」
        const toText = p.name === SAMPLING;
        const own = toText ? [] : l.dots.filter((d) => Math.hypot(d.x - p.leader!.x1, d.y - p.leader!.y1) < 0.02);
        const through = l.dots.filter((d) => !own.includes(d) && distToSeg((d.x * W) / 100, (d.y * W) / 100, s) < r).length;
        leaderHits[W][p.name] = through;
        if (through > 0) problems.push(`${p.name}的引線在圖寬 ${W}px 穿過 ${through} 個點`);
        // 起點要跟著它指的東西（F-3）：標籤以 % 定位、字框以 px 計，起點若也用 % 算，圖越寬就越脫離字塊
        const gap = toText
          ? Math.min(...raw.map((b) => nearestTo(b, s.x1, s.y1)))
          : own.length ? Math.hypot(p.leader.x1Px ?? 0, p.leader.y1Px ?? 0) - r : Infinity; // 起點到自己那一點的外緣
        leaderStartGap[W][p.name] = gap;
        if (!(gap <= g.leaderStartMaxPx)) problems.push(`${p.name}的引線起點在圖寬 ${W}px ${Number.isFinite(gap) ? `離${toText ? '字框' : '點的外緣'} ${gap.toFixed(1)}px（最多 ${g.leaderStartMaxPx}px）` : '不在任何點上'}`);
        for (const q of l.placed) {
          if (q === p) continue;
          if (q.parts.some((u) => segHitsBox(s, boxAt(u.label, u.wEm, W, g, pad)))) problems.push(`${p.name}的引線在圖寬 ${W}px 穿過 ${q.name}`);
        }
      }
      if (p.name === SAMPLING) {
        samplingClearance[W] = Math.min(...raw.map((b) => nearestTo(b, W / 2, W / 2) - R));
        raw.forEach((b, k) => {
          const clear = nearestTo(b, W / 2, W / 2) - R;
          if (clear < g.clearancePx) problems.push(`${p.name}第 ${k + 1} 行在圖寬 ${W}px 離虛線只有 ${clear.toFixed(1)}px（至少 ${g.clearancePx}px）`);
        });
      }
    });
  }
  return { hits, leaderHits, samplingClearance, leaderStartGap, problems };
}

const SAMPLING = '抽樣範圍標籤';

/**
 * 標籤的紙色描邊（AD 60 第 2 點）：一般瀏覽器用 CSS 的 paint-order: stroke；og 轉檔器不吃 paint-order（explicit），
 * 就在每個標籤前面先畫一份只有描邊的文字（under），再畫正常的字。回傳的順序就是 SVG 裡的順序。
 */
export function haloRuns<T>(items: T[], explicit: boolean): (T & { under: boolean })[] {
  return explicit ? items.flatMap((it) => [{ ...it, under: true }, { ...it, under: false }]) : items.map((it) => ({ ...it, under: false }));
}

export function layout(rows: Tx[], g: Geometry = GEOMETRY, texts: LabelText[] = [ZH_TEXT]): Layout {
  const c = g.size / 2;
  const scale = g.radius2500 / FACTS.samplingRadius_m;
  const step = stepOf(g);
  const W0 = g.minPlotPx;
  const widths = checkPlotWidths(g);
  const wide = (f: (t: LabelText) => string) => Math.max(...texts.map((t) => emWidth(f(t))));
  const problems: string[] = [];
  const sorted = [...rows].sort((a, b) => a.id - b.id); // 固定的處理順序：結果不受輸入順序影響

  /* ── 1. 同址錯開（P-02）：距離與方位完全相同者沿同一距離環錯開，距離保持原值 ── */
  const groups = new Map<string, Tx[]>();
  for (const r of sorted) {
    const k = `${r.dist_m}|${r.bearing}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  interface Pt { tx: Tx; r: number; ang0: number; ang: number }
  const pts: Pt[] = [];
  const stacks: Stack[] = [];
  const at = new Map<number, [number, number]>(); // id → 畫出來的位置（只在 build 時用，不輸出）
  for (const grp of groups.values()) {
    grp.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
    const r = grp[0].dist_m * scale;
    const stepDeg = deg(step / r);
    const halfSpan = ((grp.length - 1) / 2) * stepDeg;
    if (grp.length > 1 && halfSpan > g.collapseDeg) {
      const [x, y] = polar(c, r, grp[0].bearing);
      stacks.push({ x: round2(x), y: round2(y), n: grp.length, periods: [...new Set(grp.map((t) => t.period))], ring: ringOf(grp[0].dist_m) });
      for (const t of grp) at.set(t.id, [x, y]);
      continue;
    }
    grp.forEach((t, i) => {
      const a = t.bearing + (i - (grp.length - 1) / 2) * stepDeg;
      pts.push({ tx: t, r, ang0: a, ang: a });
    });
  }
  pts.sort((a, b) => a.tx.id - b.tx.id);

  /* ── 2. 鬆開（D-T27）：畫出來幾乎重疊的點，沿各自的距離環往相反方向推，距離不變；固定的比對順序，不用亂數 ── */
  const posPx = (p: Pt): [number, number] => {
    const [x, y] = polar(c, p.r, p.ang);
    return [(x * W0) / 100, (y * W0) / 100];
  };
  let relaxed = false;
  for (let it = 0; it < 3000; it++) {
    let left = 0;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const [ax, ay] = posPx(pts[i]);
        const [bx, by] = posPx(pts[j]);
        const d = Math.hypot(ax - bx, ay - by);
        if (d >= g.relaxMinPx) continue;
        left++;
        const push = (((g.relaxMinPx - d) / 2 + 0.01) / W0) * 100;
        const s = Math.sign(angDiff(pts[j].ang, pts[i].ang)) || 1;
        pts[i].ang -= s * deg(push / pts[i].r);
        pts[j].ang += s * deg(push / pts[j].r);
      }
    }
    if (!left) { relaxed = true; break; }
  }
  if (!relaxed) problems.push(`鬆開後仍有中心距小於 ${g.relaxMinPx}px 的點（圖寬 ${W0}px）`);

  const dots: Dot[] = [];
  let maxOffsetDeg = 0, relaxMaxDeg = 0, movedCount = 0;
  for (const p of pts) {
    const [x, y] = polar(c, p.r, p.ang);
    at.set(p.tx.id, [x, y]);
    dots.push({ x: round2(x), y: round2(y), period: p.tx.period, ring: ringOf(p.tx.dist_m) });
    maxOffsetDeg = Math.max(maxOffsetDeg, Math.abs(angDiff(p.ang, p.tx.bearing)));
    relaxMaxDeg = Math.max(relaxMaxDeg, Math.abs(angDiff(p.ang, p.ang0)));
    if (Math.abs(angDiff(p.ang, p.tx.bearing)) > 1e-6) movedCount++;
  }

  /* ── 3. 標籤：依序放 圓心 → 環 → 抽樣範圍 → 最近、最遠；每個標籤取「第一個總分 0 的候選」，沒有就取總分最低的 ── */
  const counts = sectorCounts(rows, g.sectors);
  const min = Math.min(...counts);
  const sectorBearing = (counts.indexOf(min) * 360) / g.sectors;
  const nearest = rows.reduce((a, b) => (b.dist_m < a.dist_m ? b : a));
  const farthest = rows.reduce((a, b) => (b.dist_m > a.dist_m ? b : a));
  const placed: Placed[] = [];
  const ctx: Ctx = { g, dots, placed, widths };

  const pickFirst = <T extends { parts: Part[]; leader?: Seg; own?: { x: number; y: number }; extra?: (raw: Box[], W: number) => number }>(cands: T[]): { cand: T; cost: number } => {
    let best: { cand: T; cost: number } | undefined;
    for (const cand of cands) {
      const k = cost(cand.parts, cand.leader, ctx, cand.own, cand.extra);
      if (!best || k < best.cost) best = { cand, cost: k };
      if (k === 0) break; // 排在前面的候選優先（AD 的位置排第一）
    }
    return best!;
  };

  // 圓心標籤：右上（AD 第一候選）→ 右 → 左上 → 左 → 上 → 下
  const cw = wide((t) => t.center);
  const centers: Label[] = [
    { x: c, y: c, anchor: 'start', dx: 0.5, dy: -0.6 },
    { x: c, y: c, anchor: 'start', dx: 0.5, dy: 0.35 },
    { x: c, y: c, anchor: 'end', dx: -0.5, dy: -0.6 },
    { x: c, y: c, anchor: 'end', dx: -0.5, dy: 0.35 },
    { x: c, y: c, anchor: 'middle', dx: 0, dy: -0.8 },
    { x: c, y: c, anchor: 'middle', dx: 0, dy: 1.3 },
  ];
  const centerPick = pickFirst(centers.map((label) => ({ parts: [{ label, wEm: cw }] })));
  const centerLabel = centerPick.cand.parts[0].label;
  placed.push({ name: '圓心標籤', parts: centerPick.cand.parts });

  // 環標籤：所有環共用一個方位。從扇區中心起每 searchDeg 往兩側找，第一個「每個環的外側標籤都壓 0 點」的方位；
  // 沒有的話，再放寬到內側候選，取總分最低的方位
  const ringMs: number[] = [];
  for (let m = g.ringStep_m; m < FACTS.samplingRadius_m; m += g.ringStep_m) ringMs.push(m);
  const ringLabelCands = (m: number, b: number) => {
    const [x, y] = polar(c, m * scale, b);
    const right = Math.sin(rad(b)) >= 0;
    const below = -Math.cos(rad(b)) >= 0;
    const side = (outerX: boolean, outerY: boolean): Part => ({
      label: { x: round2(x), y: round2(y), anchor: right === outerX ? 'start' : 'end', dx: right === outerX ? 0.25 : -0.25, dy: below === outerY ? 1 : -0.3 },
      wEm: wide((t) => t.ring(m)),
    });
    return [side(true, true), side(true, false), side(false, true), side(false, false)];
  };
  const half = 360 / g.sectors / 2;
  const bearings: number[] = [sectorBearing];
  for (let d = g.searchDeg; d <= half; d += g.searchDeg) bearings.push(sectorBearing + d, sectorBearing - d);
  const placeRings = (b: number, outerOnly: boolean) => {
    const saved = placed.length;
    let total = 0;
    const chosen: { m: number; part: Part }[] = [];
    for (const m of ringMs) {
      const cands = ringLabelCands(m, b).slice(0, outerOnly ? 1 : 4).map((part) => ({ parts: [part] }));
      const pk = pickFirst(cands);
      total += pk.cost;
      chosen.push({ m, part: pk.cand.parts[0] });
      placed.push({ name: `${m / 1000} km 環標籤`, parts: pk.cand.parts });
    }
    placed.length = saved;
    return { total, chosen };
  };
  let chosenRings: { m: number; part: Part }[] | undefined;
  let ringBearing = sectorBearing;
  for (const outerOnly of [true, false]) {
    let best: { total: number; b: number; chosen: { m: number; part: Part }[] } | undefined;
    for (const b of bearings) {
      const r = placeRings(b, outerOnly);
      if (!best || r.total < best.total) best = { total: r.total, b, chosen: r.chosen };
      if (r.total === 0) break;
    }
    if (best!.total === 0 || !outerOnly) { chosenRings = best!.chosen; ringBearing = best!.b; break; }
  }
  const rings: Layout['rings'] = [];
  for (const { m, part } of chosenRings!) {
    placed.push({ name: `${m / 1000} km 環標籤`, parts: [part] });
    rings.push({ r: round2(m * scale), m, dashed: false, label: part.label });
  }
  rings.push({ r: round2(FACTS.samplingRadius_m * scale), m: FACTS.samplingRadius_m, dashed: true });

  // 抽樣範圍：左下角三行（最短的在最上面），左對齊；一條引線從第一行字框的右上角（外推 leaderGapPx）指到 samplingAim 的空帶中點（AD R-04）。
  // 右下角是備用候選。字塊和引線起點都從同一個圖角往內量固定的 px（錨點是圖角 0%／100%，位移用 em），所以圖越寬，
  // 起點和字塊的距離都不變（F-3）；只有終點是 %（隨圖縮放）。以前起點用 320 寬算出來的 % 定位，527 寬時離字塊 44px。
  const nLines = Math.max(...texts.map((t) => t.sampling.length));
  const lineW = Array.from({ length: nLines }, (_, k) => Math.max(...texts.map((t) => emWidth(t.sampling[k] ?? ''))));
  const px = g.labelPx;
  const lineEm = 1.2; // 行距（em）
  const edgeEm = g.edgePx / px;
  const lastDy = -(edgeEm + LABEL_BOX.descentEm); // 末行基線：圖底往上 edgePx＋descent
  const topPx = -(g.edgePx + LABEL_BOX.descentEm * px + lineEm * px * (nLines - 1) + LABEL_BOX.ascentEm * px); // 第一行字框上緣，從圖底往上量（負值）
  const samplingCand = (left: boolean) => {
    const sign = left ? 1 : -1;
    const lines: Label[] = lineW.map((_, k) => ({
      x: left ? 0 : 100,
      y: 100,
      anchor: left ? 'start' : 'end',
      dx: sign * edgeEm,
      dy: lastDy - lineEm * (nLines - 1 - k) + 0,
    }));
    const [bx, by] = polar(c, g.samplingAim.m * scale, left ? g.samplingAim.bearing : 360 - g.samplingAim.bearing);
    const leader: Required<Seg> = {
      x1: left ? 0 : 100,
      y1: 100,
      x1Px: round2(sign * (g.edgePx + lineW[0] * px + g.leaderGapPx)),
      y1Px: round2(topPx - g.leaderGapPx),
      x2: round2(bx),
      y2: round2(by),
    };
    const extra = (raw: Box[], W: number) => raw.reduce((n, b) => n + (nearestTo(b, W / 2, W / 2) - (g.radius2500 * W) / 100 < g.clearancePx ? 100 : 0), 0);
    return { parts: lines.map((label, k) => ({ label, wEm: lineW[k] })), leader, extra, lines };
  };
  const samplingPick = pickFirst([samplingCand(true), samplingCand(false)]);
  placed.push({ name: SAMPLING, parts: samplingPick.cand.parts, leader: samplingPick.cand.leader });

  // D-C152（2026-11-25）：最近、最遠的標籤與引線已不畫（DomeSvg.astro），這裡照算是為了不讓抽樣範圍等其他標籤的避讓位置改變；不是漏改。
  // 最近、最遠點：16 方位 × 引線長 from–to 個錯開間距；先試短的，同長取方位編號小的。
  // 引線起點離點的外緣 pointLeaderGapPx（AD 60 第 2 點）：起點＝點心（%）加固定的 px 位移（x1Px、y1Px），所以每個圖寬都離 2px（桌面點大 0.5px，離 1.5px）
  const rr = g.dotPx.mobile / 2 + g.pointLeaderGapPx;
  const extremes: Extreme[] = ([['nearest', nearest], ['farthest', farthest]] as const).map(([kind, t]) => {
    const [x, y] = at.get(t.id)!;
    const w = wide((tx) => (kind === 'nearest' ? tx.nearest(t.dist_m) : tx.farthest(t.dist_m)));
    type Cand = { parts: Part[]; leader: Required<Seg>; own: { x: number; y: number }; label: Label };
    // 第一層：AD 的 16 方位 × leaderSteps.from–to 個間距；放不下（壓到點、穿過別的標籤、出界）才進第二層：32 方位 × 到 leaderSteps.fallbackTo 個間距
    const tier = (nBearings: number, to: number): Cand[] => {
      const out: Cand[] = [];
      for (let k = g.leaderSteps.from; k <= to; k++) {
        for (let i = 0; i < nBearings; i++) {
          const b = (i * 360) / nBearings;
          const len = k * step;
          const an = anchorFor(b);
          const label: Label = { x: round2(x + len * Math.sin(rad(b))), y: round2(y - len * Math.cos(rad(b))), anchor: an, dx: 0, dy: an !== 'middle' ? 0.35 : -Math.cos(rad(b)) > 0 ? 1 : -0.3 };
          const leader: Required<Seg> = { x1: round2(x), y1: round2(y), x1Px: round2(rr * Math.sin(rad(b))), y1Px: round2(-rr * Math.cos(rad(b))), x2: label.x, y2: label.y };
          out.push({ parts: [{ label, wEm: w }], leader, own: { x, y }, label });
        }
      }
      return out;
    };
    let pk = pickFirst(tier(16, g.leaderSteps.to));
    if (pk.cost > 0) {
      const second = pickFirst(tier(32, g.leaderSteps.fallbackTo));
      if (second.cost < pk.cost) pk = second;
    }
    placed.push({ name: kind === 'nearest' ? '最近點標籤' : '最遠點標籤', parts: pk.cand.parts, leader: pk.cand.leader });
    return { kind, dist_m: t.dist_m, x: round2(x), y: round2(y), label: pk.cand.label, leader: pk.cand.leader };
  });

  const out: Layout = {
    size: g.size,
    center: c,
    dots,
    stacks,
    rings,
    centerLabel,
    sampling: { lines: samplingPick.cand.lines, leader: samplingPick.cand.leader },
    labelBearing: ringBearing,
    labelSectorN: min,
    extremes,
    placed,
    maxOffsetDeg: Math.round(maxOffsetDeg * 10) / 10,
    relaxMaxDeg: Math.round(relaxMaxDeg * 10) / 10,
    movedCount,
    sharedSites: [...groups.values()].filter((v) => v.length > 1).length,
    hits: {},
    problems,
  };
  const ins = inspect(out, g, widths);
  out.hits = ins.hits;
  out.problems.push(...ins.problems);
  return out;
}

/** build log 用：每個圖寬、每個標籤壓到幾個點 */
export function hitsReport(l: Layout): string[] {
  return Object.entries(l.hits).map(([w, byName]) => `圖寬 ${w}px：${Object.entries(byName).map(([n, k]) => `${n} ${k}`).join('、')}`);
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
  /** 距離小於 1.25 km 的筆數（spec §1：178 筆；含下限、不含上限，inRing） */
  within1250: number;
  /** 圖說「樣本集中在距大巨蛋 X–Y km」的 X、Y（m）：X＝最近一筆往下取整到 250 m，Y＝最外面的距離環（1.25 km）。tests/dome.test.ts 守住「大多數樣本在這個範圍內」 */
  concentrated: { from_m: number; to_m: number };
  /** 距離環篩選：各環以內的筆數（累計；點圖視窗的狀態列用） */
  within: Record<(typeof RING_STEPS)[number], number>;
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
    within1250: d.filter((x) => inRing(x, 1250)).length,
    concentrated: { from_m: Math.floor(Math.min(...d) / 250) * 250, to_m: RING_STEPS[RING_STEPS.length - 1] },
    within: Object.fromEntries(RING_STEPS.map((m) => [m, d.filter((x) => inRing(x, m)).length])) as Record<(typeof RING_STEPS)[number], number>,
    bands,
  };
}
