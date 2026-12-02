---
# 104：月度數據不對外公開（CLAUDE.md）。觸及拆分確認前只用文字（P-09、spec §17 #1）。
# 委託人 2026-10-19：作品集裡放的數字都可以公開——用總量數字（粉絲約 2 萬 → 3.2 萬、總觸及 349.5 萬、平均互動率 15.7%），皆為團隊經營的帳號，標「（團隊）」；月度數據不放。
# 她在 104：校園大使 2023.01–2024.01；大使領頭羊 2024.01–2026.07；2026.07 起轉為社群合作夥伴（接案性質，進行中）。英文名 104 Job Bank。
kind: project
short: { zh: 104 高中生帳號, en: 104 high school account } # title 的截短（審查 IA#4）
folder: { zh: 104人力銀行, en: 104 Job Bank } # 首頁資料夾的名字（委託人 2026-11-01，D-C59）；和類型欄 typeLabel 同字（D-C31）
title: { zh: 104 高中生帳號經營, en: 104 Job Bank high school account management } # 暫用 AD 4.4 草稿，待確認
headline: { zh: 104 對還不用找工作的高中生，先陪他們預習大學生活。, en: "For high school students not yet job hunting, 104 Job Bank starts by helping them preview college life." } # D-C61（原本是大標「先陪高中生｜預習大學生活」，D-C53）：回答提問句；取自 104 公開的帳號定位（104職場力 2026-05-28：「透過104seniorhigh IG陪高中生，預習大學生活」），委託人確認她經營的就是 104seniorhigh
dek: { zh: 校園大使那一年經營 104seniorhigh；升上大使領頭羊後，帶領高中生、高職生、大學生三個帳號。, en: "A year running 104seniorhigh as a Campus Ambassador, then Ambassador Lead for the high school, vocational school and college accounts." } # D-C56（委託人 2026-10-21）
period: { start: 2023-01, end: 2026-07, verified: true } # 校園大使＋大使領頭羊（委託人 2026-10-19）。2026.07 起的接案階段也寫這三個帳號（委託人 2026-10-21），但這件作品講的是校園大使計畫（角色、動作都是大使與領頭羊），接案是地層的另一段，作品期間維持到 2026.07（D-C56）
context: internship # D-C02（資料上仍歸實習，和 roles 一致，E-INT-19）
typeLabel: { zh: 104人力銀行, en: 104 Job Bank } # D-C31（委託人 2026-10-20）：類型欄不寫「實習」，改寫機構名，不畫實習圖樣
lenses: [people] # TS 10.2：先用 v1 的指派
role: { zh: 校園大使、大使領頭羊, en: "Campus Ambassador, then Ambassador Lead" } # 英文暫用，待委託人確認（c-11）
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
  # D-C92（委託人 2026-11-03）：內容取自她整理的「個人作品集（陳竹筠）」PDF（10 頁，104 校園大使那一年），委託人確認檔案裡的資料都可以公開。
  # 原本的三個動作（經營帳號、產製新媒體內容、帶領校園大使分工，D-C47、D-C56）換成 PDF 裡更具體的三件；領頭羊的角色仍在規格列與導言
  myPart: [{ zh: 每週一篇貼文，限動配合高中生行事曆, en: "One post a week, with stories timed to the school calendar" }, { zh: 把 IG 數據做成 Excel 週報、月報, en: Logged Instagram insights in Excel for weekly and monthly reviews }, { zh: 和 50 多位 IG 創作者合作宣傳, en: Promoted posts with more than 50 Instagram creators }]
  # 提問句定稿（PM、AD 105，2026-10-19）；情境句（D-C92）取自 PDF：依 TA 行事曆、學測、學習歷程
  situation: { zh: 104 該對還不用找工作的高中生說什麼？讀者離找工作還很遠，內容先接住他們當下的事：開學、段考、學測、學習歷程。, en: "What should 104 Job Bank say to high school students not yet job hunting? Readers were years from a job search, so the content met them where they were: new terms, exams, college applications." } # 「104 Job Bank」以官網為準
  # 三篇貼文（D-C92）：她寫的貼文，數字是單篇成效（PDF p.2–4）。後兩篇的短網址失效，委託人 2026-11-03：先不放連結
  postsHeading: { zh: 三篇貼文, en: Three posts }
  posts:
    # D-C93：發文月份（演算法會變）——歌單 2023.09（由貼文網址推得 2023-09-11）、報復性＊＊ 2023.10（PDF：帳號 10 月熱門貼文）、時事統整 2023.10（委託人 2026-11-03 給連結，由網址推得 2023-10-18）；文字精簡；螢光筆畫歌單的「年度最熱門」，結果數字粗體
    - { tag: { zh: 情境共鳴, en: Shared moment }, name: { zh: 開學通勤歌單, en: Back-to-school commute playlist }, date: 2023-09, did: { zh: 分享中、英、韓文歌單；留言區再請粉絲補日文歌, en: "Chinese, English and Korean songs, with Japanese picks invited in the comments" }, result: { zh: "帳號年度最熱門貼文：總觸及逾 12 萬、互動率逾 20%", en: "The account's top post of the year: over 120K reach, over 20% engagement" }, mark: { zh: 帳號年度最熱門貼文, en: top post of the year }, bold: [{ zh: 12 萬, en: 120K }, { zh: 20%, en: 20% }], href: "https://www.instagram.com/p/CxDWyZiSG3O/", verified: true, source: 個人作品集 PDF p.2（委託人 2026-11-03） }
    - { tag: { zh: 句型模仿, en: Copyable pattern }, name: { zh: 「報復性＊＊」, en: "“Revenge ___”" }, date: 2023-10, did: { zh: 一個好模仿的句型，套進高中生常見的人際現象, en: "One easy pattern applied to everyday high-school social life" }, result: { zh: "當月互動最多：愛心近 6,600、分享近 1,000", en: "Most interactions that month: about 6,600 likes, 1,000 shares" }, bold: [{ zh: "6,600", en: "6,600" }, { zh: "1,000", en: "1,000" }], verified: true, source: 個人作品集 PDF p.3（委託人 2026-11-03） }
    - { tag: { zh: 硬主題實驗, en: Harder topic }, name: { zh: 學測時事統整, en: Exam-season news roundup }, date: 2023-10, did: { zh: 依 Google Trends 選題，每三個月整理一次學測時事, en: "Topics from Google Trends, rounded up every three months for exam takers" }, result: { zh: "收藏近 600；統整型內容搭不上時事，擴散有限", en: "About 600 saves; a roundup couldn't ride the news cycle, so it spread less" }, bold: [{ zh: "600", en: "600" }], href: "https://www.instagram.com/p/CyioIfHSBe6/", verified: true, source: 個人作品集 PDF p.4；連結委託人 2026-11-03 提供，發文時間由網址推得 2023-10-18 }
  # 期中 → 期末大禮包（D-C92；PDF p.7–9）：團隊專案。圖說只寫期末的調整，不寫內部困境（委託人 2026-11-03）
  compare:
    heading: { zh: "大禮包：期中 → 期末", en: "Resource packs: mid → end of program" } # 箭頭兩邊是不換行空格（U+00A0），標題不在箭頭前後折行
    before: { label: { zh: 期中, en: Mid }, name: { zh: 期中學習歷程大禮包, en: Mid-program learning-portfolio pack }, period: { zh: 2023.06–07, en: Jun–Jul 2023 }, href: "https://drive.google.com/file/d/1QtP4NoSEyeIjEE8yuaJvae510fOacUlO/view" }
    after: { label: { zh: 期末, en: End }, name: { zh: 期末讀書技巧大禮包, en: End-of-program study-skills pack }, period: { zh: 2023.09–12, en: Sep–Dec 2023 }, href: "https://drive.google.com/file/d/1320Ttn1kMJb9RSytZ6RZ4OgFZHtCxcEy/view" }
    rows:
      - { label: { zh: 領取人數, en: Downloads }, before: 1292, after: 1359, beforeText: { zh: "1,292", en: "1,292" }, afterText: { zh: "1,359", en: "1,359" } }
      - { label: { zh: 新增粉絲, en: New followers }, before: 1500, after: 2222, beforeText: { zh: "約 1,500", en: "about 1,500" }, afterText: { zh: "2,222", en: "2,222" } }
      - { label: { zh: 宣傳觸及, en: Promo reach }, before: 100680, after: 260761, beforeText: { zh: 約 10.1 萬, en: about 101K }, afterText: { zh: 約 26.1 萬, en: about 261K } }
    note: { zh: 期末改了三件事：和 KOL 合作 Reels、截止後再開第二階段發放、依高中生的行事曆選主題。宣傳觸及約為期中的 2.6 倍，領取人數只多 67 人；但期末活動較長（約 4 個月，期中約 2 個月），三件事又同時改，無法分開看各自的效果。, en: "The end-of-program pack changed three things: Reels with creators, a second round after the deadline, and a topic from the students' calendar. Promo reach rose to about 2.6 times the midterm figure; downloads rose by only 67. It also ran twice as long, with all three changes at once, so their effects can't be split." }
    noteMark: { zh: 宣傳觸及約為期中的 2.6 倍, en: Promo reach rose to about 2.6 times } # D-C93：螢光筆。D-C125（委託人 2026-11-09）：原本「整體成效比期中多一倍以上」和上面三列對不起來（只有觸及約 2.6 倍：100,680→260,761；領取約 +5%、新增粉絲約 +48%），改成只講觸及
    scope: team
    verified: true
    source: 個人作品集 PDF p.7–9（委託人 2026-11-03）
  # 專案（D-C95，委託人 2026-11-03：講座、Podcast 是重要經歷，簡單帶過可惜）：取代 D-C92 的「其他參與」，每個專案一個 Y2K 小視窗。內容取自 PDF p.5、p.6、p.10
  projects:
    - title: { zh: "升學講座 → 講座禮包", en: "Talk → resource pack" } # 箭頭兩邊是不換行空格
      rows:
        - { k: { zh: 講座, en: Talk }, v: { zh: "2023.02–04，3 人小組", en: "Feb–Apr 2023, three-person team" } }
        - { k: { zh: 我做的, en: My part }, v: { zh: 邀學長姐講者、寫文書、排流程、宣傳、主持, en: "Invited senior students to speak, wrote the paperwork, planned the rundown, promoted and hosted" } }
        - { k: { zh: 結果, en: Result }, v: { zh: 830 人報名、滿意度約 4.5／5, en: "830 sign-ups, satisfaction about 4.5/5" }, bold: [{ zh: 830 人, en: "830" }, { zh: 4.5／5, en: 4.5/5 }] }
        - { k: { zh: 禮包, en: Pack }, v: { zh: 2023.05–2024.07, en: May 2023–Jul 2024 }, divider: true }
        - { k: { zh: 接著做, en: Then }, v: { zh: 把講座內容整理成禮包；照講座的檢討，排程多留緩衝, en: "Turned the talk into a resource pack, with more slack in the schedule after the talk's review" } }
        - { k: { zh: 結果, en: Result }, v: { zh: "發放逾 1,000 份，至今仍在 104 官網", en: "Over 1,000 copies given out, still on the 104 site" }, bold: [{ zh: "1,000 份", en: "1,000" }], link: { text: { zh: 104 官網, en: 104 site }, href: "https://heybar.an9.104.com.tw/resource/2p7ue46bdJTmqBpLaB9WiUJn4Vuy8u268WFyaNV5Fku2RgZz2rJCtZfREhuS31jWs2mBf88SyAM3E7vHkvbG8Hkj" } }
      status: { zh: 團隊作品｜由 104 設定講座主題與日期, en: "Team project | Topic and date set by 104" }
      scope: team
      verified: true
      source: 個人作品集 PDF p.5–6（委託人 2026-11-03）
    - title: { zh: Podcast｜畢業季特別企劃, en: "Podcast | graduation-season special" }
      lede: { zh: 從面對職涯選擇的焦慮，到學校轉入職場, en: From career-choice anxiety to the move from school to work }
      sub: { zh: 搭配 104 畢業季「我的未來無限」品牌日, en: "Part of 104's graduation-season brand day (我的未來無限)" }
      rows:
        - { k: { zh: 期間, en: Period }, v: { zh: 2023.03–06, en: Mar–Jun 2023 } }
        - { k: { zh: 我做的, en: My part }, v: { zh: 企劃提案、邀來賓、寫訪綱、協助主持, en: "Pitch, guest booking, interview outline, co-hosting" } }
      meter:
        label: { zh: 不重複下載數, en: "Unique downloads (line: last 10 episodes' 7-day average)" }
        fills:
          - { value: 1374, text: { zh: "30 天 1,374", en: "30 days: 1,374" }, tone: light }
          - { value: 724, text: { zh: 7 天 724, en: "7 days: 724" }, tone: dark }
        tick: { value: 500, text: { zh: 近十集 7 天平均約 500, en: "Average: about 500" } }
      link: { text: { zh: 收聽這一集, en: Listen to the episode }, href: "https://podcasts.apple.com/tw/podcast/%E9%9D%92%E6%98%A5%E9%80%9A%E8%AD%98%E8%AA%B2-%E5%BE%9E%E9%AB%98%E4%B8%AD%E5%88%B0%E5%A4%A7%E5%AD%B8/id1609340208?i=1000615121904" }
      status: { zh: 團隊作品｜跨團隊合作, en: "Team project | Cross-team" }
      scope: team
      verified: true
      source: 個人作品集 PDF p.10（委託人 2026-11-03）
  # 成果：總量數字，團隊經營的帳號，不寫月度數據（委託人 2026-10-19）。D-C96（委託人 2026-11-03）：寫出是校園大使那一年（PDF p.1：Jan 2023 – Jan 2024；roles.yaml job104-ambassador 同），期間寫一次在上方，每條不再重複「團隊經營的帳號」
  outcomesNote: { zh: 校園大使期間 2023.01–2024.01，團隊經營的帳號, en: "Campus ambassador year, Jan 2023–Jan 2024; team-run account" }
  outcomes:
    - { text: { zh: 粉絲約 2 萬增加到 3.2 萬, en: Followers grew from about 20K to 32K }, mark: { zh: 約 2 萬增加到 3.2 萬, en: about 20K to 32K }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
    - { text: { zh: 總觸及 349.5 萬，每篇平均逾 2.5 萬, en: "Total reach of 3.495M, over 25K per post" }, mark: { zh: 總觸及 349.5 萬, en: Total reach of 3.495M }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
    - { text: { zh: 平均互動率 15.7%, en: Average engagement rate of 15.7% }, scope: team, verified: true, source: 委託人 2026-10-19 回覆；期間見個人作品集 PDF p.1 }
---
