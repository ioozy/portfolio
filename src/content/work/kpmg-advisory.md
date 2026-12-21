---
# KPMG：兼職實習。只放工作類型與資產類型；不寫客戶、客戶產業、案名、件數、月份（spec §1）。
# 委託人 2026-10-19：職缺原名「KPMG 不動產顧問-實習生」，她是兼職實習 2025.07–2026.06，角色寫「協助」；團隊人數不公開（維持 withheld）；資產類型：商辦、廠房、住宅、土地。
# 職缺說明的工作內容：協助不動產估價報告複核作業的資料整理與分析；協助不動產市場趨勢研究與分析的資料蒐集；主管交辦的不動產議題分析簡報與書面。
kind: professional
org: { zh: KPMG, en: KPMG }
workTypes: # spec §1、8.4。英文是團隊忠實翻譯（D-C09，上線前簽核），受 workType 英文上限 30 字元限制
  - { zh: 估價報告書複核, en: Valuation report review }
  - { zh: 重大交易資料彙整, en: Major transaction compilation } # D-C103：和另外三項一樣用名詞
  - { zh: 顧問案資料整理與簡報, en: Advisory data prep and slides } # 委託人 2026-10-15 刪掉「的」（D-C03）
  - { zh: 市場趨勢研究資料蒐集, en: Market trend data collection } # 依職缺說明併入（委託人 2026-10-19：字數允許就併入）；10 字，剛好是 workType 的上限
assetTypes: # 委託人 2026-10-19（spec §17 #2）
  - { zh: 商辦, en: Offices }
  - { zh: 廠房, en: Factories }
  - { zh: 住宅, en: Housing } # D-C103：和另外三項一樣用名詞
  - { zh: 土地, en: Land }
short: { zh: KPMG 實習, en: KPMG internship } # title 的截短（審查 IA#4；tests/names.test.ts）。D-C148：跟著 title 拿掉兼職
folder: { zh: KPMG, en: KPMG } # 首頁資料夾的名字（委託人 2026-11-01，D-C59）
title: { zh: KPMG 不動產顧問實習, en: KPMG real estate advisory internship } # D-C148（委託人 2026-11-24）：大標拿掉「兼職」（英文同步拿掉 part-time）。 暫用 spec 6.5 的地層名稱，待確認。一件作品一個名字：選單、同時進行、下一件、工具反查、地層層名都用它
headline: { zh: 協助估價報告書複核，並彙整重大交易資料。, en: Assisted with valuation report reviews and compiled data on major transactions. } # D-C61：大標下面的一句發現句（原本是大標「協助估價報告書複核｜彙整重大交易」）。「協助」已確認（委託人 2026-10-16）；動詞取自 spec §1 的工作類型
headlineMark: { zh: 估價報告書複核, en: valuation report reviews } # D-C77：發現句的重點（實務頁的發現句畫螢光筆，中英文頁都是）
dek: { zh: 在 KPMG 不動產顧問實習一年，協助估價報告書複核、市場研究與重大交易資料彙整，物件涵蓋商辦、廠房、住宅與土地。, en: "A one-year internship in KPMG real estate advisory: valuation report reviews, market research and major transaction data." } # D-R39：只用已確認的事實（期間、四類工作、資產類型），不寫客戶；實務頁的導言只進 meta description。代寫，上線前簽核（D-C09）
period: { start: 2025-07, end: 2026-06, verified: true }
context: internship
lenses: [place] # TS 10.2：先用 v1 的指派
role: { zh: 協助複核與資料整理, en: Review support and data organization } # D-C103：和其他頁的角色一樣用名詞片語 # 同上（「協助」已確認；N-8）
skills: { zh: 估價報告複核、數據驗算與資料庫維護, en: "Valuation review, figure checks, database upkeep" } # D-C232：可轉移能力（PM 擬稿，待委託人確認）；取自這一頁的「我做的部分」與角色，不新增事實
team:
  size: withheld # 人數不公開（D-T17）。委託人 2026-10-19 確認：維持不公開；畫面顯示「人數不公開」，團隊列仍寫她在團隊裡的身分
  note: { zh: 協助正職同事, en: Assisting full-time colleagues } # 審查 IA#8（PM 決定）：不加團隊作品印章（KPMG 是專業工作，她是協助的實習生）；畫面「協助正職同事（人數不公開）」
belongsTo: kpmg
tools: [excel, power-bi, word, powerpoint, teams] # 委託人 2026-11-02（D-C79）：Microsoft 系列都有用
featured: 2
group: realestate # D-C29（委託人 2026-10-20）：不動產分析
page: true
plate:
  type: work-types
  caption: { zh: 依保密原則不揭露客戶與案名, en: Client and project names are withheld for confidentiality } # spec 8.4
cover:
  figure: { zh: 2025.07–2026.06, en: Jul 2025–Jun 2026 } # spec 6.2；英文期間一律「Jul 2025–Jun 2026」（R-07）
  role: { zh: KPMG 不動產顧問實習, en: KPMG real estate intern } # D-C149：拿掉兼職
  note: { zh: 估價報告書複核與交易資料, en: "Valuation report review, transaction data" } # D-R39：導讀說明只寫她做的工作類型（C-01）；取自 workTypes
photosHeading: { zh: 實習紀錄, en: From the internship } # D-C186：頁尾照片區的小標（委託人：不要叫「活動照片」，要專業一點，類似紀錄）
photos: # D-C186（委託人 2026-12-02）：她離職前在辦公室門口拍的照片；裁成橫式 4:3（留中間段：標誌與臨時識別證），原色、虛線選取框（frame），擺法照加拿大臺灣節頁
  - src: ../../assets/photos/kpmg-taipei-office.jpg
    alt: { zh: "KPMG 辦公室入口的標誌牆前，一隻手舉著 KPMG 臨時識別證", en: "A hand holding up a KPMG temporary permit in front of the KPMG logo wall at the office entrance" }
    caption: { zh: "KPMG 臺北辦公室", en: "KPMG Taipei office" }
    byMe: true # 她自己拍的：不印署名（委託人 2026-12-02）
    team: false
    layout: frame
locations:
  - { name: { zh: 臺北市, en: Taipei }, city: Taipei, country: TW, precision: city } # 委託人 2026-11-01：辦公室在台北 101；專業工作只寫到城市（S5，D-C62）
case:
  # 實務模板（R-11）：我做的部分、情境、主圖、成果（選填）、證據（選填）；沒有問題、決策、發現、限制、下一步（客戶案的決策屬團隊的私下決策，B13、S5）
  template: practice
  # 我做的部分（D-C141，委託人 2026-11-23）：取代 D-C38 以職缺說明為本的三條。複核＝完整檢查報告書撰寫內容與估價過程適宜性、數據與公式驗算、標的資料查核；
  # 重大交易＝公開資訊觀測站每月公告中與不動產交易相關的重大交易，後期每月抓最新資料、繼續整理同一個資料庫。前期用過 Power BI，委託人自評只碰過前期，文字不寫（工具列照 D-C79 保留）。
  # 「蒐集並整理市場趨勢研究資料」移出（仍在 workTypes）。英文是團隊忠實翻譯（D-C09，上線前簽核）；不寫客戶、案名
  myPart:
    - { zh: 檢查報告書內容與估價過程適宜性, en: Checked report content and whether the valuation process was sound }
    - { zh: 驗算數據與公式，查核標的資料, en: "Recalculated figures and formulas, and verified property data" }
    - { zh: 每月更新並清理重大交易資料庫, en: Updated and cleaned the major transaction database every month }
  # 情境：陳述句，不是問句（PM 2026-10-19：KPMG 能公開的只有期間與工作類型）。不寫客戶、案名
  # D-C144（委託人 2026-11-24）：照職缺說明（JD）的寫法敘述這份經歷，取代 D-C141 的兩句。「兼職實習」在這一段改寫「實習」（標題、封面仍寫兼職實習）；
  # 標的多數是商用不動產。沒有提問句，所以這一段用內文字級（Case.astro .situation-text:first-child，委託人選版本 2）。英文受 290 字元上限限制，資產類型照 assetTypes
  situationHeading: { zh: 實習任務, en: Internship duties } # D-C146（委託人 2026-11-24）：KPMG 頁的「情境」改名
  wideText: true # D-C163（委託人 2026-11-30 選甲）：桌面內文欄放寬到 c3–11、英文不自動斷字
  hideType: true # D-C148（委託人 2026-11-24）：大標下面的類型「實習」不印（大標已寫實習）
  hideFinding: true # D-C146：大標下面的發現句（headline）和情境段重疊，案例頁不印；首頁資料夾的說明仍用 headline
  situation: { zh: 於 KPMG 不動產顧問實習一年，協助正職同仁複核估價報告書，標的多為商用不動產，涵蓋商辦、廠房、住宅與土地；另彙整公開資訊觀測站每月公告的不動產重大交易並維護資料庫，支援顧問案簡報與市場研究的資料整理。, en: "As a one-year KPMG real estate advisory intern, I helped full-time colleagues review valuation reports for offices, factories, housing and land, mostly commercial. I also kept a monthly database of major property deals from Taiwan's MOPS and prepared data for advisory slides and research." }
  # 學到的（D-C163，委託人 2026-11-30）：中文是委託人自己寫的定稿（結尾的「如果...」是她刻意不講完、「不務正業？」的問號照原樣），不改字；
  # 唯一的增補是第二段的「以不動產為主、」（委託人選做法一：讓不動產當主軸，商業顧問是延伸，避免不動產讀者以為她要換跑道）。
  # 兩段，每段仍守 caption 上限（中文 120／英文 320）。英文是團隊忠實翻譯（D-C09，上線前簽核）。只寫她自己做的事與想法，不寫客戶、案名
  learned:
    - { zh: "在大學階段，除了本科系地政系的必修估價課程外，我也善用校內資源，額外選修了人工智慧、行銷、管理和傳播等多領域內容；課外活動中亦完成過活動企劃、社群經營和內容策展。我一直有點擔心自己興趣太廣、不務正業？也一直迷茫地尋找著能把這些都用上的工作。", en: "Besides required appraisal courses in land economics, I used campus resources to study AI, marketing, management, communication and more. Outside class I planned events, managed social media and curated content. Was I too scattered, neglecting my field? Worried and a bit lost, I kept looking for work that used it all." }
    - { zh: "在 KPMG 彙整重大交易資料、做初步市場分析時，我發現顧問相關產業似乎可以同時滿足我希望發揮不動產、市場分析和資料處理等多領域技能的想法，且這讓我開始去試想：如果以不動產為主、再加上行銷分析，這些能力有沒有機會在商業顧問產業裡結合起來？如果...", en: "While compiling major transaction data and doing first-pass market analysis at KPMG, I found that consulting seemed to let me use real estate, market analysis and data processing together. I began to wonder: with real estate at the core plus marketing analytics, could these skills come together in consulting? What if…" }
---
