/**
 * 退路開關（docs/maintenance.md §1、spec §15）。壞掉時改這裡的一個值，網站照常上線，資料不會錯。
 * integrity、dome、privacy-scan 刻意不給開關。
 * 目前骨架階段，下列模組還沒實作；開關先放好，模組完成時讀取。
 */
export default {
  /** false → 中文標題改用系統明體，版面不變 */
  fonts: { cjkSubset: true },
  /** 'off' → 只留按鈕與件數，篩選功能照常 */
  venn: 'on' as 'on' | 'off',
  /** spec 6.5：只實作 rows */
  strata: { mode: 'rows' as const },
  /** 'static' → 全站共用一張預設 og 圖 */
  og: 'generated' as 'generated' | 'static',
  /** Vercel Web Analytics：只在正式版載入（spec 14、P-14） */
  analytics: true,
  /** 頁尾「版本」（AD 4.4：第 2 版） */
  edition: 2,
};
