/**
 * 介面字串。`const en: typeof zh`：少一個 key，`astro check` 就會失敗（TS 3.2）。
 * 來源寫在行尾。英文介面字串已全部補齊（審查修正 2026-10-20，HR#2、IA#15）；
 * 還沒有定案的字串仍寫「待補」（目前只有沒用到的工具組名），正式版由 integrity 擋下（E-INT-17），畫面上不會出現（待補不上畫面，HR#3）。
 */
const P = '待補';
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const zh = {
  skip: '跳到主要內容', // TS 7
  nav: { work: '作品', about: '關於', contact: '聯絡' }, // D-C132：作品／關於／聯絡
  langSwitch: 'English', // spec 5.3：中文頁顯示「English」
  // 右下角的懸浮選單（D-C160）：玻璃球按下去沿弧線展開三個選項；閱讀模式只在有這個功能的頁面出現
  floatMenu: { label: '更多', lang: '中 / En', langTo: '切換到英文版', read: '閱讀模式', readOff: '回到原版', top: '回到頂端' },
  menu: '選單', // spec 5.5
  menuClose: '關閉選單', // 規格沒寫；介面控制鈕的字，不是事實
  navAbout: { me: '關於我', build: '這個網站怎麼做的' }, // D-C140：「關於」底下的兩頁（頁名同各頁標題）
  navProjects: (work: string) => `${work}的專案`, // D-C140：下拉選單裡專案那一欄的分類名（作品短名＋的專案）
  resume: '下載履歷', // 公開履歷下載區入口
  resumeTail: '', // 手機英文頁窄螢幕時視覺上收起的尾段（中文整個按鈕都留著）
  now: {
    available: '可到職', // AD 5.2
    role: '期待職位', // D-C159：委託人 2026-11-26「標題請改成『期待職位／尋找職位』之類的說法」（英文本來就是 Seeking）
    education: '學歷', // D-C49
    exchange: '交換',
    languages: '語言',
    updated: '更新於',
    availableValue: (m: string) => `${m} 起全職`, // AD 4.4
    graduation: (m: string) => `（${m} 畢業）`, // spec 6.2：括號寫畢業
    remote: '可線上面試', // spec 6.2
    programs: '學程', // D-C155：手機封面的資訊框（學歷的第二行：學分學程與微學程）
  },
  work: {
    heading: '作品', // spec 6.3（P-04）
    groups: { realestate: '不動產分析', communication: '溝通與企劃', code: '程式專案' }, // D-C29（委託人 2026-10-20）：取代視角篩選；D-C175（委託人 2026-12-01 授權命名）：第三組放 GitHub 上的專案
    read: '閱讀案例 →', // AD 5.4
    teamTag: '團隊作品＋我的角色', // 團隊作品一律標（CLAUDE.md）
    teamTagShort: '團隊作品', // 案例頁頁首、照片的團隊印章
    folders: '個資料夾', // 資料夾視窗標題列：C:\作品　5 個資料夾
    accent: 'Work', // 區塊大標旁的草寫（Allura）；英文頁沒有
    folderStatus: '點一下資料夾，打開案例。', // 資料夾視窗的狀態列
  },
  cover: {
    side: '現況', // 封面右欄的地標名稱
    guides: '導讀',
    linkedin: 'LinkedIn 完整經歷', // 封面第二顆按鈕（審查 IA#12）：網站不重複履歷清單（D-C08），完整經歷在 LinkedIn
    photoLabel: '大頭照位置，授權後放入，套藍色雙色調',
    photoAlt: '陳竹筠在街上拿著相機拍照', // D-C74：封面照片的替代文字（只寫照片裡看得到的事）
  },
  meta: {
    role: '我的角色', // 「角色」與「我的角色」統一（審查 IA#13）
    skills: '能力', // D-C232：案例頁規格表，這件作品展現的可轉移能力
    team: '團隊',
    period: '參與期間', // 案例頁規格列：她的參與期間，不是研究或作品的期間（審查 IA#13）
    type: '類型',
    tools: '工具',
    stack: '團隊技術', // D-C176：程式專案頁的技術列（團隊用的技術，不是她個人的技能；不連到首頁的方法與工具）
    mine: '我做的', // D-C176：專案結構裡她做的東西所在的位置
    swipe: '左右滑動 →', // D-C179
    place: '地點',
    origin: '起源',
    host: '見習機構', // D-C139
    teamWithheld: '人數不公開', // D-T17（研究方法審查 G1：不留白，寫明確的字）
    published: (m: string) => `論文刊登 ${m}`, // 大巨蛋：期間欄旁（審查 HR#8）
  }, // AD 5.4、4.6
  teamOf: (n: number) => `${n} 人`,
  context: { internship: '實習', research: '研究', coursework: '課程', extracurricular: '課外' }, // spec 6.6（P-05）
  index: {
    heading: '其他作品', // AD 4.3
    cols: { year: '年份', work: '作品', type: '類型', role: '我的角色', outcome: '成果' }, // spec 6.6（視角欄拿掉，D-C29）
    note: '註：只列公開數據；標「（團隊）」的是團隊成果。', // AD 40-G2 R-05：手機沒有欄，不提「成果欄」
  },
  /** 首頁的「其他經歷」表（Campus.astro；原本是委託人 2026-10-19 建議的「課外活動與社團」小區塊） */
  campus: {
    heading: '其他經歷', // D-C91：原本「課外活動與社團」；經歷區拿掉後，作品沒涵蓋的經歷都列在這裡
    cols: { org: '組織', type: '類型', role: '角色', period: '期間' },
    present: '現在', // 進行中的角色：「2026.07–現在」
  },
  /**
   * 首頁的「索取履歷」區塊（D-C10、D-C16）：履歷 PDF 不公開放在網頁上，頂列與頁尾的按鈕連到這裡。網站自己的表單，背後送到委託人的 Google 表單。
   * errors 的 {label} 由 src/scripts/resume-form.ts 換成欄位名稱（字串，不是函式：要能放進 data 屬性）。文案是團隊代寫稿，她上線前簽核（D-C09）。
   */
  welcome: {
    title: '歡迎', // D-C68：歡迎視窗的標題列中英文頁都用英文那一個（ui.en.welcome.title）；這裡只為了兩種語言的 key 一致
    prompt: '請選擇介面語言', // 視窗裡中英並列（訪客還沒選語言）
    close: '關閉',
  },
  resumeRequest: {
    heading: '索取客製版履歷', // D-C198（委託人 2026-12-03）：公開版可以直接下載，表單只給要客製版的人；原本「索取履歷」會讓人以為要申請才拿得到
    open: '填寫索取表單', // D-C67：首頁最下方的按鈕，按下去彈出表單視窗
    close: '關閉', // 視窗標題列 × 的報讀名稱
    intro: '公開版履歷可以直接下載。若您有興趣，也歡迎填寫下方表單，寫下想了解的職缺或方向，我會依職缺調整履歷，於 1–3 個工作天內寄給您。也歡迎透過 LinkedIn 私訊與我聯繫。', // D-C151（委託人 2026-11-25）：公開版已可下載（D-C126），原本「履歷不公開放在網頁上」和下載區矛盾；語氣放柔和（委託人：初出社會的新人，不要太高傲）。D-C33、D-C34 的 1–3 個工作天保留
    privacy: '填寫的資料只用來寄送履歷。',
    preparing: '表單準備中。',
    fallback: '填寫索取表單（Google 表單）', // formId 還沒有時的主按鈕；有了之後放在表單下方當備援（fallbackUrl）
    fallbackLead: '送出有問題時：',
    required: '必填',
    optional: '選填',
    submit: '送出',
    sending: '送出中',
    sent: '已收到，我會在 1–3 個工作天內寄送履歷。',
    errors: { text: '請填寫「{label}」', choose: '請選擇「{label}」', email: '請填寫有效的 email，例如 name@example.com' },
  },
  resumes: {
    heading: '履歷',
    // D-C227：四個版本（鍵名對應 src/lib/resume-versions.ts）
    names: { valuation: '不動產估價與顧問版', research: '不動產研究與投資版', business: '商業分析版', bd: '商務開發與行銷版' },
    fits: { valuation: '適合：估價、顧問 Analyst', research: '適合：研究、資本市場、投資 Analyst', business: '適合：商業分析、營運分析、市場研究', bd: '適合：商務開發、合作夥伴、行銷' },
    chinesePdf: '中文 PDF',
    englishPdf: 'English PDF',
    updated: '公開版 · 更新於 2026.12', // D-C151：拿掉「去個資」（外部健檢：讀者會猜刪了哪些欄位）
    requestForm: '若想看依貴公司職缺調整的版本，歡迎填寫表單 →', // D-C151：語氣放柔和
    thumbAlt: (version: string) => `${version}履歷第一頁的縮圖`,
    thumbAltEn: (version: string) => `First page of the ${version} résumé`,
  },
  tools: {
    heading: '方法與工具', // 審查 IA#10
    groups: {
      're-analysis': '不動產分析', // AD 5.8
      data: '資料與分析',
      docs: '文件與簡報', // D-C66：依用途分組
      design: '設計與影像',
      collab: '協作',
      ai: 'AI 工具',
    },
  },
  footer: {
    heading: '聯絡',
    copy: '複製', // spec 6.8
    copied: '已複製',
    mailLabel: (email: string) => `寄信到 ${email}`,
    version: '版本', // spec 6.8
    updated: '更新日期',
    sources: '資料出處',
    copyright: '版權', // D-C199：版權列的欄名（只給螢幕閱讀器）；原本寫「©」，讀出來、複製出來是「© © 2026 陳竹筠」
    edition: (n: number) => `第 ${n} 版`, // AD 4.4
    domeSource: '大巨蛋交易：內政部實價登錄；座標以 Google Maps API 地理編碼', // AD 4.4
  },
  /** 作品底下的專案頁（D-C107）：作品頁的專案資料夾、專案頁的頁首與下一個 */
  project: {
    projectNav: '專案導覽',
    excerpt: '專訪節錄', // D-C173：專案頁最前面的原文節錄
    readMore: 'Read more…', // D-C174：節錄是英文，展開鈕跟著用英文（委託人：「read more... 的設計」）
    readLess: 'Show less',
    shown: '展出',
    no: (i: number, n: number) => `專案 ${i} / ${n}`,
    backToWork: (t: string) => `回到作品：${t}`, // D-C215：專案頁頂端的返回連結寫明回到哪裡
    prev: '上一個',
    next: '下一個',
    partOf: '屬於', // 頁首：「屬於：加拿大臺灣節策展見習」，連回作品頁
    links: '連結',
    nextProject: '下一個專案',
    status: '點一下資料夾，打開專案。',
    open: '開啟', // 作品頁「我做的部分」貼紙連到專案頁（D-C111）
  },
  case: {
    no: (n: number, total: number) => `No. ${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, // ab2：技術註記的寫法
    photoLabel: '照片位置，授權後放入，套藍色雙色調',
    prev: '上一件',
    next: '下一件',
    backTo: '回到', // 最後一件的「下一件」循環回第一件時，寫「回到 No. 01」（審查 IA#12）
    sections: {
      myPart: '我做的部分', // spec 7
      question: '問題',
      approach: '方法',
      decisions: '決策',
      findings: '發現',
      implication: '對投資與開發的意涵',
      limitation: '限制',
      next: '下一步',
      citation: '出處',
      evidence: '證據',
      also: '其他參與', // D-C92：實務頁的選填段落
      projects: '專案', // D-C95：Y2K 小視窗的段落名
      learned: '學到的', // D-C106：實務頁她自己的反思
      unresolved: '還沒解決的', // D-C106
      how: '做法', // D-C97：代表貼文的做法（小字，排在結果後面）
      nextWork: '下一件',
      // 實務模板（R-11）：情境、成果；professional 另有保密說明（spec 8.4 的圖說用字）
      situation: '情境',
      outcomes: '成果',
      confidential: '依保密原則不揭露客戶與案名',
    },
  },
  /** 照片故事（案例頁頁首與正文之間；photos 非空才出現） */
  photoStory: {
    label: '照片',
    stripLabel: '照片，可以左右捲動', // D-C167：頁尾一行滑動的照片列（可聚焦的捲動區）
    heading: '活動照片', // D-C167：頁尾照片區的小標（委託人 2026-11-30：「單獨給一欄放『活動照片』」）
    photoBy: '攝影：', // 署名前的字（委託人 2026-11-30：「請加攝影」）
    mapAlt: (names: string) => `示意地圖：${names}；示意，不按比例`,
    mapNote: '示意，不按比例',
    scrapCenter: ['公開貼文', '截圖待提供'] as string[], // 沒有截圖時的佔位字（只有版型展示頁用到）
    scrapNote: 'only public posts', // 貼紙上的技術註記，兩種語言都這樣寫
  },
  fig: (n: number) => `圖 ${n}`, // AD 7-3
  table: (n: number) => `表 ${n}`,
  dome: {
    legend: '時期', // TS 4.1
    byDate: '依樣本日期', // spec 8.2
    count: (n: number) => `${n} 筆`,
    readout: (label: string, n: number) => `${label}　${n} 筆`, // spec 8.2；D-C152：拿掉距離中位數
    center: '大巨蛋',
    north: '北',
    sampling: '2.5 km｜抽樣範圍｜（無樣本）', // spec 8.2（P-01）；「｜」是圖內換行處；由上到下最短的在最上面，左下角的三角形下面比較寬（R-04）
    nearest: (d: string) => `最近 ${d}`,
    farthest: (d: string) => `最遠 ${d}`,
    plateLegend: (label: string, n: number, rest: number) => `● ${label} ${n} 筆　○ 其他兩期 ${rest} 筆`, // spec 8.2
    band: '距離帶',
    total: '合計',
    /** spec 8.2 圖說的要素 1–6（措辭後補），數字由 build 算出 */
    caption: (n: number, within: number, maxDeg: string, lo = '0.25', hi = '1.25') =>
      [
        `臺北大巨蛋周邊 ${n} 筆住宅交易的位置，依直線距離與方位繪製，無底圖`,
        '點＝樣本位置，不代表價格',
        `抽樣範圍 2.5 km；${within} 筆在 1.25 km 內`,
        `樣本集中在距大巨蛋 ${lo}–${hi} km`, // 範圍由 transactions.json 算出（DomeDots.astro；tests/dome.test.ts 守住）
        `同址與相鄰的點沿距離環錯開；距離為原值，方位最多偏移 ${maxDeg}°`, // 第 4 點：同址與相鄰的點；N 由 build 從實際畫出的點算出，含 D-T27 的鬆開（研究方法審查、PM）
        '資料：內政部實價登錄。座標以 Google Maps API 地理編碼，直線距離以 Haversine 公式計算；位置依門牌區間近似', // D-C46：照論文（原本寫 Excel 不對）
      ].join('。') + '。',
    /** 文字替代：各期 n、日期範圍、252 m–1.9 km（spec 8.2） */
    summary: (parts: string[]) => `${parts.join('、')}。`, // D-C152：不放日期範圍與最近／最遠距離
    summaryPart: (label: string, n: number) => `${label} ${n} 筆`,
    tableTitle: '各距離帶、各期的成交筆數', // 表 1 表題（審查 HM#6）
    /** 圖 1 研究流程圖（D-C222） */
    process: {
      title: '研究流程', // 圖號後面的短標題
      caption: '編號是資料從取得到結果的順序；藍色粗線是我負責的步驟，其他步驟由研究團隊分工完成',
      mine: '我負責',
    },
    /** 圖 2 期別時間軸（D-C222） */
    timeline: {
      title: '研究期別',
      caption: '三個期別以公開事件為界；條的長度＝期別的時間長度，不代表價格。各期的價格差異與精確數值見期刊原文',
    },
    tableNote: '距離帶含下限、不含上限；最後一帶含 2.5 km。', // 圖 1 的距離環計數用同一條規則（dome.ts 的 inRing）
    /** 點圖視窗的距離環篩選（視覺方向定案）：按鈕、狀態列、圖例 */
    rings: {
      label: '距離環',
      all: '全部',
      ring: (m: number) => `${m / 1000} km`,
      statusAll: (total: number) => `顯示全部 ${total} 筆樣本位置。`,
      status: (m: number, n: number, total: number) => `標出距離小於 ${m / 1000} km 的 ${n} 筆樣本位置（共 ${total} 筆）。`, // 含下限、不含上限，和表 1 同一條規則（審查 HM#6）
      legendCenter: '圓心：大巨蛋',
      legendRings: '距離環 0.5／1／1.25 km；樣本集中在 1.25 km 內',
      legendOuter: '外圈 2.5 km：抽樣範圍',
      legendDot: '點＝樣本位置，不代表價格',
      center: (lat: number, lng: number) => `center ≈ ${lat}°N ${lng}°E`, // 技術註記，兩種語言都這樣寫
      n: (n: number) => `n = ${n}`,
    },
  },
  /**
   * 圖 2：時期效果（spec 8.3）。期別名稱與線段位置來自 study.yaml，這裡只有圖上的固定字。
   * 委託人 2026-10-19（D-C11）：網站不寫論文的精確係數，也不放標準誤與顯著水準；正文、圖說、註腳一律只寫「約一成」。
   */
  effects: {
    title: '時期效果', // 圖號後面的短標題
    caption: '各期是相對參照期的平均差異，不代表期內走勢', // spec 8.3 研究方法審查的條件
    reference: (_label: string) => '參照期（定義為 0）', // spec 8.3；圖上標在零線的線段旁
    noSamples: '無樣本', // spec 8.3：兩段之間沒有樣本的空檔
    n: (n: number) => `n = ${n}`,
    zero: '0', // 縱軸只標 0 基準線；不標百分比刻度（審查 HM#6，D-C11 只寫「約一成」）
    reportedAs: {
      hidden: '線段位置依論文的估計值繪製，各期只標「約一成」；精確數值與顯著性不在這裡列出，完整結果見出處。', // D-C11
      tbc: '', // 數值怎麼標還沒確認時不印這一行（E-INT-12 在正式版擋下）
    },
    journalPage: '期刊頁面', // 完整引用後面的外部連結（委託人 2026-10-19）
    summaryPart: (label: string, dates: string, n: number, approx: string) => `${label} ${dates}，${n} 筆，比參照期${approx}`,
    summaryRef: (label: string, dates: string, n: number) => `${label}（參照期，定義為 0） ${dates}，${n} 筆`,
    summary: (parts: string[]) => `${parts.join('；')}。`,
    eventsTitle: '時間軸上的事件', // D-C222：尺規上的編號圓點對應這張清單
    source: '出處', // 每個事件後面的外部連結
  },
  stakeholder: { crew: '組員', stall: '前導市集攤位', shop: '一番賞店家' }, // spec 6.2、9.2；委託人 2026-10-19：攤位 74 是「市集」、店家 29 是「一番賞」，兩個是各自獨立的活動；志工不寫
  plate: {
    workTypes: '工作類型', // KPMG 三線表的表名（<caption>）：黑體 600、--fs-label、--ink-2，離表頂線 0.25 行，不編號（AD 96；R-05）
    assetTypes: '資產類型', // 委託人提供資產類型後才加的一欄（spec 8.4）
  },
  soloCurated: '（獨立策展）', // 時間條：她獨立策展的那一檔（Q-11；AD 40-G2）。目前不用：委託人不確定是哪一個城市，兩檔都不標
  /** 加拿大 77 天時間條（D-A29／D-A46 的畫法）：月界刻度的字、起訖日、天數 */
  timeline: {
    days: (n: number) => `${n} 天`,
    month: (m: number) => `${m} 月`, // 月界刻度：7 月、8 月、9 月
    day: (m: number, d: number) => `${m}/${d}`, // 起訖日與展覽日期：7/1、9/15
    range: (m: number, a: number, b: number) => `${m}/${a}–${b}`, // 8/28–30
    span: (m: number, a: number, n: number, b: number) => (m === n ? `${m}/${a}–${b}` : `${m}/${a}–${n}/${b}`), // 見習週記的週次：7/1–7、7/29–8/4（跨月）
    alt: (days: number, from: string, to: string, events: string) => `${days} 天的時間條，${from} 到 ${to}；${events}`,
  },
  /** 見習週記（D-C111）：Y2K 視窗的標題列、週次、狀態列（連到她的 Threads） */
  diary: {
    title: '見習週記',
    section: '見習歷程', // 作品頁的區名（D-C114，委託人 2026-11-05 選）
    week: (n: number) => `W${n}`,
    weeks: (n: number) => `${n} 週`,
    status: '每週的完整週記在 Threads',
    read: '在 Threads 讀全文 ↗',
    showWeek: '臺灣節展出週', // 展出週的薄荷綠只是輔助，報讀軟體讀這幾個字（A11）
    festTape: '9 月．臺灣節展出', // 航線上展出週上方的紙膠帶（委託人 2026-11-05 指定文字；和「7 月」「8 月」一樣數字後空一格）
  },
  notFound: {
    title: '查無此地號', // spec 6.9
    note: '這個網址沒有對應的頁面，可能是作品換了網址。', // AD 5.11
    works: '下面是全部五件作品。',
    home: '首頁',
  },
  external: '（外部網站，在新分頁開啟）', // TS 7；D-C139：外部連結在新分頁開啟，報讀器要先知道
  unverified: '〔未查證〕', // 預覽版標出 period.verified: false
};

const en: typeof zh = {
  skip: 'Skip to main content',
  nav: { work: 'Work', about: 'About', contact: 'Contact' }, // D-C132：Work／About／Contact
  langSwitch: '中文', // spec 5.3
  floatMenu: { label: 'More', lang: '中 / En', langTo: 'Switch to Chinese', read: 'Reading mode', readOff: 'Original layout', top: 'Back to top' },
  menu: 'Menu',
  menuClose: 'Close menu',
  navAbout: { me: 'About', build: 'How I built this site' },
  navProjects: (work: string) => `${work} projects`,
  resume: 'Download résumé',
  resumeTail: ' résumé',
  now: {
    available: 'Available',
    role: 'Seeking',
    education: 'Education',
    exchange: 'Exchange',
    languages: 'Languages',
    updated: 'Updated',
    availableValue: (m) => `Full-time from ${m}`, // spec 6.2：日期寫成「Sep 2027」；「全職」依招募 G1 Q-20（只有日期會被讀成畢業或實習開始），Now 列、description、og 同一句
    graduation: (m) => `(graduating ${m})`, // 審查 HR#2（PM 給的句子）
    remote: 'Available for online interviews',
    programs: 'Programs', // D-C155
  },
  work: {
    heading: 'Work',
    groups: { realestate: 'Real estate analysis', communication: 'Communication & planning', code: 'Code projects' }, // D-C29、D-C175；英文介面字串上線前請委託人簽核（D-C09）
    read: 'Read the case →',
    teamTag: 'Team project + my role', teamTagShort: 'Team project', folders: 'folders', accent: '', folderStatus: 'Open a folder to read the case.',
  },
  cover: {
    side: 'At a glance',
    guides: 'Guides',
    linkedin: 'Full history on LinkedIn',
    photoLabel: 'Portrait placeholder; photo to be added, in blue duotone',
    photoAlt: 'Rita Chen taking a photo with a camera on a city street',
  },
  meta: {
    role: 'My role',
    skills: 'Skills', // D-C232
    team: 'Team',
    period: 'My involvement',
    type: 'Type',
    tools: 'Tools',
    stack: 'Team tech stack', // D-C176
    mine: 'My part', // D-C176
    swipe: 'Swipe →', // D-C179
    place: 'Location',
    origin: 'Origin',
    host: 'Host organization', // D-C139
    teamWithheld: 'size not public',
    published: (m) => `Paper published ${m}`,
  },
  teamOf: (n) => `${n} people`,
  context: { internship: 'Internship', research: 'Research', coursework: 'Coursework', extracurricular: 'Extracurricular' }, // spec 6.6
  campus: {
    heading: 'Other experience',
    cols: { org: 'Organization', type: 'Type', role: 'Role', period: 'Period' },
    present: 'present',
  },
  welcome: {
    title: 'Welcome',
    prompt: 'Choose a language',
    close: 'Close',
  },
  resumeRequest: {
    heading: 'Request a tailored résumé', // D-C198
    open: 'Fill in the request form',
    close: 'Close',
    intro: 'You can download the public résumés directly. If you are interested, you are welcome to fill in the form below with the role or area you have in mind; I will tailor my résumé to the role and send it within 1–3 working days. You are also welcome to message me on LinkedIn.', // D-C151
    privacy: 'What you enter is used only to send the résumé.',
    preparing: 'The form is being set up.',
    fallback: 'Fill in the request form (Google Form)',
    fallbackLead: 'If sending does not work: ',
    required: 'required',
    optional: 'optional',
    submit: 'Send',
    sending: 'Sending',
    sent: 'Received. I will send my résumé within 1–3 working days.',
    errors: { text: 'Please fill in “{label}”', choose: 'Please choose “{label}”', email: 'Please enter a valid email, for example name@example.com' },
  },
  resumes: {
    heading: 'Résumé',
    names: { valuation: 'Valuation and advisory version', research: 'Research and investment version', business: 'Business analysis version', bd: 'Business development version' },
    fits: { valuation: 'For valuation and advisory analyst roles', research: 'For research, capital markets and investment analyst roles', business: 'For business, operations and market research analyst roles', bd: 'For business development, partnerships and marketing roles' },
    chinesePdf: 'Chinese PDF',
    englishPdf: 'English PDF',
    updated: 'Public version · Updated Dec 2026', // D-C151
    requestForm: 'If you would like a version tailored to your role, you are welcome to fill in the request form →', // D-C151
    thumbAlt: (version: string) => `First page of the ${version} résumé`,
    thumbAltEn: (version: string) => `First page of the ${version} résumé`,
  },
  index: { heading: 'Other work', cols: { year: 'Year', work: 'Work', type: 'Type', role: 'My role', outcome: 'Outcome' }, note: 'Public figures only; those marked (team) are team results.' }, // note：AD 40-G2 R-05（UX 的建議句）
  tools: {
    heading: 'Methods & tools',
    groups: { 're-analysis': 'Real estate analysis', data: 'Data and analysis', docs: 'Documents and slides', design: 'Design and video', collab: 'Collaboration', ai: 'AI tools' },
  },
  footer: {
    heading: 'Contact',
    copy: 'Copy',
    copied: 'Copied',
    mailLabel: (email) => `Email ${email}`,
    version: 'Edition',
    updated: 'Updated',
    sources: 'Data sources',
    copyright: 'Copyright', // D-C199
    edition: (n) => `Edition ${n}`,
    domeSource: "Taipei Dome sales: Taiwan's actual-price registration (Ministry of the Interior); coordinates geocoded with the Google Maps API",
  },
  project: {
    projectNav: 'Project navigation',
    excerpt: 'From the feature',
    readMore: 'Read more…',
    readLess: 'Show less',
    shown: 'Shown',
    no: (i, n) => `Project ${i} / ${n}`,
    backToWork: (t) => `Back to ${t}`,
    prev: 'Previous',
    next: 'Next',
    partOf: 'Part of',
    links: 'Links',
    nextProject: 'Next project',
    status: 'Open a folder to read the project.',
    open: 'Open',
  },
  case: {
    no: (n, total) => `No. ${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
    photoLabel: 'Photo placeholder; to be added, in blue duotone',
    prev: 'Previous',
    next: 'Next',
    backTo: 'Back to',
    sections: {
      myPart: 'My part',
      question: 'Question',
      approach: 'Approach',
      decisions: 'Decisions',
      findings: 'Findings',
      implication: 'Implications for investment and development',
      limitation: 'Limitations',
      next: 'Next steps',
      citation: 'Citation',
      evidence: 'Evidence',
      also: 'Also involved',
      projects: 'Projects',
      learned: 'What I learned',
      unresolved: 'Still unresolved',
      how: 'How',
      nextWork: 'Next',
      situation: 'Context',
      outcomes: 'Outcomes',
      confidential: 'Client and project names are withheld for confidentiality',
    },
  },
  photoStory: {
    label: 'Photos',
    stripLabel: 'Photos, scroll sideways',
    heading: 'Event photos',
    photoBy: 'Photo: ',
    mapAlt: (names) => `Sketch map: ${names}; schematic, not to scale`,
    mapNote: 'schematic, not to scale',
    scrapCenter: ['public post', 'screenshot to come'],
    scrapNote: 'only public posts',
  },
  fig: (n) => `Fig. ${n}`, // AD 7-4
  table: (n) => `Table ${n}`,
  dome: {
    legend: 'Period',
    byDate: 'by sample date', // 措辭：AD 40-G2 R-10（UX 定稿）
    count: (n) => `n = ${n}`,
    readout: (label, n) => `${label}: n = ${n}`, // D-C152
    center: 'Dome', // F-4（UX 定稿）：圓心標籤最多 5 字元
    north: 'N', // TS 4.1：「北／N」
    sampling: '2.5 km｜radius｜(no samples)', // F-4（UX 定稿）：「｜」是圖內換行處，三行由上到下 6／6／12 字元
    nearest: (d) => `Nearest ${d}`, // F-4：“Nearest 252 m”
    farthest: (d) => `Far ${d}`, // F-4：“Far 1,900 m”（“Farthest” 16 字元放不下）
    plateLegend: (label, n, rest) => `● ${label} ${n} sales  ○ Other two periods ${rest} sales`,
    band: 'Distance band',
    total: 'Total',
    caption: (n, within, maxDeg, lo = '0.25', hi = '1.25') =>
      [
        `Locations of ${n} home sales around the Taipei Dome, plotted by straight-line distance and bearing; no base map`,
        'Dots mark sample locations, not prices',
        `The dashed ring marks the 2.5 km sampling radius; ${within} sales within 1.25 km`, // F-4（UX 定稿）：虛線環＝2.5 km 抽樣半徑
        `Most sales lie ${lo}–${hi} km from the Dome`, // 審查 HM#6：範圍由 transactions.json 算出
        `Dots at the same or neighbouring locations are spread along their distance rings; distances are unchanged, bearings shift by at most ${maxDeg}°`, // F-4：距離保持原值寫 unchanged，不寫 exact
        "Source: Taiwan's actual-price registration (實價登錄), Ministry of the Interior. Coordinates geocoded with the Google Maps API, straight-line distances computed with the Haversine formula; positions approximate to the address range", // 術語統一，首次出現附中文（審查 IA#15）
      ].join('. ') +
      '.',
    summary: (parts) => `${parts.join('; ')}.`, // D-C152
    summaryPart: (label, n) => `${label}: ${n} sales`,
    tableTitle: 'Number of sales by distance band and period',
    process: {
      title: 'Research workflow',
      caption: 'steps are numbered from raw data to results; the thick blue rule marks the steps I handled, the rest were shared across the research team',
      mine: 'My part',
    },
    timeline: {
      title: 'Study periods',
      caption: 'The three periods are bounded by public events; bar length is the length of each period, not price. Price differences and exact values are in the journal article',
    },
    tableNote: 'Each distance band includes its lower bound and excludes its upper bound; the last band includes 2.5 km.',
    rings: {
      label: 'Distance rings',
      all: 'All',
      ring: (m) => `${m / 1000} km`,
      statusAll: (total) => `Showing all ${total} sale locations.`,
      status: (m, n, total) => `Highlighting the ${n} sale locations under ${m / 1000} km (of ${total}).`,
      legendCenter: 'Center: the Dome',
      legendRings: 'Rings at 0.5 / 1 / 1.25 km; most sales lie within 1.25 km',
      legendOuter: 'Outer ring 2.5 km: sampling radius',
      legendDot: 'Dots mark sample locations, not prices',
      center: (lat, lng) => `center ≈ ${lat}°N ${lng}°E`,
      n: (n) => `n = ${n}`,
    },
  },
  effects: {
    title: 'Period effects',
    caption: 'each period is an average difference from the reference period; it does not show a trend within the period',
    reference: (label) => `${label} (reference = 0)`, // F-5（UX 定稿）：“Post-restart (reference = 0)”；期別名稱照 study.yaml（N-10）
    noSamples: 'No samples',
    n: (n) => `n = ${n}`,
    zero: '0',
    reportedAs: {
      hidden: 'Segment positions follow the paper’s estimates and each period is labeled only “about a tenth lower”; exact values and significance are not listed here, and the full results are in the citation.',
      tbc: '',
    },
    journalPage: 'Journal page',
    summaryPart: (label, dates, n, approx) => `${label} ${dates}, n = ${n}, ${approx} than the reference period`,
    summaryRef: (label, dates, n) => `${label} (reference = 0) ${dates}, n = ${n}`,
    summary: (parts) => `${parts.join('; ')}.`,
    eventsTitle: 'Events on the timeline',
    source: 'Source',
  },
  stakeholder: { crew: 'Team members', stall: 'Pre-festival stalls', shop: 'Ichiban Kuji shops' },
  plate: { workTypes: 'Work types', assetTypes: 'Asset types' },
  soloCurated: ' (solo curator)',
  timeline: {
    days: (n) => `${n} days`,
    month: (m) => MON[m],
    day: (m, d) => `${MON[m]} ${d}`,
    range: (m, a, b) => `${MON[m]} ${a}–${b}`,
    span: (m, a, n, b) => (m === n ? `${MON[m]} ${a}–${b}` : `${MON[m]} ${a}–${MON[n]} ${b}`),
    alt: (days, from, to, events) => `${days}-day timeline, ${from} to ${to}; ${events}`,
  },
  diary: {
    title: 'Weekly notes', // 手機標題列放得下「11 weeks」
    section: 'Internship log',
    week: (n) => `W${n}`,
    weeks: (n) => `${n} weeks`,
    status: 'Full weekly notes on Threads',
    read: 'Read on Threads ↗',
    showWeek: 'TAIWANfest week',
    festTape: 'Sep · TAIWANfest', // 比照中文頁「9 月．臺灣節展出」（委託人 2026-11-05）
  },
  notFound: { works: 'All five works are below.', title: 'No such parcel', note: 'There is no page at this address; the work may have moved.', home: 'Home' }, // AD 5.11
  external: '(external site, opens in a new tab)',
  unverified: '〔unverified〕',
};

export const ui = { zh, en };
export type Ui = typeof zh;

/** 函式型字串用範例引數展開；引數型別不符（例：要陣列的）丟錯時當作沒有佔位 */
function callWithSamples(fn: (...a: unknown[]) => unknown): string {
  try {
    return String(fn(1, 1, '1'));
  } catch {
    return '';
  }
}

/** 找出還寫著「待補」的字串（給 integrity 用） */
export function pendingUiKeys(dict: object = en, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(dict)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string' && v.includes(P)) out.push(key);
    else if (typeof v === 'function' && callWithSamples(v as (...a: unknown[]) => unknown).includes(P)) out.push(key);
    else if (v && typeof v === 'object') out.push(...pendingUiKeys(v, key));
  }
  return out;
}
