---
# 加拿大：77 天時間條（2026.07.01–2026.09.15），標出兩地臺灣節的展期（多倫多 8/28–30、溫哥華 9/5–7）。
# 事實來源（委託人 2026-10-20 提供計畫簡章與成果報告；D-C41）：
#   計畫：教育部青年發展署「青年百億海外圓夢基金計畫」海外翱翔組，I-5-4 加拿大藝文特攻；見習機構 加拿大亞裔活動協會（ACSEA）；見習名額 3 名。
#   兩檔展覽是兩個主題，兩檔都在多倫多（Harbourfront Centre）與溫哥華（溫哥華美術館周邊、Granville Street）兩地的臺灣節展出（以前的「多倫多展覽／溫哥華展覽」是誤解）：
#     《北台灣的紅磚年代》（The Red Brick Era of Northern Taiwan）：她獨立負責企劃、史料考證、四個展區的中英雙語展板、四面十二欄中英對照小冊（編輯與翻譯）；與李乾朗教授及一位建築師合作（只寫李乾朗教授，另一位不寫名字，委託人 2026-10-19）。
#     《從蘇格蘭格紋，探索加拿大與台灣的文化符號》（From Tartan to Floral Fabric: Cultural Symbols or Stereotypes?）：與另一位實習生共同策展；十面中英雙語展板。團隊作品，不寫對方名字。
#   Pancouver 英文專訪：她獨立撰寫，2026-09-22 刊登（網址在 evidence）。
#   成果報告裡的個資（身分證字號、出生日期、電話）、經費、協會內部的決策與檢討不放進 repo（CLAUDE.md）。
#   還沒有：官方英文名稱（青年百億、ACSEA 全名）、李乾朗教授的英文拼法——不自己翻，英文頁不輸出。
kind: project
short: { zh: 加拿大臺灣節, en: Canada TAIWANfest } # 首頁作品區資料夾下的短名（ab2）。title 補好之後，短名要是 title 的截短（審查 IA#4；tests/names.test.ts）
title: { zh: 待補：作品標題 } # 名稱由委託人確認（審查 IA#4）。還沒補時，卡片、選單、同時進行、下一件用角色當標題（src/lib/pending.ts 的 displayTitle）
headline: { zh: 待補：發現句 }
dek: { zh: 待補：導言 }
period: { start: 2026-07, end: 2026-09, verified: true } # spec 8.4：2026.07.01–2026.09.15，共 77 天（時間條 plate 用完整日期）
context: internship # D-C07
lenses: [story, people] # TS 10.2：先用 v1 的指派
role: { zh: 策展見習：獨立策展兩檔中的一檔, en: "Curatorial intern: sole curator of one of two exhibitions" } # 英文暫用，待委託人確認（c-11）
team: { size: 5, note: { zh: 青年百億同梯 5 人（兩梯次） } } # 委託人 2026-10-19：同梯錄取的青年百億共 5 人，兩梯次，她那梯 3 人；團隊欄照她給的字。「青年百億」的官方英文寫法委託人還沒給，不自己翻（審查修正 2026-10-20，PM 決定）：英文頁不輸出這一列，/dev/pending 列出
belongsTo: acsea
featured: 5
group: communication # D-C29（委託人 2026-10-20）：溝通與企劃
page: true
plate:
  type: timeline # 完整日期要加引號（YAML 會把沒加引號的日期讀成日期物件）
  start: "2026-07-01"
  end: "2026-09-15"
  events:
    - { label: { zh: 多倫多臺灣節, en: Toronto TAIWANfest }, start: "2026-08-28", end: "2026-08-30" } # 兩檔展覽兩地都有展出（D-C41）：標的是臺灣節的展期，不是某一檔展覽
    - { label: { zh: 溫哥華臺灣節, en: Vancouver TAIWANfest }, start: "2026-09-05", end: "2026-09-07" }
  caption:
    zh: 實習 77 天（2026.07.01–2026.09.15）。兩檔展覽都在多倫多（Harbourfront Centre）與溫哥華（市中心封街的臺灣節現場）展出；《北台灣的紅磚年代》由她獨立策展，另一檔與另一位實習生共同策展。
    en: "A 77-day internship (Jul 1–Sep 15, 2026). Both exhibitions were shown at TAIWANfest in Toronto (Harbourfront Centre) and in downtown Vancouver; she was the sole curator of The Red Brick Era of Northern Taiwan and co-curated the other with a fellow intern."
# venue.type：兩檔場地不同（Toronto 是展館、Vancouver 是封街現場），單一欄位寫不下；不填，場地寫在圖說（D-T16）
locations:
  - { name: { zh: 溫哥華, en: Vancouver }, city: Vancouver, country: CA, precision: city }
  - { name: { zh: 多倫多, en: Toronto }, city: Toronto, country: CA, precision: city }
case:
  # 團隊作品用實務模板（R-11，AD 40-G2）：決策容易寫到團隊的私下決定，所以沒有決策、發現這些節
  template: practice
  # 起源（委託人 2026-10-20，D-C39、D-C41）：她錄取青年百億海外圓夢基金計畫才有這份見習
  origin: { zh: 錄取青年百億海外圓夢基金計畫 } # 官方名稱取自計畫簡章（教育部青年發展署，海外翱翔組）；英文名稱委託人還沒給，英文頁不輸出
  # 動作 1、2 是委託人 2026-10-19 給的事實（只寫李乾朗教授，另一位建築師不寫名字）；動作 3 取自她的成果報告（報導由她獨立撰寫），D-C41，上線前請她簽核
  # 展名照成果報告改成《北台灣的紅磚年代》（沒有「展」字）；英文展名取自成果報告。李乾朗教授的英文拼法還沒有，動作 2 先不寫英文（英文頁只列 1、3）
  myPart:
    - { zh: 獨立策展《北台灣的紅磚年代》, en: Sole curator of The Red Brick Era of Northern Taiwan }
    - { zh: 與李乾朗教授合作 }
    - { zh: 獨立撰寫 Pancouver 英文專訪, en: Wrote an English feature published by Pancouver }
  # 提問句定稿（PM、AD 105，2026-10-19）：只用到兩檔展覽與臺灣節。提問句之後的情境句：團隊代寫稿，她上線前簽核（D-C09）；不指定城市
  # 成果（成果報告，委託人 2026-10-20；D-C41）：小冊與專訪是她自己的（mine）；十面展板是共同策展那一檔的（team）
  outcomes:
    - { text: { zh: 四面十二欄中英對照展覽小冊, en: A 4-panel, 12-column bilingual exhibition booklet }, basis: { zh: 獨立策展的那一檔, en: The exhibition she curated alone }, scope: mine, verified: true, source: 成果報告書（委託人 2026-10-20 提供） }
    - { text: { zh: 十面中英雙語展板, en: 10 bilingual exhibition panels }, basis: { zh: 與另一位實習生共同策展, en: Co-curated with a fellow intern }, scope: team, verified: true, source: 成果報告書（委託人 2026-10-20 提供） }
    - { text: { zh: Pancouver 刊登英文專訪, en: English feature published by Pancouver }, basis: { zh: 2026.09.22 刊登, en: Published Sep 22, 2026 }, scope: mine, verified: true, source: 成果報告書（委託人 2026-10-20 提供）；網址在 evidence }
  evidence:
    - { label: { zh: Pancouver 專訪（英文）, en: Pancouver feature }, href: "https://pancouver.ca/a-people-whose-name-means-guest-welcome-visitors-to-hakka-house-in-vancouvers-chinatown/", kind: press }
  situation: { zh: 臺灣節的兩檔展覽，寫給誰看？《北台灣的紅磚年代》由我獨立策展，與李乾朗教授合作；另一檔與另一位實習生共同策展。, en: "Who were the two TAIWANfest exhibitions written for? I was the sole curator of The Red Brick Era of Northern Taiwan and co-curated the other with a fellow intern." }
---
