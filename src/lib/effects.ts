/**
 * 大巨蛋 圖 2：時期效果（spec 8.3；AD 5.9；G1 K06、研究方法審查的條件）。純函式，不依賴 Astro；元件（PeriodEffects.astro）與測試共用。
 * 資料只讀 src/data/dome/study.yaml（期別、論文報告值、顯著性）與 transactions 的統計（各期的樣本日期範圍與 n）。
 *
 * 圖形：真實時間軸的階梯圖。三個時期各畫成一段水平線，線段長度＝時期長度（月），高度＝論文報告值（只用來決定位置，不輸出成數字：委託人 2026-10-19，D-C11；圖上只標「約一成」，不畫顯著性記號，沒有標準誤）；
 *   - 參照期的值定義為 0，畫在零線上；零線貫穿全圖；yTicks（0、−5%、−10%、−15%，報告值的範圍超出時往下延伸）只用來決定圖高，畫面只標 0、不畫格線與百分比刻度數字（審查 HM#6）；
 *   - **不畫垂直連接線**：相鄰兩段之間沒有任何垂直的線（這是這個模組的契約，tests/effects.test.ts 驗證）；
 *   - 兩段之間沒有樣本的月份標「無樣本」，照實留白；
 *   - 日期刻度標「依樣本日期」（時期的起訖用樣本裡最早、最晚的成交月份；論文定義的起訖在 study.yaml 填了 defined 才改用）；
 *   - **沒有標準誤（se）就不畫信賴區間**：effects 沒有 se 時 ci 一定是 undefined。
 */
import type { PeriodId } from './dome.ts';

export const FIG2 = {
  /** 零線的 y px（上方留給「參照期」「無樣本」的字） */
  top: 28,
  /** 報告值 1 個單位（%）佔的 px */
  perUnit: 10,
  /** 縱軸刻度的間隔 */
  tickEvery: 5,
  /** 縱軸至少延伸到 */
  yMin: -15,
  /** 線段下方兩行字（名稱、n）要的高度 px */
  below: 44,
  /** 尺規線離最低元素的距離 px */
  axisGap: 14,
  /** 尺規帶高度 px：年份字與「依樣本日期」 */
  axisBand: 44,
  /** 信賴區間的倍數（95%） */
  z: 1.96,
} as const;

export type Sig = '***' | '**' | '*' | 'ns' | 'ref' | 'tbc' | 'none';

export interface Fig2Input {
  periods: { id: PeriodId; label: string; reference: boolean; defined?: { start: string; end: string }; n: number; firstMonth: string; lastMonth: string }[];
  /** reported＝繪圖用的位置（論文估計值），不輸出成文字（D-C11）；approx＝標在線段旁、念在摘要裡的文字（只寫「約一成」） */
  effects: { period: PeriodId; reported?: number; sig: Sig; se?: number; approx?: string }[];
}

export interface Fig2Seg {
  id: PeriodId;
  label: string;
  reference: boolean;
  /** 在時間軸上的位置（月，0 起算，含頭尾） */
  i0: number;
  i1: number;
  /** 期間的起訖月（YYYY-MM） */
  first: string;
  last: string;
  /** 起訖是論文定義的（true）或樣本日期（false） */
  defined: boolean;
  n: number;
  value: number;
  sig: Sig;
  /** 標在線段旁的文字（例：「低約一成」）。沒有就不標；網站不標精確數字（D-C11） */
  approx?: string;
  /** 線段的 y px */
  y: number;
  /** 信賴區間（y px）。只有 effects 有 se 才存在 */
  ci?: { lo: number; hi: number };
}

export interface Fig2 {
  domain: { start: string; months: number };
  segs: Fig2Seg[];
  /** 兩段之間沒有樣本的月份（含頭尾，月序） */
  gaps: { i0: number; i1: number }[];
  /** 縱軸刻度：值與 y px */
  yTicks: { value: number; y: number }[];
  /** 年份刻度：年與月序 */
  xTicks: { year: number; i: number }[];
  zeroY: number;
  /** 尺規線的 y px，與整張圖的高度 px */
  axisY: number;
  height: number;
}

const idx = (ym: string, startNo: number) => {
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1) - startNo;
};

export function fig2Layout(x: Fig2Input): Fig2 {
  const first = [...x.periods].map((p) => (p.defined?.start ?? p.firstMonth)).sort()[0];
  const last = [...x.periods].map((p) => (p.defined?.end ?? p.lastMonth)).sort().at(-1)!;
  const y0 = Number(first.slice(0, 4));
  const y1 = Number(last.slice(0, 4));
  const startNo = y0 * 12; // 時間軸從第一個樣本所在年份的 1 月到最後一個樣本所在年份的 12 月
  const months = (y1 - y0 + 1) * 12;
  const zeroY = FIG2.top;
  const yOf = (v: number) => zeroY - v * FIG2.perUnit;

  const segs: Fig2Seg[] = x.periods
    .map((p): Fig2Seg => {
      const e = x.effects.find((f) => f.period === p.id);
      if (!e) throw new Error(`[effects] study.yaml 的 effects 缺 ${p.id}`);
      const a = p.defined?.start ?? p.firstMonth;
      const b = p.defined?.end ?? p.lastMonth;
      // 參照期的值定義為 0（spec 8.3）：不管報告值寫什麼，畫在零線上
      const value = p.reference ? 0 : (e.reported ?? 0); // D-C223：study.yaml 不再有報告值；這張圖案例頁已不用（D-C222）
      const seg: Fig2Seg = {
        id: p.id, label: p.label, reference: p.reference, i0: idx(a, startNo), i1: idx(b, startNo), first: a, last: b, defined: Boolean(p.defined),
        n: p.n, value, sig: e.sig, y: yOf(value), ...(!p.reference && e.approx ? { approx: e.approx } : {}),
      };
      // 沒有標準誤就不畫信賴區間（研究方法審查）
      if (!p.reference && typeof e.se === 'number') seg.ci = { lo: yOf(value + FIG2.z * e.se), hi: yOf(value - FIG2.z * e.se) };
      return seg;
    })
    .sort((a, b) => a.i0 - b.i0);

  const gaps: Fig2['gaps'] = [];
  for (let k = 1; k < segs.length; k++) if (segs[k].i0 > segs[k - 1].i1 + 1) gaps.push({ i0: segs[k - 1].i1 + 1, i1: segs[k].i0 - 1 });

  const lowest = Math.min(FIG2.yMin, Math.floor(Math.min(...segs.map((s) => s.value)) / FIG2.tickEvery) * FIG2.tickEvery);
  const yTicks: Fig2['yTicks'] = [];
  for (let v = 0; v >= lowest; v -= FIG2.tickEvery) yTicks.push({ value: v, y: yOf(v) });
  const bottom = Math.max(yOf(lowest), ...segs.map((s) => (s.ci ? s.ci.hi : s.y) + FIG2.below));
  const axisY = Math.ceil(bottom + FIG2.axisGap);
  const xTicks = Array.from({ length: y1 - y0 + 1 }, (_, k) => ({ year: y0 + k, i: k * 12 }));
  return { domain: { start: `${y0}-01`, months }, segs, gaps, yTicks, xTicks, zeroY, axisY, height: axisY + FIG2.axisBand };
}
