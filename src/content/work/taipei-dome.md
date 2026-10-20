---
# 大巨蛋（spec 7、9.3）。一律寫「共同作者」，不寫作者順序（D-C01）。
# 論文仍在期刊版權期間：只放完整引用、她自己的話寫的摘要、她自己重繪的圖（CLAUDE.md）。
# 論文的精確係數、標準誤、顯著水準不寫在網站上（D-C11）：正文、圖說、註腳一律只寫「約一成」。
kind: project
title: { zh: 臺北大巨蛋與周邊房價, en: The Taipei Dome and nearby housing prices } # TS 2.3 範例
# 大標＝論文題名（委託人 2026-10-19，D-C23）：中文取自下面 citation 的題名（不加書名號），英文題名還沒有（待補）。發現（停工期成交價比復工後低約一成）移到提問句的第二句與圖 2，不再是大標。
# A1 因果詞掃描（E-INT-23）：中文「影響」不在詞表裡；英文譯名含 “Impact of”（詞表有 impact of），所以只對「與 citation 題名完全相同的 headline」放行（中文取 citation.text 的〈…〉，英文取 citation.titleEn；src/lib/integrity.ts 的 scanCausal，tests/patterns.test.ts、tests/integrity.test.ts 守這一點）。其他地方的規則不變。
headline: { zh: 臺北大巨蛋對周邊房價的影響, en: The Impact of the Taipei Dome on Surrounding Housing Prices } # 英文是團隊翻譯的譯名（委託人 2026-10-19），不是期刊官方英文題名；對應 citation.titleEn
headlineMark: { zh: 周邊房價, en: Surrounding Housing Prices } # 中文頁螢光筆畫在「周邊房價」（ab2）；英文頁用草寫（Ballet）標出對應的詞
short: { zh: 大巨蛋, en: Taipei Dome } # 首頁作品區資料夾下的短名（ab2）
dek: { zh: 待補：導言 }
period: { start: 2025-04, end: 2025-10, verified: true } # 委託人 2026-10-19：實際參與 2025.04–06，後續修改 2025.07–10 → 研究期間 2025.04–2025.10（論文刊登是 2025.12，不是她的參與期間）
context: research
lenses: [place]
role: { zh: 共同作者：實價登錄清理、地理編碼與距離計算、迴歸, en: "Co-author: data cleaning, geocoding & distance, regression" } # spec 7、9.3
team: { size: 5, note: { zh: 5 人研究團隊（含指導教授）, en: 5-person team incl. advisor } } # TS 2.3
belongsTo: dome-research
tools: [re-cleaning, hedonic-regression, geocoding, excel]
metrics:
  # 委託人 2026-10-19（D-C11 同日）：「180 筆」只是從實價登錄平台抓來的樣本數，寫成樣本說明、不標「（團隊）」→ scope: data（卡片上說明在前：「樣本：實價登錄 180 筆」）
  - { value: "180", unit: { zh: 筆, en: sales }, label: { zh: "樣本：實價登錄", en: "Sample: actual-price registration" }, scope: data, verified: true, source: "src/data/dome/transactions.json（build 時檢查總數 180 與各期筆數）；來源：實價登錄平台（委託人 2026-10-19）" }
cover:
  figure: { zh: 1 篇, en: 1 paper } # spec 9.3
  role: { zh: 期刊論文共同作者, en: Journal paper co-author }
  note: { zh: 土地問題研究季刊 96 期 } # spec 6.2。英文刊名要官方寫法，委託人還沒給，不自己翻：英文頁不輸出這一行（/dev/pending 列出）
featured: 1
group: realestate # D-C29（委託人 2026-10-20）：不動產分析
page: true
plate:
  type: dome-dots
  caption: # R-12：方法事實（A6、A7），不是她的文案
    zh: 臺北大巨蛋周邊 180 筆住宅交易的位置，依直線距離與方位繪製；無底圖，位置近似。點＝樣本位置，不代表價格。
    en: Locations of 180 home sales around the Taipei Dome, plotted by straight-line distance and bearing; no base map, positions approximate. Dots mark sample locations, not prices.
locations:
  - { name: { zh: 臺北市信義區, en: "Xinyi, Taipei" }, city: Taipei, country: TW, precision: district }
case:
  template: research # R-11：研究模板
  origin: { zh: 課程期末報告, en: Final report for a course } # spec 7：「起源：課程期末報告」
  # 提問句（N-7）：「問題」的第一句若是問句，就是提問句，單獨用明體排在欄位第一塊；≤30 字，點名具體地方或對象，不用「我」（團隊作品，N-6）。
  # 定稿（PM、AD 105，2026-10-19；委託人 2026-10-16 授權團隊代寫）。期別用「復工至營運期」（N-10），第二句接結果；沒有因果詞。
  question: { zh: 大巨蛋周邊的停工期成交價，和復工至營運期差多少？控制物件條件後，停工期低約一成，計畫期也低約一成。, en: "How did construction-halt prices near the Taipei Dome compare with post-restart levels? After controlling for property characteristics, construction-halt prices ran about a tenth lower, and planning-period prices did too." }
  # 方法段主詞是團隊，不用「我」（N-6）；圖 1（樣本位置，不代表價格）與表 1 放在這一節，要在內文被引用
  approach: { zh: 待補：方法 }
  myPart: # spec 7、D-C01。規格列的角色寫完整 role（身分＋這三個動作，N-1），動作要和 role 同詞（E-INT-20；英文不分大小寫）。tools：她做這個動作用到的工具（N-9，首頁工具區的反查讀這裡）
    - { zh: 實價登錄清理, en: Data cleaning, tools: [re-cleaning] }
    - { zh: 地理編碼與距離計算, en: Geocoding & distance, tools: [geocoding, excel] } # 直線距離以 Excel 計算（spec 8.2 圖說的資料出處）
    - { zh: 迴歸, en: Regression, tools: [hedonic-regression] }
  decisions:
    - { zh: 待補：決策 }
  findings:
    - { zh: 待補：發現 }
  implication: { zh: 待補：對投資與開發的意涵 }
  limitation: { zh: 待補：限制 }
  next: { zh: 待補：下一步 }
  figures: [dome-dots, period-effects]
  # 論文刊登月份（審查 HR#8）：規格列的「參與期間」旁寫「論文刊登 2025.12」，避免把參與期間讀成研究期間；要和 citation.text 的（2025.12）一致（tests/answers.test.ts）
  published: 2025-12
  # 「計畫期」是論文用語的註腳在圖 2（src/data/dome/study.yaml 的 periods[plan].note），不在這裡重複
  # 完整引用（委託人 2026-10-19）：作者照期刊順序、原樣列出，不加粗；全站其他地方只寫「共同作者」（D-C01）。url＝期刊頁面，接在引用後面
  citation:
    text: 陳竹筠、蔡雅璦、顏培真、蘇沛恩、林左裕，〈臺北大巨蛋對周邊房價的影響〉，《土地問題研究季刊》第 96 期（2025.12），頁 62–76。
    titleEn: The Impact of the Taipei Dome on Surrounding Housing Prices # 譯名（團隊翻譯，非期刊官方英文題名）；英文頁的引用後面用方括號附上
    url: https://lawdata.com.tw/tw/detail.aspx?no=548518
---
