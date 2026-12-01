---
# 情感詐騙聊天機器人（D-C175，委託人 2026-12-01）：「人工智慧專題」課程的團隊作品，2025 NCCU INNOFEST 展出。
# 內容來源：委託人提供的 INNOFEST 海報（海報本身不放上網站，委託人 2026-12-01）、她當時回報指導老師的進度（我做的部分）、
#   GitHub：團隊定版 MJS-Ermine/Bot（委託人確認，可連結）、她的 demo ioozy/-（app.py，2025-05-17）。
# 團隊作品：只寫公開成果與她負責的部分；頁面不列組員姓名，只寫人數（海報列 9 人）。
# 海報「預期成果」的語音辨識、即時通話防詐：程式碼裡沒有做出來，頁面不寫。
kind: project
short: { zh: 情感詐騙聊天機器人, en: Romance scam chatbot }
folder: { zh: 人工智慧專題, en: AI course project } # 首頁資料夾的名字：課程名（同 D-C59 的「機構或作品類型」）
title: { zh: 情感詐騙聊天機器人, en: Romance scam detection chatbot }
headline: { zh: LINE Bot 判斷一段對話是詐騙的第幾階段。, en: The LINE bot tells which stage of a scam a conversation has reached. } # D-C175：委託人 2026-12-01 選 C（要更精簡、去 AI 味；也不和情境句重複）
dek: { zh: 「人工智慧專題」課程的九人團隊作品，2025 年 6 月在政大 INNOFEST 期末聯展展出。, en: "A nine-person team project for an AI project course, shown at the NCCU INNOFEST final exhibition in June 2025." }
period: { start: 2025-02, end: 2025-06, verified: true } # 113-2 學期課程（INNOFEST 是 113-2 課程期末聯展，2025-06-02 至 06-04，政大人工智慧跨域研究中心公告）；委託人 2026-12-01 確認 2025.02–2025.06
context: coursework
lenses: [story]
role: { zh: 測試對話生成、階段偵測與關鍵字判斷, en: "Test dialogues, stage detection and keyword rules" } # 對應我做的部分的三件事（文案真實性複審 #8）
team: { size: 9, note: { zh: 人工智慧專題課程，9 人團隊, en: "AI project course, team of 9" } }
tools: []
featured: 6
group: code # D-C175：程式專案
page: true
plate: { type: type-only }
locations:
  - { name: { zh: 國立政治大學, en: National Chengchi University }, city: Taipei, country: TW, precision: district }
case:
  template: practice
  situation: { zh: 團隊做了一個 LINE Bot：使用者傳訊息進來，它回覆這段對話可能落在詐騙的哪個階段、風險多高。, en: "The team built a LINE bot: users send it a message, and it replies with the scam stage the conversation may have reached and how risky it is." } # 只寫來源有的事；拿掉沒有出處的趨勢開場句（文案真實性複審 #4）
  # 我做的部分：委託人當時回報指導老師的內容（2026-12-01 提供）：兩版測試用對話生成；情意階段偵測參考 4 份文獻與期刊；與組員版本對接的階段偵測與關鍵字判斷 demo
  myPart:
    - { zh: 生成兩版測試用的詐騙對話, en: Generated two rounds of test scam conversations }
    - { zh: 參考 4 份文獻與期刊，輔助階段偵測, en: Drew on four papers and journal articles for the stage detection } # 六階段是團隊的模型，不寫成她定義的（文案真實性複審 #2）
    - { zh: 初步完成階段偵測與關鍵字 demo, en: Built a first demo of emotional-stage detection and keyword rules } # 進度回報寫「初步完成」（複審 #3）
  projects:
    - title: { zh: 六階段檢測模型, en: Six-stage detection model }
      rows:
        - { k: { zh: 階段 0, en: Stage 0 }, v: { zh: 初識探索：建立接觸、收集個資, en: "First contact: reaching out, collecting personal details" } }
        - { k: { zh: 階段 1, en: Stage 1 }, v: { zh: 情感綁定：高頻互動、製造親密感, en: "Emotional bonding: constant messages, manufactured intimacy" } }
        - { k: { zh: 階段 2, en: Stage 2 }, v: { zh: 權威測試：偽裝身份、建立信任度, en: "Authority test: fake identities, building trust" } } # 照海報原字
        - { k: { zh: 階段 3, en: Stage 3 }, v: { zh: 危機操控：緊急事件、情感勒索, en: "Crisis: emergencies, emotional pressure" } }
        - { k: { zh: 階段 4, en: Stage 4 }, v: { zh: 金錢索求：階梯式財務請求, en: "Money: requests that grow step by step" } }
        - { k: { zh: 階段 5, en: Stage 5 }, v: { zh: 持續榨取：重複循環、深度控制, en: "Ongoing extraction: the cycle repeats, with deeper control" } }
      status: { zh: 團隊作品｜INNOFEST 展出的版本, en: "Team project | As shown at INNOFEST" }
      scope: team
      verified: true
      source: 2025 NCCU INNOFEST 海報（委託人 2026-12-01 提供）
    - title: { zh: 我的 demo, en: My demo }
      rows:
        - { k: { zh: 關鍵字, en: Keywords }, v: { zh: 七類：權威、相似、稀缺、緊急、浪漫、危機、付款, en: "Seven types: authority, similarity, scarcity, urgency, romance, crisis, payment" } }
        - { k: { zh: 判斷, en: Rules }, v: { zh: 依各類關鍵字的次數，用規則推出階段, en: Rules turn the keyword counts into a stage } }
        - { k: { zh: 補判, en: Fallback }, v: { zh: 命中不到兩類時，改由 GPT 判斷階段, en: "Fewer than two types matched: GPT assigns the stage" } }
        - { k: { zh: 警示, en: Warning }, v: { zh: 階段 3 以上或出現付款詞，回覆警示訊息, en: "Stage 3 or above, or any payment word: the bot sends a warning" } }
      link: { text: { zh: 在 GitHub 看程式碼, en: See the code on GitHub }, href: "https://github.com/ioozy/-" }
      status: { zh: 我做的｜為對接組員版本做的初步 demo, en: "My part | A first demo for a teammate's version" } # demo 裡送 API 的網址還是佔位，沒有真的接上（複審 #3）
      scope: mine
      verified: true
      source: GitHub ioozy/- app.py（2025-05-17）
  outcomes:
    - { text: { zh: 2025 NCCU INNOFEST 期末聯展展出, en: Shown at the 2025 NCCU INNOFEST final exhibition }, scope: team, verified: true, source: 政大人工智慧跨域研究中心公告（2025-06-02 至 06-04，四維堂） }
  evidence:
    - { label: { zh: 團隊定版程式碼（GitHub）, en: "Team's final code (GitHub)" }, href: "https://github.com/MJS-Ermine/Bot", kind: file }
---
