/**
 * 退路開關（docs/maintenance.md §1、spec §15）。壞掉時改這裡的一個值，網站照常上線，資料不會錯。
 * integrity、dome、privacy-scan 刻意不給開關。
 * 目前骨架階段，下列模組還沒實作；開關先放好，模組完成時讀取。
 */
export default {
  /** false → 中文標題改用系統明體，版面不變 */
  fonts: { cjkSubset: true },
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
  /**
   * Google Search Console 的網站驗證碼（D-C84，委託人 2026-11-02 提供）：Head 輸出 <meta name="google-site-verification">。
   * 這不是密碼：Google 本來就要它公開在首頁上。留空＝不輸出。Bing 從 Search Console 匯入，不另外驗證。
   */
  googleSiteVerification: 'w75kmfn7YO1RVAflo5m2N8lF7Tsx9k4GDGJfGUxOOW8',
};
