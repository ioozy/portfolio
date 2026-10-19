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
  /**
   * 「索取履歷」的外部表單網址（D-C10）。留空字串（目前）＝頂列與頁尾的按鈕指向首頁內的「索取履歷」區塊（用網站自己的表單，D-C16）。
   * 填了網址＝按鈕改連到那個外部表單。履歷 PDF 不公開放在網頁上，所以沒有 PDF 連結。
   */
  resumeRequestUrl: '',
};
