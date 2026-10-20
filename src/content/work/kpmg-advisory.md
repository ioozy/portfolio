---
# KPMG：兼職實習。只放工作類型與資產類型；不寫客戶、客戶產業、案名、件數、月份（spec §1）。
# 委託人 2026-10-19：職缺原名「KPMG 不動產顧問-實習生」，她是兼職實習 2025.07–2026.06，角色寫「協助」；團隊人數不公開（維持 withheld）；資產類型：商辦、廠房、住宅、土地。
# 職缺說明的工作內容：協助不動產估價報告複核作業的資料整理與分析；協助不動產市場趨勢研究與分析的資料蒐集；主管交辦的不動產議題分析簡報與書面。
kind: professional
org: { zh: KPMG, en: KPMG }
workTypes: # spec §1、8.4
  - { zh: 估價報告書複核 }
  - { zh: 重大交易資料彙整 }
  - { zh: 顧問案資料整理與簡報 } # 委託人 2026-10-15 刪掉「的」（D-C03）
  - { zh: 市場趨勢研究資料蒐集 } # 依職缺說明併入（委託人 2026-10-19：字數允許就併入）；10 字，剛好是 workType 的上限
assetTypes: # 委託人 2026-10-19（spec §17 #2）
  - { zh: 商辦, en: Offices }
  - { zh: 廠房, en: Factories }
  - { zh: 住宅, en: Residential }
  - { zh: 土地, en: Land }
short: { zh: KPMG 兼職實習 } # 首頁作品區資料夾下的短名（ab2）
title: { zh: KPMG 不動產顧問兼職實習 } # 暫用 spec 6.5 的地層名稱，待確認
headline: { zh: 協助估價報告書複核｜彙整重大交易 } # 「協助」已確認（委託人 2026-10-16：她是協助的實習生，跟正職同事學習），拿掉〔未查證〕；動詞取自 spec §1 的工作類型
dek: { zh: 待補：導言 }
period: { start: 2025-07, end: 2026-06, verified: true }
context: internship
lenses: [place] # TS 10.2：先用 v1 的指派
role: { zh: 協助複核與資料整理 } # 同上（「協助」已確認；N-8）
team:
  size: withheld # 人數不公開（D-T17）。委託人 2026-10-19 確認：維持不公開；畫面顯示「人數不公開」，團隊列仍寫她在團隊裡的身分
  note: { zh: 待補：團隊 }
belongsTo: kpmg
featured: 2
page: true
plate:
  type: work-types
  caption: { zh: 依保密原則不揭露客戶與案名 } # spec 8.4
cover:
  figure: { zh: 2025.07–2026.06, en: Jul 2025–Jun 2026 } # spec 6.2；英文期間一律「Jul 2025–Jun 2026」（R-07）
  role: { zh: KPMG 不動產顧問兼職實習 }
  note: { zh: 待補：說明 }
locations:
  - { name: { zh: 待補：城市 }, city: Taipei, country: TW, precision: city } # 待確認
case:
  # 實務模板（R-11）：我做的部分、情境、主圖、成果（選填）、證據（選填）；沒有問題、決策、發現、限制、下一步（客戶案的決策屬團隊的私下決策，B13、S5）
  template: practice
  myPart: [{ zh: 待補：動作 1 }, { zh: 待補：動作 2 }, { zh: 待補：動作 3 }]
  # 情境句定稿（PM 修改，2026-10-19）：陳述句，不是問句（KPMG 能公開的只有期間與工作類型，用問句的答案就是那張三線表）。不寫客戶、案名
  # 工作類型併入「市場趨勢研究資料蒐集」之後是四類，句中的數字跟著改（2026-10-19）
  situation: { zh: 兼職實習期間，跟著正職同事協助四類工作。, en: "As a part-time intern, I assisted full-time colleagues with four types of work." }
---
