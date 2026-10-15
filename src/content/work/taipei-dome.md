---
# 大巨蛋（spec 7、9.3）。一律寫「共同作者」，不寫作者順序（D-C01）。
# 論文仍在期刊版權期間：只放完整引用、她自己的話寫的摘要、她自己重繪的圖（CLAUDE.md）。
kind: project
title: { zh: 臺北大巨蛋與周邊房價, en: The Taipei Dome and Nearby Housing Prices } # TS 2.3 範例
headline: { zh: 停工期成交價｜比復工後低約一成, en: Halt-era sales｜about 10% below post-restart prices } # TS 2.3；英文依 D-P06 和中文同樣寫「約一成」
dek: { zh: 待補：導言 }
period: { start: 2025-02, end: 2025-12, verified: false } # TS 2.3 範例值，待查證（spec 9.3）
context: research
lenses: [place]
role: { zh: 共同作者：實價登錄清理、地理編碼與距離計算、迴歸, en: "Co-author: data cleaning, geocoding & distance, regression" } # spec 7、9.3
team: { size: 5, note: { zh: 5 人研究團隊（含指導教授）, en: 5-person team incl. advisor } } # TS 2.3
belongsTo: dome-research
tools: [re-cleaning, hedonic-regression, geocoding, excel]
metrics:
  - { value: "180", unit: { zh: 筆 }, label: { zh: 實價登錄樣本 }, scope: team } # AD 4.4；scope 待確認
cover:
  figure: { zh: 1 篇, en: 1 paper } # spec 9.3
  role: { zh: 期刊論文共同作者, en: Journal paper co-author }
  note: { zh: 土地問題研究季刊 96 期 } # spec 6.2
featured: 1
page: true
plate:
  type: dome-dots
  caption: { zh: 待補：首頁靜態版的簡短圖說 }
locations:
  - { name: { zh: 臺北市信義區, en: "Xinyi, Taipei" }, city: Taipei, country: TW, precision: district }
case:
  roleSummary: { zh: 共同作者, en: Co-author } # D-P05：三個動作已寫在「我做的部分」，規格列不重複
  origin: { zh: 課程期末報告 } # spec 7：「起源：課程期末報告」
  question: { zh: 待補：問題 }
  approach: { zh: 待補：方法 }
  myPart: # spec 7、D-C01
    - { zh: 實價登錄清理 }
    - { zh: 地理編碼與距離計算 }
    - { zh: 迴歸 }
  decisions:
    - { zh: 待補：決策 }
  findings:
    - { zh: 待補：發現 }
  implication: { zh: 待補：對投資與開發的意涵 }
  limitation: { zh: 待補：限制 }
  next: { zh: 待補：下一步 }
  figures: [dome-dots, period-effects]
  footnotes:
    - { zh: 待補：「計畫期」是論文用語的說明（寫法待委託人確認，spec 8.3） }
  # 已知：《土地問題研究季刊》第 96 期（2025.12），頁 62–76（spec §1）。作者照期刊原樣列出，不加粗。
  citation: { text: 待補：完整引用 }
---
