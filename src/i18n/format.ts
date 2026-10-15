/**
 * 日期與數字格式（AD 2.6 第 4 點；spec §4、§6.2）。
 * - 中文：2025.07、2025.07–2026.06；千分位逗號；負號 U+2212。
 * - 英文：Sep 2027、Jul 2025–Jun 2026（和 LinkedIn 一致）。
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
 * 'YYYY-MM-DD' → 2026.10.15。
 * 英文頁的完整日期也寫成 2026.10.15（委託人 2026-10-15，D-C06）。
 */
export function date(iso: string, _l: Locale): string {
  return iso.replaceAll('-', '.');
}

/** 1,500；年份不要用這個（年份不加逗號） */
export const num = (n: number): string => n.toLocaleString('en-US');

/** 負數用 U+2212 */
export const signed = (n: number, digits = 2): string => (n < 0 ? '−' : '') + Math.abs(n).toFixed(digits);

/** 距離：952 m、1,900 m、2.5 km */
export const meters = (m: number): string => `${num(m)} m`;
export const km = (m: number): string => `${m / 1000} km`;
