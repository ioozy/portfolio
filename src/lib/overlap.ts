/**
 * 案例頁規格列的「同時期」（故事線 N-5；AD 90）：由期間重疊算出，沒有重疊就不出現。純函式；Case.astro 與測試共用。
 * 規則（PL、CD、HR 的條件）：
 *   - 只用 verified: true 的期間。月份精度已查證才算；只知道年份的（例：雨山祭 2025）一律寫 verified: false，所以不會進來；
 *   - 任一方未查證就不輸出；
 *   - 用她的參與期間（work.period），不用樣本日期；
 *   - 寫出重疊的區間（例：2025.07–2025.12），讓「同時」有範圍可查。
 */
export interface PeriodLike {
  start: string;
  end: string;
  verified: boolean;
}

/** 兩段期間的重疊（月份，含頭尾）；其中一段沒查證，或沒有重疊，回傳 undefined。end 可以是 'present'，以 asOf 計 */
export function overlapOf(a: PeriodLike, b: PeriodLike, asOf: string): { start: string; end: string } | undefined {
  if (!a.verified || !b.verified) return undefined;
  const end = (p: PeriodLike) => (p.end === 'present' ? asOf : p.end);
  const start = a.start > b.start ? a.start : b.start;
  const stop = end(a) < end(b) ? end(a) : end(b);
  return start <= stop ? { start, end: stop } : undefined;
}

export interface WorkLike {
  id: string;
  data: { period: { start: string; end: string; verified: boolean }; featured?: number };
}

/** 和 self 同時期的其他作品（最多 max 件，預設 2：規格列只有 160px 寬）：精選的排前面（依編號），其餘依開始月份由新到舊 */
export function simultaneous<T extends WorkLike>(self: T, all: T[], asOf: string, max = 2): { work: T; start: string; end: string }[] {
  const hits: { work: T; start: string; end: string }[] = [];
  for (const w of all) {
    if (w.id === self.id) continue;
    const o = overlapOf(self.data.period, w.data.period, asOf);
    if (o) hits.push({ work: w, ...o });
  }
  hits.sort((x, y) => (x.work.data.featured ?? Infinity) - (y.work.data.featured ?? Infinity) || y.work.data.period.start.localeCompare(x.work.data.period.start));
  return hits.slice(0, max);
}
