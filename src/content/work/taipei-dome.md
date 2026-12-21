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
short: { zh: 大巨蛋, en: Taipei Dome } # title 的截短（審查 IA#4）
folder: { zh: 期刊論文, en: Journal paper } # 首頁資料夾的名字（委託人 2026-11-01，D-C59：「大巨蛋」太抽象）
dek: { zh: "以 180 筆實價登錄住宅交易比較三個時期，停工期與計畫期的成交價均較復工至營運期低約一成，未排除整體房市走勢。", en: "In 180 Dome-area home sales, halt- and planning-period prices were about a tenth below post-restart levels; market trends are not separated." } # D-C226：發現（約一成）提到導言（委託人 2026-12-12）。D-C52：切入點取自她們的課堂簡報（「聚焦大巨蛋曾發生過的爭議事件」「2015 年停工爭議」；委託人 2026-10-21 指定參考），簡報的數字與係數是舊的、不用；期別照論文（D-C46）
period: { start: 2025-04, end: 2025-10, verified: true } # 委託人 2026-10-19：實際參與 2025.04–06，後續修改 2025.07–10 → 研究期間 2025.04–2025.10（論文刊登是 2025.12，不是她的參與期間）
context: research
lenses: [place]
role: { zh: 共同作者：實價登錄清理、地理編碼與距離計算、迴歸, en: "Co-author: data cleaning, geocoding & distance, regression" } # spec 7、9.3
skills: { zh: 交易資料清理、地理編碼與迴歸分析, en: "Sales data cleaning, geocoding, regression analysis" } # D-C232：可轉移能力（PM 擬稿，待委託人確認）；取自這一頁的「我做的部分」與角色，不新增事實
team: { size: 5, note: { zh: 5 人研究團隊（含指導教授）, en: 5-person team incl. advisor } } # TS 2.3
belongsTo: dome-research
tools: [re-cleaning, hedonic-regression, geocoding, excel]
metrics:
  # 委託人 2026-10-19（D-C11 同日）：「180 筆」只是從實價登錄平台抓來的樣本數，寫成樣本說明、不標「（團隊）」→ scope: data（卡片上說明在前：「樣本：實價登錄 180 筆」）
  - { value: "180", unit: { zh: 筆, en: sales }, label: { zh: "樣本：實價登錄", en: "Sample: actual-price registration" }, scope: data, verified: true, source: "src/data/dome/transactions.json（build 時檢查總數 180 與各期筆數）；來源：實價登錄平台（委託人 2026-10-19）" }
cover:
  figure: { zh: 2025.12 刊登, en: Published Dec 2025 } # 委託人 2026-11-03（D-C102）：原本「1 篇」和角色欄「期刊論文共同作者」重複，改寫刊登月份（和 published、citation 的 2025.12 一致）
  role: { zh: 期刊論文共同作者, en: Journal paper co-author }
  note: { zh: 土地問題研究季刊 96 期, en: "Land Issues Research Quarterly, No. 96" } # spec 6.2。期刊沒有官方英文刊名（期刊頁面、華藝都沒有），委託人 2026-10-21 請團隊翻譯（D-C51）：英文是譯名
featured: 1
group: realestate # D-C29（委託人 2026-10-20）：不動產分析
page: true
plate:
  type: dome-dots
  caption: # R-12：方法事實（A6、A7），不是她的文案
    zh: 臺北大巨蛋周邊 180 筆住宅交易的位置，依直線距離與方位繪製；無底圖，位置近似。點＝樣本位置，不代表價格。
    en: Locations of 180 home sales around the Taipei Dome, plotted by straight-line distance and bearing; no base map, positions approximate. Dots mark sample locations, not prices.
locations:
  - { name: { zh: 場館：信義區；交易樣本：信義、松山、大安, en: "Venue: Xinyi; sales: Xinyi, Songshan, Da'an" }, city: Taipei, country: TW, precision: district } # D-C151（委託人 2026-11-25）：場館位置和交易樣本的範圍分開寫（外部健檢）
case:
  template: research # R-11：研究模板
  approachTerms: { zh: [實價登錄, 特徵價格模型, 直線距離], en: [hedonic model, distance to the Dome] } # D-C78：方法段裡用到的資料與方法畫細線，對應首頁「方法與工具」的不動產分析（英文方法段沒有提到實價登錄）
  origin: { zh: 課程期末報告, en: Final report for a course } # spec 7：「起源：課程期末報告」
  # 提問句（N-7）：「問題」的第一句若是問句，就是提問句，單獨用明體排在欄位第一塊；≤30 字，點名具體地方或對象，不用「我」（團隊作品，N-6）。
  # 定稿（PM、AD 105，2026-10-19；委託人 2026-10-16 授權團隊代寫）。期別用「復工至營運期」（N-10），第二句接結果；沒有因果詞。
  # D-C222（委託人 2026-12-12 選收斂版）：提問句只留問句，結果只在「發現」寫一句
  question: { zh: 大巨蛋周邊的停工期成交價，和復工至營運期差多少？, en: "How did construction-halt prices near the Taipei Dome compare with post-restart levels?" }
  # 方法段主詞是團隊，不用「我」（N-6）；圖 1（樣本位置，不代表價格）與表 1 放在這一節，要在內文被引用
  # D-C46：依刊登版論文的研究方法用自己的話寫（不抄原文、不放係數表與敘述統計表）；資料來源寫在圖 1 圖說，英文這裡不重複
  approach: { zh: "研究團隊從實價登錄取出大巨蛋周邊 2012.08–2025.03 的 180 筆住宅交易，分布在信義、松山、大安三區（圖 1）；以特徵價格模型控制物件條件、區位與到大巨蛋的直線距離，比較三個時期（圖 2）的成交價。論文仍在期刊版權期間，樣本篩選與模型設定的細節請見期刊原文。", en: "The team took 180 home sales near the Dome (Aug 2012–⁠Mar 2025) in Xinyi, Songshan and Da'an (Fig. 1). A hedonic model controlled for property traits, location and distance to the Dome to compare prices across three periods (Fig. 2). The paper is under journal copyright; sampling and model details are in the article." } # D-C151（委託人 2026-11-25）：論文還在期刊版權期間，方法只寫概述，不列完整的控制變數與道路服務水準（spec 版權界線）；細節請讀者看期刊原文
  myPart: # spec 7、D-C01。規格列的角色寫完整 role（身分＋這三個動作，N-1），動作要和 role 同詞（E-INT-20；英文不分大小寫）。tools：她做這個動作用到的工具（N-9，首頁工具區的反查讀這裡）
    - { zh: 實價登錄清理, en: Data cleaning, tools: [re-cleaning] }
    - { zh: 地理編碼與距離計算, en: Geocoding & distance, tools: [geocoding] } # 論文：Google Maps Geocoding API 轉座標、Places API 確認位置、Haversine 公式算直線距離（JavaScript）；不是 Excel（D-C46）
    - { zh: 迴歸, en: Regression, tools: [hedonic-regression, excel] } # 論文：以 Excel 做多元線性迴歸（D-C46）
  # D-C46：決策＝研究團隊在論文裡公開的分析設定；發現、限制、意涵、下一步依論文改寫。不寫係數、顯著水準（D-C11），只寫「約一成」；沒有因果詞（A1）
  decisions:
    - { zh: "以實價登錄上路、停工令、重發建照切分三期", en: "Split periods at registration launch, halt order and new permit" } # D-C102：和另外兩條一樣用動詞開頭
  findings:
    # D-C222（委託人 2026-12-12 選收斂版）：只留一句主要發現；第二條（三期中停工期最低）拿掉，精確數值導向期刊
    - { zh: "控制物件條件後，停工期與計畫期的成交價都比復工至營運期低約一成；精確數值與顯著性請見期刊原文。", en: "After controlling for property traits, halt- and planning-period prices were about a tenth below post-restart levels; exact values and significance are in the article." }
  implication: { zh: "重大建設停擺的期間，周邊成交價可能偏低；估價或開發評估遇到建設延宕時，可以把這段期間分開看。這是相關，不是因果，不能直接拿來預測或當作投資建議。", en: "Prices near a major project may sit lower while it is stalled, so a valuation or feasibility study can treat a delay period separately. This shows an association only; it is not a forecast or investment advice." }
  limitation: { zh: "沒有對照區，也沒有控制整體房市走勢，期別差異不能全歸給大巨蛋。", en: "No comparison area and no market-trend control, so the gaps may also reflect wider market changes." } # 論文本身寫到「房價受通膨與自然增值影響應隨時間上升」，但模型沒有控制市場走勢；也沒有對照區
  next: { zh: "加入對照區與房價指數，分開大巨蛋與整體市場的變化。", en: "Add a comparison area and a price index to separate the Dome from the wider market." }
  # D-C222（委託人 2026-12-12）：圖 1 由 180 點距離方位圖改成研究流程（她負責的步驟標出來），圖 2 由照論文估計值畫高低的時期效果改成期別時間軸（只畫期別與公開事件）；表 1 收掉
  figures: [dome-process, period-timeline]
  process:
    - { step: { zh: 取得交易資料, en: Pull sales records }, detail: { zh: 實價登錄平台上，大巨蛋 2.5 km 內的住宅交易, en: "Home sales within 2.5 km of the Dome, from Taiwan's actual-price registration (實價登錄)" } }
    - { step: { zh: 實價登錄清理, en: Data cleaning }, detail: { zh: 整理成 2012.08–2025.03 的 180 筆樣本, en: "Narrowed to 180 sales, Aug 2012–Mar 2025" }, mine: true }
    - { step: { zh: 地理編碼與距離計算, en: Geocoding & distance }, detail: { zh: Google Maps API 轉成座標，再用 Haversine 公式算到大巨蛋的直線距離, en: "Google Maps API for coordinates, then the Haversine formula for straight-line distance to the Dome" }, mine: true }
    - { step: { zh: 切分三期, en: Split into periods }, detail: { zh: 以實價登錄上路、停工令、重發建照為界（圖 2）, en: "At registration launch, the halt order and the new permit (Fig. 2)" } }
    - { step: { zh: 迴歸, en: Regression }, detail: { zh: 特徵價格模型，在 Excel 跑多元線性迴歸, en: "Hedonic model, run as a multiple linear regression in Excel" }, mine: true }
  # 論文刊登月份（審查 HR#8）：規格列的「參與期間」旁寫「論文刊登 2025.12」，避免把參與期間讀成研究期間；要和 citation.text 的（2025.12）一致（tests/answers.test.ts）
  published: 2025-12
  # 「計畫期」是論文用語的註腳在圖 2（src/data/dome/study.yaml 的 periods[plan].note），不在這裡重複
  # 完整引用（委託人 2026-10-19）：作者照期刊順序、原樣列出，不加粗；全站其他地方只寫「共同作者」（D-C01）。url＝期刊頁面，接在引用後面
  citation:
    text: 陳竹筠、蔡雅璦、顏培真、蘇沛恩、林左裕，〈臺北大巨蛋對周邊房價的影響〉，《土地問題研究季刊》第 96 期（2025.12），頁 62–76。
    titleEn: The Impact of the Taipei Dome on Surrounding Housing Prices # 譯名（團隊翻譯，非期刊官方英文題名）；英文頁的引用後面用方括號附上
    url: https://lawdata.com.tw/tw/detail.aspx?no=548518
---
