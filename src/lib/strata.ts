/**
 * 經歷地層的資料（spec 6.5：一層一列，只做 rows 模式）。純函式，不依賴 Astro 執行期；元件（Strata.astro）、測試共用。
 * 輸入：strata.yaml（層，由新到舊）、roles.yaml（期間）、作品的精選編號（讀數指回 No. n）。
 * 輸出：每層的期間（段）、時間窗（60 個月）、每個月的讀數與「同時進行的項目數」。
 * 全部由資料算出，不寫死任何一層、任何月份：換一份資料，地層、地表線、讀數都跟著變。
 *
 * 誠信規則（故事線 N-5，PL、CD、HR）：
 *   「同時進行」只用 verified: true、月份精度的參與期間計算（地表線、讀數）。案例頁不顯示同時進行的作品（D-C27）。
 *   任一方還沒查證就不算：預覽版把它另外列出（「期間未查證，未計入」），不放進同時進行的件數；正式版有未查證的期間根本 build 不過（E-INT-03）。
 *   還沒有角色（期間待補）的層不畫進時間軸。
 *
 * 升遷分段（D-A55，委託人 2026-10-16 提供雨山祭的兩段；2026-10-19 加 104 的三段、校內社團的兩段）：同一層有兩個以上的角色時，每個角色一段（Span），畫在同一列；
 *   段首標角色（Span.role，來自 roles.yaml 的 segment）；兩段之間的空白期不畫，也不連線。
 *   每一段各自用自己的 verified 與月份算「同時進行」：空白期那幾個月，這一層不算進件數。
 */
import type { CollectionEntry } from 'astro:content';
import { displayWidth, charCount } from './text.ts';
import { L } from './limits.ts';
import { pick } from './pending.ts';

type Stratum = CollectionEntry<'strata'>;
type Role = CollectionEntry<'roles'>;

export interface Span {
  start: string;
  /** 期間的結束月（資料原值；進行中的段＝asOf） */
  end: string;
  /** 進行中（roles.yaml 的 end: present）：手機清單與報讀器寫「現在」，不寫 asOf 那個月 */
  present?: boolean;
  /**
   * 畫色帶時用的結束月，只在「交接月」出現：前一段的結束月＝下一段的開始月（例：104 校園大使 2023.01–2024.01、領頭羊 2024.01–2026.07）時，
   * 交接月畫給後一段，前一段的色帶畫到交接月的前一個月，兩段相接、不重疊。期間文字、讀數、同時進行的判斷仍用 start／end 原值
   */
  drawEnd?: string;
  verified: boolean;
  /** 段首標的角色短名（roles.yaml 的 segment；升遷分段才有）。沒有就不標 */
  role?: { zh: string; en?: string };
}

export interface Layer {
  id: string;
  data: Stratum['data'];
  /** 地層上顯示的名稱（layerName 算好的；中英各自） */
  name: { zh: string; en?: string };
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

/** 一段期間在時間窗裡佔哪幾個月（含頭尾，0 起算）；完全在窗外回傳 undefined。畫色帶用 drawEnd（交接月畫給後一段） */
export function segmentOf(w: Win, s: Span): { i0: number; i1: number } | undefined {
  const a = monthNo(s.start) - monthNo(w.start);
  const b = monthNo(s.drawEnd ?? s.end) - monthNo(w.start);
  if (b < 0 || a > w.months - 1) return undefined;
  return { i0: Math.max(0, a), i1: Math.min(w.months - 1, b) };
}

/**
 * 段首的角色字放不放得進這一段（地層桌面圖；字寫在色帶內，左端起，距左緣 5px）。build 時量不到字寬，所以用估計：
 * 13px 的字，一個字寬單位（全形 1、半形 0.5）約 17.5px（Instrument Sans 的 Member 51.2px＝3 個單位，約 17.1；中文字 Chiron 全形 1em，組員 26px＝2 個單位，估計偏寬、不會漏掉溢出）；左 5px、右留 3px，共 8px；
 * 時間窗最窄時一個月約 6.8px（桌面 1200 寬，經歷區在 M 欄右邊、plot 寬 408px；768 寬是 7.98px，其餘更寬）。
 * 放不下就不寫（讀數與手機清單仍寫得出角色）；估計是否可靠由 scripts/stress-check.mjs 在 768／1024／1200／1440 實測字有沒有超出色帶。
 */
export const SEG_LABEL = { pxPerWidth: 17.5, pad: 8, pxPerMonth: 6.8 } as const;
export const segLabelFits = (months: number, text: string): boolean => displayWidth(text) * SEG_LABEL.pxPerWidth + SEG_LABEL.pad <= months * SEG_LABEL.pxPerMonth;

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

type NameLike = { zh?: string; en?: string };
export interface WorkNames {
  title?: NameLike;
  short?: NameLike;
}

/**
 * 地層層名（審查 IA#4：一件作品一個名字）。nameFrom: title 且作品有連結時：作品的 title 放得進地層名稱的上限（中 12 字寬／英 30 字元）就用 title，
 * 放不進就用資料夾短名（title 的截短）；title 還沒定（待補）或兩者都沒有，用 strata.yaml 的 label。沒有 nameFrom 的層一律用 label。
 * 中英各自判斷：中文 title 放得進、英文放不進時，中文用 title、英文用短名。
 */
export function layerName(label: { zh: string; en?: string }, work: WorkNames | undefined, nameFrom: 'title' | undefined, l: 'zh' | 'en'): string | undefined {
  const fits = (s: string) => (l === 'zh' ? displayWidth(s) <= L.stratum.zh : charCount(s) <= L.stratum.en);
  if (nameFrom === 'title' && work) {
    const title = pick(work.title, l);
    if (title) {
      if (fits(title)) return title;
      const short = pick(work.short, l);
      if (short && fits(short)) return short;
    }
  }
  return pick(label, l);
}

export function buildStrata(
  strata: Stratum[],
  roles: Role[],
  asOf: string,
  featuredNo: (slug: string) => number | undefined = () => undefined,
  workNames: (slug: string) => WorkNames | undefined = () => undefined,
): StrataModel {
  const layers = [...strata].sort((a, b) => a.data.order - b.data.order).map((s): Layer => {
    const spans = roles
      .filter((r) => r.data.stratum?.id === s.id && r.data.period.start <= asOf) // 未來的經歷不畫進地層（TS 2.5）
      .map((r): Span => ({ start: r.data.period.start, end: r.data.period.end === 'present' ? asOf : r.data.period.end, ...(r.data.period.end === 'present' ? { present: true } : {}), verified: r.data.period.verified, ...(r.data.segment ? { role: r.data.segment } : {}) }))
      .sort((a, b) => a.start.localeCompare(b.start));
    // 交接月：前一段的結束月不早於下一段的開始月（integrity E-INT-32 只放行「相等」）時，色帶畫到交接月的前一個月
    spans.forEach((sp, k) => {
      const next = spans[k + 1];
      if (next && sp.end >= next.start) sp.drawEnd = addMonths(next.start, -1);
    });
    const link = s.data.link?.id;
    const work = link ? workNames(link) : undefined;
    const name = { zh: layerName(s.data.label, work, s.data.nameFrom, 'zh') ?? s.data.label.zh, en: layerName(s.data.label, work, s.data.nameFrom, 'en') };
    return { id: s.id, data: s.data, name, spans, link, no: link ? featuredNo(link) : undefined };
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
