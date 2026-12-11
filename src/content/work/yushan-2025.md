---
# 雨山祭：團隊作品，標「團隊作品＋我的角色」（CLAUDE.md）。
# D-C209（委託人 2026-12-11）：作品頁涵蓋兩屆，底下五個專案頁分兩階段（組長在前）：src/content/projects/yushan-*.md。規格列的角色、團隊、我的部分仍是第二屆（組長）。
# 委託人 2026-10-16 補的事實：
#   第一屆 2023.02–2023.09 她是活動組員（地層的一段，roles.yaml yushan-member；本頁寫的是第二屆）；
#   第二屆 2024.06–2025.06 她是活動組長，和另一位活動組長一起擔任活動組所有活動的 PM 與企劃；
#   前期的活動規劃與架構由兩位組長共同完成，組員負責後續的活動執行（寫情境、我做的部分時照這個分工，不要把組員的執行寫成她做的）。
kind: project
short: { zh: 雨山祭, en: NCCU Music Festival } # 首頁作品區資料夾下的短名（ab2）。短名只能是 title 的截短（審查 IA#4）
title: { zh: 雨山祭, en: NCCU Music Festival } # D-C209（委託人 2026-12-11 同意架構）：一頁涵蓋兩屆，標題改成活動名（同 104 改成「104人力銀行」，D-C188）；原本「雨山祭 2025 活動企劃」
headline: { zh: 前導活動的一番賞串起政大周邊店家，讓音樂節從校園走進街道。, en: A pre-festival prize draw with shops near campus took the festival into the neighborhood. } # D-C61（原本是大標「讓音樂節走出校園｜走進街道」，D-C57）：她計畫申請書 1.6.3 的小標「讓音樂節走出校園，走進街道」，加上是什麼活動做到的
dek: { zh: 第一屆擔任活動組員；第二屆和另一位組長共同帶領活動組，規劃北流產學合作、大兵市集、一番賞等前導活動。, en: "Events team member in year one; in year two, co-led the events team and planned an industry workshop, a market partnership and a prize draw." } # D-C209：兩屆都寫；前導活動取自她的計畫申請書 1.6.1–1.6.4（委託人 2026-12-11 提供）
period: { start: 2023-02, end: 2025-06, verified: true } # D-C209：涵蓋兩屆＝第一屆活動組員 2023.02–09（roles.yaml yushan-member）到第二屆活動組長 2024.06–2025.06（yushan-lead）；委託人 2026-10-16 給的期間
context: extracurricular
lenses: [story, place] # TS 10.2：先用 v1 的指派
role: { zh: 活動組長：與另一位組長共同擔任活動組 PM 與企劃, en: "Events Team Co-Lead: co-PM and co-planner" } # 委託人 2026-10-16。英文 Events Lead（審查 IA#15：雨山祭組長）。規格列寫完整 role（身分＋動作），動作和「我做的部分」同詞（N-1；實務頁 integrity 不比，tests/facts.test.ts 比）；23／24 字寬
# 團隊是活動組，不是全雨山祭（委託人 2026-10-16）。人數（size）還沒有確定的數字：組員 9 人是她與另一位組長帶領的人數（委託人 2026-10-19），要不要加上兩位組長算團隊人數待確認；正式版會擋下（E-INT-04）
# detail（審查 IA#8，PM 決定；事實來源：委託人 2026-10-19 回答）：案例頁團隊列補「組員 9 人，與另一位活動組長共同帶領」，讓封面導讀的「9 人（團隊）」查得到；卡片的團隊列只寫活動組
team: { size: 11, note: { zh: 雨山祭活動組, en: NCCU Music Festival events team }, detail: { zh: 組員 9 人，與另一位活動組長共同帶領, en: "9 team members, co-led with the other lead" } }
belongsTo: yushan-lead
tools: [google-sheets, google-docs, google-slides, canva, google-meet] # 委託人 2026-11-02（D-C79）：Canva、Google 系列；最常用 Sheets 拉計畫進度甘特圖、Docs 會議記錄，所以排前面
featured: 5 # D-C122（委託人 2026-11-06）：首頁導讀第 3 列換成加拿大，雨山祭由 No. 03 移到 No. 05
group: communication # D-C29（委託人 2026-10-20）：溝通與企劃
page: true
plate:
  type: stakeholder-dots
  # 圖說寫出件數與出處（spec 8.4）。委託人 2026-10-19：攤位 74 是「市集」、店家 29 是「一番賞」，是兩場各自獨立的活動，件數不加總
  caption:
    zh: 前導市集的攤位與一番賞店家是兩場各自獨立的活動，件數不加總；皆為雨山祭活動組的團隊成果。來源：雨山祭 Instagram 公開貼文（見證據）。
    en: "The pre-festival market and the Ichiban Kuji prize draw were two separate events, so the counts are not added together. Both are team results of the NCCU Music Festival events team. Source: public NCCU Music Festival Instagram posts (see Evidence)."
stakeholders: # 計數點陣的資料（P-10）；各類各自標單位與件數，不加總（D-T16）。志工 21 刪掉（只有活動當天，委託人 2026-10-19）
  # 組員 9：她與另一位組長帶領的人數（委託人 2026-10-19）。團隊的數字，所以 scope: team；D-A46：組員人數放封面導讀與團隊列，不進點陣
  - { type: crew, count: 9, scope: team, verified: true, source: "委託人 2026-10-19 回覆（個人紀錄）：雨山祭活動組帶的組員人數" }
  # 攤位、店家（委託人 2026-10-16 歸屬、2026-10-19 出處）：她帶的活動組一起完成的團隊成果，不是全雨山祭，所以 scope: team（畫面標「（團隊）」）。
  # 攤位 74＝市集、店家 29＝一番賞，各自獨立的活動，不加總（也沒有重疊的問題）。出處是雨山祭的 Instagram 公開貼文（網址已去掉追蹤參數），同時放在證據
  - { type: stall, count: 74, scope: team, verified: true, source: "https://www.instagram.com/p/DF1n6ixIM_k/" }
  - { type: shop, count: 29, scope: team, verified: true, source: "https://www.instagram.com/p/DGHpeqXpGEp/" }
locations:
  - { name: { zh: 臺北市文山區, en: "Wenshan District, Taipei" }, city: Taipei, country: TW, precision: district } # AD 4.4「文山區店家」；待確認
case:
  # 團隊作品用實務模板（R-11，AD 40-G2）：決策容易寫到團隊的私下決定，所以沒有決策、發現這些節
  template: practice
  # 動作 1 是委託人 2026-10-16 給的事實（18／18 字寬）。動作 2、3 要她自己寫；寫了之後 role 也要含這兩個動作（同詞），
  # 但 role 上限 24 字寬、目前已用 23：到時要把動作 1 縮短，或請 AD 重新分配 role 與動作的字數。
  myPart: [{ zh: 與另一位組長共同擔任活動組 PM 與企劃, en: Co-PM and co-planner of the events team with another lead }, { zh: 負責現場動線, en: Managed on-site visitor flow }, { zh: 負責周邊商圈合作與跨組協調, en: Coordinated nearby-business partnerships and cross-team work }] # 動作 2、3 取自她的成果報告（「負責現場動線、周邊商圈合作與跨組協調」），委託人 2026-10-20 同意（D-C44）；動作 2 照原文用「負責」（委託人 2026-11-10，D-C127）；英文團隊翻譯，上線前簽核
  # 成果（D-C57）：音樂節當天的市集由活動組談成大兵市集（委託人 2026-10-21；計畫申請書 1.6.2）。公開的只有 IG 貼文的「市集統籌：大兵市集」：報價與合作條件是私下談判，不寫（CLAUDE.md）。大兵市集沒有官方英文名：英文寫拼音並附中文 Dabing Market (大兵市集)（委託人 2026-11-03，D-C104；原本寫 A market brand from Taichung，中文沒有「台中」這個事實）
  outcomes:
    - { text: { zh: 談成音樂節當天的合作市集, en: Secured a festival-day market partner }, mark: { zh: 談成音樂節當天的合作市集, en: Secured a festival-day market partner }, basis: { zh: 大兵市集（市集統籌）, en: "Market organizer: Dabing Market (大兵市集)" }, scope: team, verified: true, source: "委託人 2026-10-21；https://www.instagram.com/p/DGHpeqXpGEp/（市集統籌：大兵市集）" }
  evidence: # 攤位與店家件數的出處（委託人 2026-10-19；網址已去掉追蹤參數）
    - { label: { zh: 前導市集貼文（Instagram）, en: Pre-festival market post (Instagram) }, href: "https://www.instagram.com/p/DF1n6ixIM_k/", kind: post }
    - { label: { zh: 一番賞貼文（Instagram）, en: Ichiban Kuji post (Instagram) }, href: "https://www.instagram.com/p/DGHpeqXpGEp/", kind: post }
  # 提問句定稿（PM、AD 105，2026-10-19）：主詞是活動組，不寫誰負責招商，也不寫 74、29。
  # 情境句（D-C54 → D-C57）：三件招商的事——前導市集 74 攤由活動組招（委託人 2026-10-21）、一番賞走訪文山區店家、音樂節當天的市集由活動組談成大兵市集（計畫申請書 1.6.2；IG 貼文「市集統籌：大兵市集」）
  situation: { zh: 雨山祭活動組招商時，攤商與店家要看到什麼？雨山祭是政大學生自己辦的音樂祭。前導市集要招攤商，一番賞要說服文山區店家加入，音樂節當天的市集也要找品牌合作。, en: "When the events team recruited vendors, what did stallholders and shops need to see? NCCU Music Festival is run by National Chengchi University students. The pre-festival market needed vendors, the prize draw needed local shops, and the festival itself needed a market partner." }
---
