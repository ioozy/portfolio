---
# 加拿大：77 天時間條（2026.07.01–2026.09.15），標出多倫多展覽 8/28–30、溫哥華展覽 9/5–7（spec 8.4；委託人 2026-10-19 提供日期，畫法照 D-A29／D-A46）。
# 委託人 2026-10-19：兩檔展覽——多倫多 2026.08.28–30（Harbourfront Centre）、溫哥華 2026.09.05–07（市中心封街舉辦的臺灣節現場）。
#   她獨立策展的是其中一檔的《北台灣的紅磚年代展》，與李乾朗教授及一位建築師合作（只寫李乾朗教授，另一位不寫名字）；另一檔標團隊。
#   她不確定是哪一個城市的展，所以不指定城市：圖上兩檔都不標歸屬（events 不寫 scope），文字只寫「兩檔中有一檔」。
#   素材：10 面雙語展板、12 欄雙語小冊、Pancouver 刊登英文專訪。團隊：青年百億同梯 5 人（兩梯次，她那梯 3 人）。職稱維持「臺灣節策展見習」。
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
    - { label: { zh: 多倫多展覽, en: Toronto exhibition }, start: "2026-08-28", end: "2026-08-30" }
    - { label: { zh: 溫哥華展覽, en: Vancouver exhibition }, start: "2026-09-05", end: "2026-09-07" }
  caption:
    zh: 實習 77 天（2026.07.01–2026.09.15）。多倫多展覽在 Harbourfront Centre，溫哥華展覽在市中心封街舉辦的臺灣節現場；兩檔中有一檔是她獨立策展。
    en: "A 77-day internship (Jul 1–Sep 15, 2026). The Toronto exhibition was at Harbourfront Centre; the Vancouver exhibition was at the street-closure TAIWANfest site downtown. She curated one of the two on her own."
# venue.type：兩檔場地不同（Toronto 是展館、Vancouver 是封街現場），單一欄位寫不下；不填，場地寫在圖說（D-T16）
locations:
  - { name: { zh: 溫哥華, en: Vancouver }, city: Vancouver, country: CA, precision: city }
  - { name: { zh: 多倫多, en: Toronto }, city: Toronto, country: CA, precision: city }
case:
  # 團隊作品用實務模板（R-11，AD 40-G2）：決策容易寫到團隊的私下決定，所以沒有決策、發現這些節
  template: practice
  # 起源（委託人 2026-10-20）：「加拿大的實習是我錄取青年百億圓夢計劃」。字照她給的寫；官方中英文名稱（是否為「青年百億海外圓夢計畫」、英文怎麼寫）待她確認，英文頁不輸出
  origin: { zh: 錄取青年百億圓夢計劃 }
  # 動作 1、2 是委託人 2026-10-19 給的事實（只寫李乾朗教授，另一位建築師不寫名字）；動作 3 要她自己寫
  # 展覽的英文名稱與李乾朗教授的英文拼法委託人沒有給，先不寫英文（不自己翻）
  myPart: [{ zh: 獨立策展《北台灣的紅磚年代展》 }, { zh: 與李乾朗教授合作 }, { zh: 待補：動作 3 }]
  # 提問句定稿（PM、AD 105，2026-10-19）：只用到兩檔展覽與臺灣節。提問句之後的情境句：團隊代寫稿，她上線前簽核（D-C09）；不指定城市
  # 成果（委託人 2026-10-19）：10 面雙語展板、12 欄雙語小冊、Pancouver 刊登英文專訪。這批素材是哪一檔、誰做的，委託人沒有說，所以標團隊；專訪沒有網址，先寫在成果，不放證據連結
  outcomes:
    - { text: { zh: 10 面雙語展板、12 欄雙語小冊, en: 10 bilingual panels and a 12-column bilingual booklet }, basis: { zh: 展覽素材, en: Exhibition materials }, scope: team, verified: true, source: 委託人 2026-10-19 回覆（個人紀錄） }
    - { text: { zh: Pancouver 刊登英文專訪, en: Pancouver published an English interview }, scope: team, verified: true, source: 委託人 2026-10-19 回覆（專訪網址待補，補上後可加進 evidence） }
  situation: { zh: 臺灣節的兩檔展覽，寫給誰看？兩檔中有一檔，《北台灣的紅磚年代展》由我獨立策展，與李乾朗教授合作；另一檔為團隊作品。, en: "Who were the two TAIWANfest exhibitions written for? I was the sole curator of one of the two; the other was a team effort." }
---
