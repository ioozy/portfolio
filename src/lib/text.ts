/**
 * 文字工具：字數上限的計算、標題斷行標記。
 * 契約：純函式，不依賴 Astro；schema、元件、測試共用。
 */

/** 標題斷行標記（spec §4、P-13）：寫在 YAML 同一行，例如「停工期成交價｜比復工後低約一成」 */
export const BREAK = '｜';

// 全形（East Asian Width = W／F）的主要範圍：CJK、注音、全形標點與全形英數
const WIDE =
  /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3FFFD}]/u;

/** 中文欄位的顯示寬度：全形 1、半形 0.5；斷行標記不計（spec §10） */
export function displayWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (ch === BREAK) continue;
    w += WIDE.test(ch) ? 1 : 0.5;
  }
  return w;
}

/** 英文欄位的字元數（以 code point 計）；斷行標記不計（spec §10） */
export function charCount(s: string): number {
  return [...s.replaceAll(BREAK, '')].length;
}

/** 依斷行標記拆成多行 */
export const lines = (s: string): string[] => s.split(BREAK);

/** `<title>` 與 og 文字：去掉斷行標記（spec §4） */
export const plain = (s: string): string => s.replaceAll(BREAK, '');

/** 「+」掃描（spec §9.2）：Metric.value 與內容欄位都不能用加號湊整 */
export const PLUS = /\d\s*[+＋]|萬\s*[+＋]/;

/** 欄位內是否有拉丁字母（直排題詞不放拉丁字母，spec §6.5） */
export const hasLatin = (s: string): boolean => /[A-Za-z]/.test(s);
