/**
 * 經歷地層的資料（spec 6.5：一層一列，只做 rows 模式）。純函式，不依賴 Astro 執行期；元件（Strata.astro）、測試共用。
 * 輸入：strata.yaml（層，由新到舊）、roles.yaml（期間）、作品的精選編號（讀數指回 No. n）。
 * 輸出：每層的期間（段）、時間窗（60 個月）、每個月的讀數與「同時進行的項目數」。
 * 全部由資料算出，不寫死任何一層、任何月份：換一份資料，地層、地表線、讀數都跟著變。
 *
 * 誠信規則（故事線 N-5，PL、CD、HR）：
 *   「同時進行」只用 verified: true、月份精度的參與期間計算（地表線、讀數、作品頁的「同時期」都一樣）。
 *   任一方還沒查證就不算：預覽版把它另外列出（「期間未查證，未計入」），不放進同時進行的件數；正式版有未查證的期間根本 build 不過（E-INT-03）。
 *   還沒有角色（期間待補）的層不畫進時間軸。
 */
import type { CollectionEntry } from 'astro:content';

type Stratum = CollectionEntry<'strata'>;
type Role = CollectionEntry<'roles'>;

export interface Span {
  start: string;
  end: string;
  verified: boolean;
}

export interface Layer {
  id: string;
  data: Stratum['data'];
  spans: Span[];
  /** 連到哪件作品（slug） */
  link?: string;
  /** 連到的作品若是精選，它的編號（讀數寫「（No. 2）」指回去，AD 90） */
  no?: number;
}

/** 時間窗（spec 6.5：60 個月）：最後一個月是 asOf */
export const WINDOW_MONTHS = 60;

/** 'YYYY-MM' → 從公元 0 年 1 月起算的月序 */
export const monthNo = (ym: string): number => {
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1);
};
export const monthFrom = (no: number): string => `${Math.floor(no / 12)}-${String((no % 12) + 1).padStart(2, '0')}`;
export const addMonths = (ym: string, n: number): string => monthFrom(monthNo(ym) + n);

export interface Win {
  start: string;
  end: string;
  months: number;
}
export const windowOf = (asOf: string, months = WINDOW_MONTHS): Win => ({ start: addMonths(asOf, -(months - 1)), end: asOf, months });

/** 月份在時間窗裡的位置 0..months−1；超出時間窗就夾到兩端 */
export const indexIn = (w: Win, ym: string): number => Math.min(w.months - 1, Math.max(0, monthNo(ym) - monthNo(w.start)));

/** 一段期間在時間窗裡佔哪幾個月（含頭尾，0 起算）；完全在窗外回傳 undefined */
export function segmentOf(w: Win, s: Span): { i0: number; i1: number } | undefined {
  const a = monthNo(s.start) - monthNo(w.start);
  const b = monthNo(s.end) - monthNo(w.start);
  if (b < 0 || a > w.months - 1) return undefined;
  return { i0: Math.max(0, a), i1: Math.min(w.months - 1, b) };
}

/** 某個月該層有沒有「已查證」的段，或「未查證」的段 */
export function stateAt(l: Layer, ym: string): 'verified' | 'unverified' | 'none' {
  const hit = l.spans.filter((s) => s.start <= ym && ym <= s.end);
  if (hit.some((s) => s.verified)) return 'verified';
  return hit.length ? 'unverified' : 'none';
}

export interface StrataModel {
  layers: Layer[];
  window: Win;
  /** 該月進行中的層：counted＝已查證的（算進「同時進行」），pending＝只有未查證的期間（只在預覽版列出，不算） */
  at: (ym: string) => { counted: Layer[]; pending: Layer[] };
  /** 時間窗內每個月「同時進行（已查證）」的件數，長度＝months（地表線） */
  counts: number[];
}

export function buildStrata(strata: Stratum[], roles: Role[], asOf: string, featuredNo: (slug: string) => number | undefined = () => undefined): StrataModel {
  const layers = [...strata].sort((a, b) => a.data.order - b.data.order).map((s): Layer => {
    const spans = roles
      .filter((r) => r.data.stratum?.id === s.id && r.data.period.start <= asOf) // 未來的經歷不畫進地層（TS 2.5）
      .map((r) => ({ start: r.data.period.start, end: r.data.period.end === 'present' ? asOf : r.data.period.end, verified: r.data.period.verified }))
      .sort((a, b) => a.start.localeCompare(b.start));
    const link = s.data.link?.id;
    return { id: s.id, data: s.data, spans, link, no: link ? featuredNo(link) : undefined };
  });
  const window = windowOf(asOf);
  const at = (ym: string) => ({
    counted: layers.filter((l) => stateAt(l, ym) === 'verified'),
    pending: layers.filter((l) => stateAt(l, ym) === 'unverified'),
  });
  const counts = Array.from({ length: window.months }, (_, i) => at(addMonths(window.start, i)).counted.length);
  return { layers, window, at, counts };
}

/** 地表線：連續相同件數的一段（含頭尾月份序，0 起算） */
export function runsOf(counts: number[]): { i0: number; i1: number; n: number }[] {
  const out: { i0: number; i1: number; n: number }[] = [];
  counts.forEach((n, i) => {
    const last = out[out.length - 1];
    if (last && last.n === n) last.i1 = i;
    else out.push({ i0: i, i1: i, n });
  });
  return out;
}

/** 讀數要用的字串（ui.experience）：中英各一組 */
export interface ReadoutTexts {
  /** n ≥ 2：「2025.08　同時進行 2 項：…」（spec 6.5） */
  many: (m: string, n: number, list: string) => string;
  /** n = 1：只有一項時不說「同時」 */
  one: (m: string, list: string) => string;
  none: (m: string) => string;
  /** 預覽版：還沒查證、沒有計入的項目 */
  pending: (list: string) => string;
}

/**
 * 某個月的讀數：一行純文字。
 * 已查證的 n ≥ 2 項才寫「同時進行 n 項」；未查證的另外接在後面（預覽版才有），不算進 n。
 */
export function readoutLine(x: ReadoutTexts, month: string, counted: string[], pending: string[], sep: string): string {
  const base = counted.length >= 2 ? x.many(month, counted.length, counted.join(sep)) : counted.length === 1 ? x.one(month, counted[0]) : x.none(month);
  return pending.length ? `${base}${x.pending(pending.join(sep))}` : base;
}
