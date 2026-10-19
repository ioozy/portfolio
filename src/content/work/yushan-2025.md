---
# 雨山祭：團隊作品，標「團隊作品＋我的角色」（CLAUDE.md）。
# 委託人 2026-10-16 補的事實：
#   第一屆 2023.02–2023.09 她是活動組員（地層的一段，roles.yaml yushan-member；本頁寫的是第二屆）；
#   第二屆 2024.06–2025.06 她是活動組長，和另一位活動組長一起擔任活動組所有活動的 PM 與企劃；
#   前期的活動規劃與架構由兩位組長共同完成，組員負責後續的活動執行（寫情境、我做的部分時照這個分工，不要把組員的執行寫成她做的）。
kind: project
title: { zh: 雨山祭 2025 活動企劃 } # 暫用 AD 4.4 草稿，待確認
headline: { zh: 待補：發現句 }
dek: { zh: 待補：導言 }
period: { start: 2024-06, end: 2025-06, verified: true } # 委託人 2026-10-16：第二屆活動組長的任期（roles.yaml yushan-lead 同）
context: extracurricular
lenses: [story, place] # TS 10.2：先用 v1 的指派
role: { zh: 活動組長：與另一位組長共同擔任活動組 PM 與企劃 } # 委託人 2026-10-16。規格列寫完整 role（身分＋動作），動作和「我做的部分」同詞（N-1；實務頁 integrity 不比，tests/facts.test.ts 比）；23／24 字寬
team: { note: { zh: 雨山祭活動組 } } # 團隊是活動組，不是全雨山祭（委託人 2026-10-16）。人數（size）還不知道，正式版會擋下（E-INT-04）
belongsTo: yushan-lead
featured: 3
page: true
plate: { type: stakeholder-dots, caption: { zh: 待補：各類型件數的出處 } } # P-10；圖說寫出件數與出處（spec 8.4）
stakeholders: # 計數點陣的資料（P-10）；各類各自標單位與件數，不加總（D-T16）；數字待委託人確認
  - { type: crew, count: 9, scope: mine, verified: false } # spec 6.2 的例子；待委託人確認數字與出處（verified: true 要寫 source）
  - { type: volunteer, count: 21, scope: mine, verified: false } # spec 6.2 的例子；待委託人確認數字與出處（verified: true 要寫 source）
  # 攤位、店家（委託人 2026-10-16）：歸屬已確認——她帶的活動組一起完成的團隊成果，不是全雨山祭，所以 scope: team（畫面標「（團隊）」）。
  # 出處還沒提供，也不知道 29 家店家有沒有算在 74 攤裡：維持 verified: false、不寫 source；正式版照 D-T16 擋下（E-INT-22），拿到出處再改 true 並寫 source。兩組不加總。
  - { type: stall, count: 74, scope: team, verified: false } # AD 4.4 草稿；歸屬＝活動組（已確認），出處待補
  - { type: shop, count: 29, scope: team, verified: false } # AD 4.4 草稿；歸屬＝活動組（已確認），出處待補；與 74 攤是否重疊待確認（A11）
cover:
  figure: { zh: 待補：分項計數 } # spec 6.2：例「組員 9、志工 21」，措辭後補，不用「+」
  role: { zh: 雨山祭活動組長 }
locations:
  - { name: { zh: 臺北市文山區 }, city: Taipei, country: TW, precision: district } # AD 4.4「文山區店家」；待確認
case:
  # 團隊作品用實務模板（R-11，AD 40-G2）：決策容易寫到團隊的私下決定，所以沒有決策、發現這些節
  template: practice
  # 動作 1 是委託人 2026-10-16 給的事實（18／18 字寬）。動作 2、3 要她自己寫；寫了之後 role 也要含這兩個動作（同詞），
  # 但 role 上限 24 字寬、目前已用 23：到時要把動作 1 縮短，或請 AD 重新分配 role 與動作的字數。
  myPart: [{ zh: 與另一位組長共同擔任活動組 PM 與企劃 }, { zh: 待補：動作 2 }, { zh: 待補：動作 3 }]
  # 提問句定稿（PM、AD 105，2026-10-19）：主詞是活動組，不寫誰負責招商，也不寫 74、29。提問句之後的情境句還沒寫
  situation: { zh: 雨山祭活動組招商時，攤商與店家要看到什麼？, en: "When the events team recruited vendors, what did stalls and shops need to see?" }
---
