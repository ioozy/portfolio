/**
 * 雨山祭計數點陣的標示（spec 8.4、D-T16、D-C05）。
 * 規則：一類一組，各自標單位與件數；團隊的數字後面緊貼「（團隊）」；預覽版標出還沒查證的數字。
 * 不同單位的計數不相加：攤位與店家可能重疊，人數與攤位不是同一種單位，所以這裡沒有「合計」。
 * 元件（Plate.astro）只讀這個函式的結果；測試保證輸出的列數＝輸入的類型數、數字都是輸入原值。
 */
/**
 * 時間條事件的標籤（Q-11）：她獨立策展的那一檔（scope: mine）標籤後面緊貼「（獨立策展）」，另一檔不加；
 * 顏色只是輔助，意思一定寫在文字裡（U2、A11）。
 */
export function eventLabel(label: string, scope: 'mine' | 'team' | undefined, solo: string): string {
  return scope === 'mine' ? `${label}${solo}` : label;
}

/**
 * 雨山祭計數點陣畫哪幾類（D-A46）：招商的攤位（市集）與店家（一番賞），各一組、主視角色實色。
 * 組員人數是她帶領的人數，放封面導讀與團隊列，不進點陣（D-A46）；資料仍留在 stakeholders[]，有 verified 與 source。
 */
export const PLATE_TYPES = ['stall', 'shop'] as const;

/* ───────── 加拿大 77 天時間條（D-A29、D-A46 的畫法；委託人 2026-10-19 提供起訖與兩檔展覽日期） ───────── */

const DAY = 86_400_000;
const utc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
/** 兩個 YYYY-MM-DD 之間差幾天（b − a） */
export const daysBetween = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / DAY);
/** 起訖日都算的天數：2026-07-01 到 2026-09-15 ＝ 77 */
export const dayCount = (start: string, end: string): number => daysBetween(start, end) + 1;

export interface TimelineGeom {
  /** 總天數（橫軸 1 天＝圖寬 ÷ days） */
  days: number;
  /** 月界刻度：每個月 1 日在軸上的位置（0 起算的天序），第一個是起日所在月的起點（x＝0）；m＝月份 1–12 */
  ticks: { m: number; d: number }[];
  /** 事件的區間：x0／x1 是 0–1 之間的比例（起日的左緣到迄日的右緣，起訖日都算） */
  events: { x0: number; x1: number; start: string; end: string; days: number }[];
}

export function timelineGeom(start: string, end: string, events: { start: string; end: string }[]): TimelineGeom {
  const days = dayCount(start, end);
  const ticks: TimelineGeom['ticks'] = [];
  const first = new Date(utc(start));
  // 起日所在月的 1 日（可能早於起日，畫在 x＝0）；之後每個月 1 日，到迄日為止
  let y = first.getUTCFullYear(), m = first.getUTCMonth();
  ticks.push({ m: m + 1, d: 0 });
  for (;;) {
    m += 1;
    if (m > 11) { m = 0; y += 1; }
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const d = daysBetween(start, iso);
    if (d >= days) break;
    ticks.push({ m: m + 1, d });
  }
  return {
    days,
    ticks,
    events: events.map((e) => ({ x0: daysBetween(start, e.start) / days, x1: (daysBetween(start, e.end) + 1) / days, start: e.start, end: e.end, days: dayCount(e.start, e.end) })),
  };
}

export interface CountInput {
  type: string;
  count: number;
  scope: 'mine' | 'team';
  verified: boolean;
  /** 件數畫螢光筆（D-C77） */
  mark?: boolean;
}

export interface CountRow {
  type: string;
  count: number;
  /** 件數畫螢光筆（D-C77） */
  mark: boolean;
  /** 數字後面緊貼的標記：團隊的是「（團隊）」，她個人帶的是空字串 */
  scopeMark: string;
  /** 預覽版才有：還沒查證的標記；正式版一律空字串（正式版有未查證的數字會 build 失敗，E-INT-22） */
  unverifiedMark: string;
}

export function countRows(list: CountInput[], x: { team: string; unverified: string; strict: boolean; locale?: 'zh' | 'en' }): CountRow[] {
  return list.map((s) => ({
    type: s.type,
    count: s.count,
    mark: Boolean(s.mark),
    scopeMark: s.scope === 'team' ? (x.locale === 'en' ? ` (${x.team.toLowerCase()})` : `（${x.team}）`) : '',
    unverifiedMark: !s.verified && !x.strict ? x.unverified : '',
  }));
}
