/**
 * 日期與數字格式（AD 2.6 第 4 點；spec §4、§6.2）。
 * - 中文：2025.07、2025.07–2026.06；千分位逗號；負號 U+2212。
 * - 英文：Sep 2027、Jul 2025–Jun 2026（和 LinkedIn 一致）；完整日期 Oct 19, 2026（審查 IA#15：全站英文日期同一種寫法）。
 * - 區間用 en dash，前後不空格。spec §4 覆寫 AD：不使用 U+2009、U+202F。
 */
import type { Locale } from './locale.ts';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 'YYYY-MM' → 2025.07／Jul 2025 */
export function month(ym: string, l: Locale): string {
  const [y, m] = ym.split('-');
  return l === 'zh' ? `${y}.${m}` : `${MON[Number(m) - 1]} ${y}`;
}

export function monthRange(start: string, end: string, l: Locale): string {
  return `${month(start, l)}–${month(end, l)}`;
}

/**
 * 同一年的區間只寫一次年份（英文）：Feb–Jul 2027；跨年或中文維持 monthRange（Jul 2025–Jan 2026、2027.02–2027.07）。用在 Now 的交換期間（審查 HR#2）。
 */
export function monthSpan(start: string, end: string, l: Locale): string {
  if (l === 'en' && start.slice(0, 4) === end.slice(0, 4)) return `${MON[Number(start.slice(5)) - 1]}–${MON[Number(end.slice(5)) - 1]} ${start.slice(0, 4)}`;
  return monthRange(start, end, l);
}

/**
 * 'YYYY-MM-DD' → 中文 2026.10.19、英文 Oct 19, 2026。
 * 原本英文頁的完整日期也寫成 2026.10.15（委託人 2026-10-15，D-C06）；審查 IA#15 要求英文日期格式統一，PM 決定改成 Oct 19, 2026 式。
 */
export function date(iso: string, l: Locale): string {
  if (l === 'zh') return iso.replaceAll('-', '.');
  const [y, m, d] = iso.split('-');
  return `${MON[Number(m) - 1]} ${Number(d)}, ${y}`;
}

/** 1,500；年份不要用這個（年份不加逗號） */
export const num = (n: number): string => n.toLocaleString('en-US');

/** 負數用 U+2212 */
export const signed = (n: number, digits = 2): string => (n < 0 ? '−' : '') + Math.abs(n).toFixed(digits);

/** 距離：952 m、1,900 m、2.5 km */
export const meters = (m: number): string => `${num(m)} m`;
export const km = (m: number): string => `${m / 1000} km`;
