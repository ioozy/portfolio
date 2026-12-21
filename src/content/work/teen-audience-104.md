---
# 104：月度數據不對外公開（CLAUDE.md）。觸及拆分確認前只用文字（P-09、spec §17 #1）。
# 委託人 2026-10-19：作品集裡放的數字都可以公開——用總量數字（粉絲約 2 萬 → 3.2 萬、總觸及 349.5 萬、平均互動率 15.7%），皆為團隊經營的帳號，標「（團隊）」；月度數據不放。
# 她在 104：校園大使 2023.01–2024.01；大使領頭羊 2024.01–2026.06（D-C193 更正）；2026.07 起轉為社群合作夥伴（接案性質，進行中）。英文名 104 Job Bank。
kind: project
short: { zh: 104人力銀行, en: 104 Job Bank } # title 的截短（審查 IA#4）；D-C188 標題改成機構名後與 title 同字
folder: { zh: 104人力銀行, en: 104 Job Bank } # 首頁資料夾的名字（委託人 2026-11-01，D-C59）；和類型欄 typeLabel 同字（D-C31）
title: { zh: 104人力銀行, en: 104 Job Bank } # D-C188（委託人 2026-12-02）：「這一頁首頁標題就改成104人力銀行就好了」（原「104 高中生帳號經營」；帳號經營改由頁面內容與之後的專案說明）
headline: { zh: 104 對還不用找工作的高中生，先陪他們預習大學生活。, en: "For high school students not yet job hunting, 104 Job Bank starts by helping them preview college life." } # D-C61（原本是大標「先陪高中生｜預習大學生活」，D-C53）：回答提問句；取自 104 公開的帳號定位（104職場力 2026-05-28：「透過104seniorhigh IG陪高中生，預習大學生活」），委託人確認她經營的就是 104seniorhigh
dek: { zh: 校園大使那一年經營 104seniorhigh；升上大使領頭羊後，帶領高中生、高職生、大學生三個帳號。, en: "A year running 104seniorhigh as a Campus Ambassador, then Ambassador Lead for the high school, vocational school and college accounts." } # D-C56（委託人 2026-10-21）
period: { start: 2023-01, end: 2026-06, verified: true } # 校園大使＋大使領頭羊（委託人 2026-10-19）。2026.07 起的接案階段也寫這三個帳號（委託人 2026-10-21），但這件作品講的是校園大使計畫（角色、動作都是大使與領頭羊），接案是地層的另一段（D-C56）。D-C193（委託人 2026-12-03）：領頭羊到 2026.06，原本的 2026.07 是打錯的
context: internship # D-C02（資料上仍歸實習，和 roles 一致，E-INT-19）
typeLabel: { zh: 104人力銀行, en: 104 Job Bank } # D-C31（委託人 2026-10-20）：類型欄不寫「實習」，改寫機構名，不畫實習圖樣
lenses: [people] # TS 10.2：先用 v1 的指派
role: { zh: 校園大使、大使領頭羊, en: "Campus Ambassador, then Ambassador Lead" } # 英文暫用，待委託人確認（c-11）
skills: { zh: 社群內容企劃、數據週報與創作者合作, en: "Content planning, Instagram reporting, creator partnerships" } # D-C232：可轉移能力（PM 擬稿，待委託人確認）；取自這一頁的「我做的部分」與角色，不新增事實
team: { size: 4, note: { zh: 104 校園大使社群影音組, en: 104 campus ambassador social & video team }, detail: { zh: 校園大使那一年約 3–4 人，遠端協作, en: "About 3–4 people in the ambassador year, remote" } } # 委託人 2026-11-01（D-C62）：校園大使期間（2023.01–2024.01）約 3–4 人，人員變動過幾次，畫面寫「約 3–4 人」；size 只用來判斷是不是團隊作品，填上限 4
belongsTo: job104-lead
tools: [canva, excel, google-docs, google-sheets, google-slides, google-meet] # 委託人 2026-11-02（D-C79）：Canva、Google 系列（雲端共編、遠端協作）
metrics: # 總量數字，團隊經營的帳號（委託人 2026-10-19）；沒有月度數據。數字帶中文字的用 valueEn 給英文頁
  - { value: 約 2 → 3.2, valueEn: about 20K → 32K, unit: { zh: 萬, en: followers }, label: { zh: 粉絲數, en: Account }, scope: team, verified: true, source: 委託人 2026-10-19 回覆（團隊經營帳號的總量數字） }
  - { value: "349.5", valueEn: 3.495M, unit: { zh: 萬, en: reach }, label: { zh: 總觸及, en: In total }, scope: team, verified: true, source: 委託人 2026-10-19 回覆（團隊經營帳號的總量數字） }
  - { value: "15.7", unit: { zh: "% 平均", en: "% avg." }, label: { zh: 互動率, en: Engagement }, scope: team, verified: true, source: 委託人 2026-10-19 回覆（團隊經營帳號的總量數字） }
featured: 4
group: communication # D-C29（委託人 2026-10-20）：溝通與企劃
page: true
plate: { type: type-only }
photosHeading: { zh: 大使紀錄, en: From the ambassadorship } # D-C187：頁尾照片區的小標（照 D-C186 KPMG「實習紀錄」的規格）
photos: # D-C187（委託人 2026-12-02）：104 辦公室的標語牆；裁成橫式 4:3，保留右上角的 104 人力銀行招牌，原色、虛線選取框（frame），擺法照 D-C186
  - src: ../../assets/photos/104-office-wall.jpg
    alt: { zh: "104 辦公室的木格標語牆，排著「當我們有能力了，會不會記得我們曾經被幫助？」「BE A GIVER」等字塊，右上角是橘色的 104 人力銀行招牌", en: "The wooden tile slogan wall at the 104 office, with phrases such as \"BE A GIVER\" and an orange 104 Job Bank sign at the top right" }
    caption: { zh: "104 人力銀行", en: "104 Job Bank" }
    byMe: true # 她自己拍的：不印署名（同 D-C186）
    team: false
    layout: frame
locations:
  - { name: { zh: 線上（遠端協作）, en: Remote }, city: Taipei, country: TW, precision: city } # 委託人 2026-11-01：遠端協作（D-C62）；city 是 104 的所在地，畫面只印 name
case:
  # 實務模板（R-11）：我做的部分、情境、主圖、成果（選填，逐條標團隊與查證）；沒有月度數據欄位（不對外公開）
  template: practice
  hideType: true # D-C188（委託人 2026-12-02：「拿掉重複」）：標題改成 104人力銀行 後，大標下面的類型（同字）不印；團隊作品印章照舊
  # D-C92（委託人 2026-11-03）：內容取自她整理的「個人作品集（陳竹筠）」PDF（10 頁，104 校園大使那一年），委託人確認檔案裡的資料都可以公開。
  # 原本的三個動作（經營帳號、產製新媒體內容、帶領校園大使分工，D-C47、D-C56）換成 PDF 裡更具體的三件；領頭羊的角色仍在規格列與導言
  myPart: [{ zh: 每週一篇貼文，限動配合高中生行事曆, en: "One post a week, with stories timed to the school calendar" }, { zh: 把 IG 數據做成 Excel 週報、月報, en: Logged Instagram insights in Excel for weekly and monthly reviews }, { zh: 和 50 多位 IG 創作者合作宣傳, en: Promoted posts with more than 50 Instagram creators }]
  # 提問句定稿（PM、AD 105，2026-10-19）；情境句（D-C92）取自 PDF：依 TA 行事曆、學測、學習歷程
  situation: { zh: 104 該對還不用找工作的高中生說什麼？讀者離找工作還很遠，內容先接住他們當下的事：開學、段考、學測、學習歷程。, en: "What should 104 Job Bank say to high school students not yet job hunting? Readers were years from a job search, so the content met them where they were: new terms, exams, college applications." } # 「104 Job Bank」以官網為準
  # 三篇貼文（D-C92、D-C93）：D-C190（委託人 2026-12-02：另開「社群貼文」專案）搬到專案頁 src/content/projects/social-posts.md
  # 期中 → 期末對照圖（D-C92、D-C125）：D-C188（委託人 2026-12-02：「搬進專案頁」）搬到懶人包專案頁（src/content/projects/resource-packs.md）
  # 專案（D-C95 的講座、Podcast 小視窗）：D-C188（委託人 2026-12-02）改成專案頁（src/content/projects：learning-portfolio-talk、resource-packs、graduation-podcast），作品頁畫成專案貼紙；D-C190 加 social-posts（社群貼文）
  # 成果：總量數字，團隊經營的帳號，不寫月度數據（委託人 2026-10-19）。D-C96（委託人 2026-11-03）：寫出是校園大使那一年（PDF p.1：Jan 2023 – Jan 2024；roles.yaml job104-ambassador 同），期間寫一次在上方，每條不再重複「團隊經營的帳號」
  outcomesNote: { zh: 校園大使期間 2023.01–2024.01，團隊經營的帳號, en: "Campus ambassador year, Jan 2023–Jan 2024; team-run account" }
  outcomes:
    - { text: { zh: 粉絲約 2 萬增加到 3.2 萬, en: Followers grew from about 20K to 32K }, mark: { zh: 約 2 萬增加到 3.2 萬, en: about 20K to 32K }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
    - { text: { zh: 總觸及 349.5 萬，每篇平均逾 2.5 萬, en: "Total reach of 3.495M, over 25K per post" }, mark: { zh: 總觸及 349.5 萬, en: Total reach of 3.495M }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
    - { text: { zh: 平均互動率 15.7%, en: Average engagement rate of 15.7% }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
---
