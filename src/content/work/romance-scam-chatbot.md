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
  # D-C176（委託人 2026-12-01：「更亮眼的設計」，給數據分析的讀者看）：判斷流程＝她的 demo（GitHub ioozy/- app.py，2025-05-17）：
  #   analyze_text 先比對七類關鍵字（RULES）→ 命中兩類以上用 infer_stage 依次數推出階段 → 不到兩類才呼叫 GPT（gpt-4o-mini）補判（程式註解：「省 token」）→ 回覆階段與標籤，should_warn 在階段 3 以上或有 payment 時加警示。
  #   團隊定版的 services/domain/detection/detection_service.py 註解寫「從你提供的單一檔案 app.py 移過來」，RULES 與 her demo 逐字相同（2026-12-01 比對）
  flow:
    heading: { zh: 判斷流程, en: How it decides }
    steps:
      - { k: { zh: 關鍵字比對, en: Keyword match }, v: { zh: 訊息比對七類關鍵字：權威、相似、稀缺、緊迫、浪漫、危機、付款, en: "The message is checked against seven keyword types: authority, similarity, scarcity, urgency, romance, crisis, payment" } }
      - { k: { zh: 規則推階段, en: Rule-based stage }, v: { zh: 命中兩類以上時，依各類次數用規則推出階段, en: "If two or more types match, rules turn the counts into a stage" } }
      - { k: { zh: GPT 補判, en: GPT fallback }, v: { zh: 不到兩類才呼叫 GPT 判斷，省下 token, en: "Only when fewer than two types match does GPT judge the stage, to save tokens" } }
      - { k: { zh: 回覆與警示, en: Reply and warning }, v: { zh: 回覆階段與標籤；階段 3 以上或出現付款詞時加上警示, en: "Replies with the stage and labels, and adds a warning at stage 3 or above or on any payment word" } }
    note: { zh: 這是我 demo 的判斷流程。我的關鍵字清單、GPT 範例與輸出格式，後來放進團隊定版的偵測程式；判斷門檻與推階段的規則，團隊版另外改寫。, en: "This is how my demo decides. My keyword lists, GPT examples and output format later went into the team's final detection code; the team version rewrote the threshold and stage rules." } # 文案真實性複審：團隊版改用正則比對、沒有兩類門檻，推階段只看 payment→4、crisis→3
    link: { text: { zh: 團隊定版的偵測程式, en: "the team's final detection code" }, href: "https://github.com/MJS-Ermine/Bot/blob/main/services/domain/detection/detection_service.py" }
    scope: mine
    verified: true
    source: GitHub ioozy/- app.py（2025-05-17）；併入：MJS-Ermine/Bot detection_service.py 的註解與 RULES 逐字相同（2026-12-01 比對）
  # 對話示範：範例句與標籤取自她 demo 提示詞裡的範例（「我急需 5000 付媽媽醫藥費…拜託你幫我！」→ stage 3、urgency、crisis）；
  #   階段名稱、標籤說明與建議取自團隊定版 detection_service.py 的 STAGE_INFO、LABEL_DESC（作者待委託人確認，先標團隊）。不是真實對話
  chat:
    heading: { zh: 對話示範, en: Example reply }
    title: { zh: 詐騙偵測 Bot, en: Scam detection bot }
    input: { zh: 我急需 5000 付媽媽醫藥費…拜託你幫我！, en: "I urgently need 5,000 for my mom's medical bills… please help me!" }
    card: { zh: 階段 3｜危機敘事期, en: "Stage 3 | Crisis story" }
    rows:
      - { k: { zh: 標籤, en: Label }, v: { zh: 危機（情緒觸發：恐懼／同情）, en: "Crisis (emotional trigger: fear, sympathy)" } } # 團隊程式對這句只命中 crisis（醫藥費、急需），推出階段 3
      - { k: { zh: 建議, en: Advice }, v: { zh: 進入情緒勒索，先暫停匯款並與親友討論, en: "Emotional blackmail has started: hold off on any transfer and talk it over with family or friends" } }
    note: { zh: 範例句取自我 demo 提示詞裡的範例；階段、標籤與建議是團隊定版程式對這句的判斷與回覆文字。不是真實對話。, en: "The message is an example from my demo's prompt; the stage, label and advice are what the team's final code returns for it. Not a real conversation." }
    scope: team
    verified: true
    source: GitHub ioozy/- app.py 的 SYSTEM_PROMPT 範例；MJS-Ermine/Bot detection_service.py 的 STAGE_INFO、LABEL_DESC（2026-12-01 讀）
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
  # 專案結構：團隊定版 MJS-Ermine/Bot 的資料夾（2026-12-01 讀 git tree）；說明取自檔名、README 與檔案開頭的說明。加框＝她 demo 的規則與提示詞併入的檔案
  tree:
    heading: { zh: 專案結構, en: Project structure }
    title: MJS-Ermine/Bot # 真實的 repo 名稱（設計複審 #8：不寫假的 C:\ 路徑）
    rows:
      - { name: app.py, depth: 1, note: { zh: 主程式, en: Entry point } }
      - { name: bot/, depth: 1, note: { zh: 接收 LINE 訊息, en: Receives LINE messages } }
      - { name: clients/, depth: 1, note: { zh: LINE 與分析 API, en: LINE and analysis APIs } }
      - { name: services/, depth: 1, note: { zh: 對話流程與回覆, en: Conversation flow and replies } }
      - { name: domain/detection/, depth: 2, note: { zh: 判斷詐騙, en: Scam detection } }
      - { name: detection_service.py, depth: 3, note: { zh: 正則規則＋GPT, en: Regex rules + GPT }, mine: true }
      - { name: frauddetect.py, depth: 3, note: { zh: BERT 分類器（未接入判斷）, en: "BERT classifier (not wired in)" } } # detection_service、conversation_service 都沒有 import frauddetect（2026-12-01 查）
      - { name: image_detection.py, depth: 3, note: { zh: 圖片訊息, en: Image messages } }
      - { name: data/, depth: 1, note: { zh: 詐騙範例、階段定義, en: "Scam examples, stage definitions" } }
      - { name: Fraud-Sentiment/, depth: 1, note: { zh: 模型訓練：斷詞、標註、分類, en: "Model training: segmentation, tagging, classification" } }
      - { name: utils/, depth: 1, note: { zh: 紀錄與錯誤處理, en: Logging and error handling } }
    link: { text: { zh: 在 GitHub 看團隊定版, en: "See the team's final version on GitHub" }, href: "https://github.com/MJS-Ermine/Bot" }
    status: { zh: 團隊作品｜加框的檔案保留了我 demo 的關鍵字清單與 GPT 範例, en: "Team project | The framed file kept my demo's keyword lists and GPT examples" }
    scope: team
    verified: true
    source: GitHub MJS-Ermine/Bot（2025-05-24 定版；2026-12-01 讀檔案樹與 README）
  stack: [Flask, LINE Messaging API, OpenAI API (gpt-4o-mini), CKIP Transformers, BERT] # 取自團隊定版的程式碼（requirements.txt 只列 Flask、openai；CKIP 在 Fraud-Sentiment，BERT 在 frauddetect.py）；不連首頁的方法與工具。Python 先不列：VERIFIED_PROFILE 記委託人 2026-11-23「網站不列 Python」，待她確認這裡可不可以列
  outcomes:
    - { text: { zh: 2025 NCCU INNOFEST 期末聯展展出, en: Shown at the 2025 NCCU INNOFEST final exhibition }, scope: team, verified: true, source: 政大人工智慧跨域研究中心公告（2025-06-02 至 06-04，四維堂） }
  evidence:
    - { label: { zh: 我的 demo 程式碼（GitHub）, en: "My demo code (GitHub)" }, href: "https://github.com/ioozy/-", kind: file } # 團隊定版的連結移到專案結構視窗
---
