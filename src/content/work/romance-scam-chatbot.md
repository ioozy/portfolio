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
dek: { zh: "九人團隊做的詐騙階段偵測 LINE Bot，2025 年 6 月在政大 INNOFEST 展出；我做了測試對話與階段偵測、關鍵字判斷的初版 demo。", en: "A nine-person team's LINE bot flagging scam stages, shown at NCCU INNOFEST in June 2025. My part: test dialogues and a first detection demo." } # D-C185（委託人 2026-12-02 選 B）：實務模板的 dek 只進 meta、og 文字、JSON-LD、llms.txt，不印在畫面；補上她做的部分（「初版 demo」對應 myPart，文案真實性複審）
period: { start: 2025-02, end: 2025-06, verified: true } # 113-2 學期課程（INNOFEST 是 113-2 課程期末聯展，2025-06-02 至 06-04，政大人工智慧跨域研究中心公告）；委託人 2026-12-01 確認 2025.02–2025.06
context: coursework
lenses: [story]
role: { zh: 測試對話生成、階段偵測與關鍵字判斷, en: "Test dialogues, stage detection and keyword rules" } # 對應我做的部分的三件事（文案真實性複審 #8）
skills: { zh: 測試資料設計、規則判斷與 GPT 串接, en: "Test data design, rule-based detection, GPT integration" } # D-C232：可轉移能力（PM 擬稿，待委託人確認）；取自這一頁的「我做的部分」與角色，不新增事實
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
  # 對話示範（D-C177，委託人 2026-12-01 附當時 LINE Bot 的截圖：「可以幫我設計成更像聊天對話的樣子嗎？」）：照截圖重現，不放截圖本身（頭像、帳號名是組員的，不放）。
  #   訊息「這是銀行帳號 000-123-456，現在轉帳就能解凍」與時間「上午 10:21」照截圖；回覆卡的格式照團隊定版 conversation_service.py 的 Flex 卡片
  #   （「目前階段：{n}（{階段名}）」「觸發因子：」「建議行動：」、按鈕「為何這樣判斷？」「如何防範？」）；階段名、觸發因子、建議取自 detection_service.py 的 STAGE_INFO[4]、LABEL_DESC["payment"]。
  #   截圖的階段字是紅色（程式碼：階段 3 以上用紅色）；網站沒有紅色 token，用 --ui-deep
  chat:
    heading: { zh: 對話示範, en: Example reply }
    title: { zh: LINE 測試畫面, en: LINE test chat }
    bot: { zh: 詐騙偵測機器人, en: Scam detection bot }
    input: { zh: 這是銀行帳號 000-123-456，現在轉帳就能解凍, en: "Here's the bank account, 000-123-456. Transfer now and it'll be unfrozen." }
    time: { zh: 上午 10:21, en: "10:21 AM" }
    card: { zh: 目前階段：4（付款引導期）, en: "Current stage: 4 (payment coaching)" }
    rows:
      - { k: { zh: 觸發因子, en: Trigger }, v: { zh: 經濟榨取：金錢索求, en: "Economic extraction: asking for money" } }
      - { k: { zh: 建議行動, en: Suggested action }, v: { zh: 金錢索求已出現，建議立即停止匯款並求助 165, en: "A money request has appeared: stop any transfer now and call the 165 anti-fraud hotline" } }
    buttons:
      - { zh: 為何這樣判斷？, en: Why this stage? }
      - { zh: 如何防範？, en: How to stay safe? }
    note: { zh: 照團隊 LINE Bot 的測試畫面重現；訊息是測試用的句子，不是真實對話。, en: "Recreated from a test screen of the team's LINE bot. The message is a test sentence, not a real conversation." }
    scope: team
    verified: true
    source: 委託人 2026-12-01 提供的 LINE Bot 截圖；MJS-Ermine/Bot conversation_service.py 的 Flex 卡片、detection_service.py 的 STAGE_INFO、LABEL_DESC
  projects:
    - title: { zh: 六階段檢測模型, en: Six-stage detection model }
      display: stickers # D-C178（委託人 2026-12-01 選 B）：六張貼紙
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
  # 專案結構（D-C178，委託人 2026-12-01 選 C，取代 D-C176 的檔案樹）：架構圖，一則訊息在團隊定版 MJS-Ermine/Bot 裡經過的檔案，順序取自程式碼的呼叫
  #   （bot/line_webhook.py → services/conversation_service.py → services/domain/detection/detection_service.py；回覆由 clients/line_client.py 送出 Flex 卡片；2026-12-01 讀 import）。
  #   加框＝她 demo 的關鍵字清單與 GPT 範例所在的檔案（文案真實性複審：團隊版改寫了門檻與推階段規則，只寫「保留」）
  arch:
    heading: { zh: 專案結構, en: Project structure }
    steps:
      - { tag: LINE, k: { zh: 使用者傳訊息, en: User sends a message } }
      - { tag: bot/, k: { zh: 接收訊息, en: Receives it }, file: line_webhook.py }
      - { tag: services/, k: { zh: 對話流程, en: Runs the conversation }, file: conversation_service.py }
      - { tag: detection/, k: { zh: 判斷階段, en: Judges the stage }, file: detection_service.py, mine: true }
      - { tag: clients/, k: { zh: 回覆卡片, en: Sends the reply card }, file: line_client.py }
    others: { zh: 其他：data/ 詐騙範例、階段定義｜Fraud-Sentiment/ 模型訓練：斷詞、標註、分類｜utils/ 紀錄與錯誤處理, en: "Also in the repo: data/ (scam examples, stage definitions), Fraud-Sentiment/ (model training: segmentation, tagging, classification), utils/ (logging and error handling)" }
    # D-C180：桌面的檔案總管（說明取自檔名、README 與檔案開頭；frauddetect 沒有被 import，2026-12-01 查）
    explorer:
      # D-C184：每個資料夾的檔案取自 MJS-Ermine/Bot 的檔案樹（2026-12-01），說明取自檔名與檔案開頭的說明文字；frauddetect 沒有被 import；storage_service 檔頭寫「棄用」
      folders:
        - name: Bot/
          v: { zh: 專案根目錄, en: Project root }
          path: Bot
          files:
            - { name: app.py, v: { zh: 主程式：啟動服務、串起各模組, en: "Entry point: starts the app and wires the modules" } }
            - { name: config.py, v: { zh: 讀取環境變數（LINE、OpenAI 金鑰）, en: "Reads settings (LINE and OpenAI keys)" } }
            - { name: requirements.txt, v: { zh: 套件清單, en: Package list } }
            - { name: Procfile, v: { zh: 部署設定, en: Deployment setting } }
        - name: bot/
          v: { zh: 接收 LINE 訊息, en: Receives LINE messages }
          depth: 1
          path: Bot › bot
          files:
            - { name: line_webhook.py, v: { zh: 接收 LINE 訊息，交給對話服務, en: "Receives LINE messages and passes them on" } }
        - name: clients/
          v: { zh: LINE 與分析 API, en: LINE and analysis APIs }
          depth: 1
          path: Bot › clients
          files:
            - { name: line_client.py, v: { zh: 呼叫 LINE API 回覆訊息, en: Calls the LINE API to reply }  }
            - { name: analysis_api.py, v: { zh: 外部分析 API 的用戶端, en: Client for an external analysis API } }
        - name: services/
          v: { zh: 對話流程與回覆, en: Conversation flow and replies }
          depth: 1
          path: Bot › services
          files:
            - { name: conversation_service.py, v: { zh: 對話流程與回覆卡片, en: Conversation flow and reply cards } }
            - { name: domain/storage_service.py, v: { zh: 對話紀錄儲存（已棄用）, en: Chat history storage (retired) } }
        - name: domain/detection/
          v: { zh: 判斷詐騙, en: Scam detection }
          depth: 2
          open: true
          path: services › domain › detection
          files:
            - { name: detection_service.py, v: { zh: 正則規則＋GPT, en: Regex rules + GPT }, mine: true }
            - { name: local_detection.py, v: { zh: 本地規則的檢測策略, en: Local rule-based strategy } }
            - { name: api_detection.py, v: { zh: 外部 API 的檢測策略, en: External API strategy } }
            - { name: base.py, v: { zh: 檢測策略的共同介面, en: Shared interface for strategies } }
            - { name: frauddetect.py, v: { zh: BERT 分類器（未接入判斷）, en: "BERT classifier (not wired in)" } }
            - { name: image_detection.py, v: { zh: 圖片訊息, en: Image messages } }
        - name: data/
          v: { zh: 詐騙範例、階段定義, en: "Scam examples, stage definitions" }
          depth: 1
          path: Bot › data
          files:
            - { name: scam_data.json, v: { zh: 詐騙範例與判斷指標, en: Scam examples and indicators } }
            - { name: stage_definitions.json, v: { zh: 詐騙階段的定義, en: Scam stage definitions } }
        - name: Fraud-Sentiment/
          v: { zh: 模型訓練：斷詞、標註、分類, en: "Model training: segmentation, tagging, classification" }
          depth: 1
          path: Bot › Fraud-Sentiment
          files:
            - { name: pipeline/, v: { zh: 斷詞、關鍵字、情感、分類模組, en: "Segmentation, keyword, sentiment, classifier modules" } }
            - { name: train_classifier.py, v: { zh: 訓練分類模型, en: Trains the classifier } }
            - { name: finetune_ws.py, v: { zh: 微調斷詞模型, en: Fine-tunes word segmentation } }
            - { name: theory_stage_classifier.py, v: { zh: 依理論分類詐騙階段, en: Theory-based stage classifier } }
            - { name: batch_infer.py, v: { zh: 批次推論, en: Batch inference } }
            - { name: tests/, v: { zh: 單元測試, en: Unit tests } }
        - name: utils/
          v: { zh: 紀錄與錯誤處理, en: Logging and error handling }
          depth: 1
          path: Bot › utils
          files:
            - { name: logger.py, v: { zh: 紀錄, en: Logging } }
            - { name: error_handler.py, v: { zh: 錯誤處理, en: Error handling } }
            - { name: validator.py, v: { zh: 檢查 LINE 對話匯出格式, en: Checks LINE chat export format } }
            - { name: agents/agent_factory.py, v: { zh: 建立 AI 代理, en: Creates AI agents } }
    link: { text: { zh: 在 GitHub 看團隊定版, en: "See the team's final version on GitHub" }, href: "https://github.com/MJS-Ermine/Bot" }
    status: { zh: 團隊作品｜加框的檔案保留了我 demo 的關鍵字清單與 GPT 範例, en: "Team project | The framed file kept my demo's keyword lists and GPT examples" }
    scope: team
    verified: true
    source: GitHub MJS-Ermine/Bot（2025-05-24 定版；2026-12-01 讀 app.py、bot/line_webhook.py、services/conversation_service.py 的 import 與 README）
  stack: [Flask, LINE Messaging API, OpenAI API (gpt-4o-mini), CKIP Transformers, BERT] # 取自團隊定版的程式碼（requirements.txt 只列 Flask、openai；CKIP 在 Fraud-Sentiment，BERT 在 frauddetect.py）；不連首頁的方法與工具。Python 先不列：VERIFIED_PROFILE 記委託人 2026-11-23「網站不列 Python」，待她確認這裡可不可以列
  outcomes:
    - { text: { zh: 2025 NCCU INNOFEST 期末聯展展出, en: Shown at the 2025 NCCU INNOFEST final exhibition }, scope: team, verified: true, source: 政大人工智慧跨域研究中心公告（2025-06-02 至 06-04，四維堂） }
  evidence:
    - { label: { zh: 我的 demo 程式碼（GitHub）, en: "My demo code (GitHub)" }, href: "https://github.com/ioozy/-", kind: file } # 團隊定版的連結移到專案結構視窗
---
