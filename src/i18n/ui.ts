/**
 * 介面字串。`const en: typeof zh`：少一個 key，`astro check` 就會失敗（TS 3.2）。
 * 來源寫在行尾。英文介面字串已全部補齊（審查修正 2026-10-20，HR#2、IA#15）；
 * 還沒有定案的字串仍寫「待補」（目前只有沒用到的工具組名），正式版由 integrity 擋下（E-INT-17），畫面上不會出現（待補不上畫面，HR#3）。
 */
const P = '待補';
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const zh = {
  skip: '跳到主要內容', // TS 7
  nav: { work: '作品', experience: '經歷', tools: '方法與工具', contact: '聯絡' }, // spec 5.2；「工具」改「方法與工具」（審查 IA#10，PM 決定）：這一區其實是方法索引
  langSwitch: 'English', // spec 5.3：中文頁顯示「English」
  menu: '選單', // spec 5.5
  menuClose: '關閉選單', // 規格沒寫；介面控制鈕的字，不是事實
  resume: '索取履歷', // 履歷 PDF 不公開放在網頁上（D-C10）：按鈕連到首頁的「索取履歷」區塊（D-C16）
  resumeTail: '', // 手機英文頁窄螢幕時視覺上收起的尾段（中文整個按鈕都留著）
  now: {
    available: '可到職', // AD 5.2
    role: '職位',
    exchange: '交換',
    languages: '語言',
    updated: '更新於',
    availableValue: (m: string) => `${m} 起全職`, // AD 4.4
    graduation: (m: string) => `（${m} 畢業）`, // spec 6.2：括號寫畢業
    remote: '可線上面試', // spec 6.2
  },
  work: {
    heading: '作品', // spec 6.3（P-04）
    filter: '依視角篩選', // spec 6.4
    all: '全部', // AD 5.5
    notInLens: '不在目前視角', // spec 6.3
    notInLensShort: '不在此視角', // spec 6.3（手機摺疊列）
    read: '閱讀案例 →', // AD 5.4
    status: '顯示 {n} 件：{lenses}（共 {total} 件）', // TS 4.3
    statusAll: '顯示全部 {total} 件',
    or: ' 或 ',
    teamTag: '團隊作品＋我的角色', // 團隊作品一律標（CLAUDE.md）
    teamTagShort: '團隊作品', // 案例頁頁首、照片的團隊印章
    folders: '個資料夾', // 資料夾視窗標題列：C:\作品　5 個資料夾
    accent: 'Work', // 區塊大標旁的草寫（Ballet）；英文頁沒有
    folderStatus: '點一下資料夾，打開案例。', // 資料夾視窗的狀態列
  },
  cover: {
    side: '現況', // 封面右欄的地標名稱
    guides: '導讀',
    linkedin: 'LinkedIn 完整經歷', // 封面第二顆按鈕（審查 IA#12）：網站不重複履歷清單（D-C08），完整經歷在 LinkedIn
    photoLabel: '大頭照位置，授權後放入，套藍色雙色調',
    photoPending: 'photo pending · 授權後放入', // 照片位上的註記（技術註記，兩種語言都這樣寫）
  },
  lens: {
    place: { name: 'Place', sub: '空間與市場' }, // TS 4.3
    people: { name: 'People', sub: '使用者與受眾' },
    story: { name: 'Story', sub: '活動與展覽' },
  },
  meta: {
    role: '我的角色', // 「角色」與「我的角色」統一（審查 IA#13）
    team: '團隊',
    period: '參與期間', // 案例頁規格列：她的參與期間，不是研究或作品的期間（審查 IA#13）
    type: '類型',
    lens: '視角',
    tools: '工具',
    place: '地點',
    origin: '起源',
    teamWithheld: '人數不公開', // D-T17（研究方法審查 G1：不留白，寫明確的字）
    published: (m: string) => `論文刊登 ${m}`, // 大巨蛋：期間欄旁（審查 HR#8）
  }, // AD 5.4、4.6
  teamOf: (n: number) => `${n} 人`,
  context: { internship: '實習', research: '研究', coursework: '課程', extracurricular: '課外' }, // spec 6.6（P-05）
  experience: {
    heading: '經歷',
    readout: (m: string, n: number, list: string) => `${m}　同時進行 ${n} 項：${list}`, // spec 6.5；只在已查證的項目 ≥2 時用（N-5）
    readoutOne: (m: string, list: string) => `${m}　進行中：${list}`, // 只有一項時不說「同時」
    readoutNone: (m: string) => `${m}　沒有進行中的項目`,
    readoutPending: (list: string) => `（期間未查證，未計入：${list}）`, // 預覽版才有：未查證的期間不算進「同時進行」（N-5）
    layerNo: (n: number) => `（No. ${String(n).padStart(2, '0')}）`, // 讀數指回精選作品（AD 90）；編號全站用「No. 01」（審查 IA#4）；讀數是純文字，只有各層本身是連結（spec 6.5）
    ground: '同時進行的項目數', // 地表線左側的小字（AD 5.6）
    present: '現在', // 進行中的段：手機清單寫「2026.07–現在」（104 社群合作夥伴）
    month: '選擇月份', // spec 6.5
  },
  index: {
    heading: '其他作品', // AD 4.3
    cols: { year: '年份', work: '作品', type: '類型', role: '我的角色', outcome: '成果', lens: '視角' }, // spec 6.6
    note: '註：只列公開數據；標「（團隊）」的是團隊成果。', // AD 40-G2 R-05：手機沒有欄，不提「成果欄」
  },
  /** 首頁的「課外活動與社團」小區塊（委託人 2026-10-19 建議；Campus.astro）：地層「課外活動與社團」一層連到這裡 */
  campus: {
    heading: '課外活動與社團',
    cols: { org: '組織', role: '角色', period: '期間' },
  },
  /**
   * 首頁的「索取履歷」區塊（D-C10、D-C16）：履歷 PDF 不公開放在網頁上，頂列與頁尾的按鈕連到這裡。網站自己的表單，背後送到委託人的 Google 表單。
   * errors 的 {label} 由 src/scripts/resume-form.ts 換成欄位名稱（字串，不是函式：要能放進 data 屬性）。文案是團隊代寫稿，她上線前簽核（D-C09）。
   */
  resumeRequest: {
    heading: '索取履歷',
    intro: '履歷不公開放在網頁上。請填寫表單，我會在 1–3 個工作天內寄送履歷。',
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
  tools: {
    heading: '方法與工具', // 審查 IA#10
    groups: {
      're-analysis': '不動產分析', // AD 5.8
      data: '資料與分析',
      design: '設計',
      collab: '協作',
      marketing: `${P}：行銷組名`,
      'ai-build': `${P}：組名`,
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
    edition: (n: number) => `第 ${n} 版`, // AD 4.4
    domeSource: '大巨蛋交易：內政部實價登錄；座標以 Google Maps API 地理編碼', // AD 4.4
  },
  case: {
    no: (n: number, total: number) => `No. ${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, // ab2：技術註記的寫法
    photoLabel: '照片位置，授權後放入，套藍色雙色調',
    photoCenter: ['照片位置', '授權後放入 · 4:3'],
    photoCaption: '照片授權後放入。',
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
    readout: (label: string, n: number, median: string) => `${label}　${n} 筆，距離中位數 ${median}`, // spec 8.2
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
        '資料：內政部實價登錄。座標以 Google Maps API 地理編碼，直線距離以 Excel 計算；位置依門牌區間近似',
        '期別日期依樣本日期',
      ].join('。') + '。',
    /** 文字替代：各期 n、日期範圍、252 m–1.9 km（spec 8.2） */
    summary: (parts: string[], range: string) => `${parts.join('、')}；距離 ${range}。`,
    summaryPart: (label: string, n: number, dates: string) => `${label} ${n} 筆（${dates}）`,
    tableTitle: '各距離帶、各期的成交筆數', // 表 1 表題（審查 HM#6）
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
      hidden: '線段位置依論文的估計值繪製，各期只標「約一成」；精確數值與顯著性不在這裡列出，完整結果見出處', // D-C11
      tbc: '', // 數值怎麼標還沒確認時不印這一行（E-INT-12 在正式版擋下）
    },
    journalPage: '期刊頁面', // 完整引用後面的外部連結（委託人 2026-10-19）
    summaryPart: (label: string, dates: string, n: number, approx: string) => `${label} ${dates}，${n} 筆，比參照期${approx}`,
    summaryRef: (label: string, dates: string, n: number) => `${label}（參照期，定義為 0） ${dates}，${n} 筆`,
    summary: (parts: string[]) => `${parts.join('；')}。`,
  },
  stakeholder: { crew: '組員', stall: '市集攤位', shop: '一番賞店家' }, // spec 6.2、9.2；委託人 2026-10-19：攤位 74 是「市集」、店家 29 是「一番賞」，兩個是各自獨立的活動；志工不寫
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
    alt: (days: number, from: string, to: string, events: string) => `${days} 天的時間條，${from} 到 ${to}；${events}`,
  },
  notFound: {
    title: '查無此地號', // spec 6.9
    note: '這個網址沒有對應的頁面，可能是作品換了網址。', // AD 5.11
    home: '首頁',
  },
  external: '（外部網站）', // TS 7
  unverified: '〔未查證〕', // 預覽版標出 period.verified: false
};

const en: typeof zh = {
  skip: 'Skip to main content',
  nav: { work: 'Work', experience: 'Experience', tools: 'Methods & tools', contact: 'Contact' }, // spec 5.2；工具區改名（審查 IA#10）
  langSwitch: '中文', // spec 5.3
  menu: 'Menu',
  menuClose: 'Close menu',
  resume: 'Résumé request', // D-C10：履歷 PDF 不公開；按鈕連到首頁的「索取履歷」區塊。窄螢幕（≤359px）視覺上只留 “Résumé”，“ request” 留給報讀器（做法同原本的 “ PDF”）
  resumeTail: ' request',
  now: {
    available: 'Available',
    role: 'Seeking',
    exchange: 'Exchange',
    languages: 'Languages',
    updated: 'Updated',
    availableValue: (m) => `Full-time from ${m}`, // spec 6.2：日期寫成「Sep 2027」；「全職」依招募 G1 Q-20（只有日期會被讀成畢業或實習開始），Now 列、description、og 同一句
    graduation: (m) => `(graduating ${m})`, // 審查 HR#2（PM 給的句子）
    remote: 'Available for online interviews',
  },
  work: {
    heading: 'Work',
    filter: 'Filter by lens',
    all: 'All',
    notInLens: 'Not in the current lens',
    notInLensShort: 'Not in this lens',
    read: 'Read the case →',
    status: 'Showing {n}: {lenses} (of {total})',
    statusAll: 'Showing all {total}',
    or: ' or ',
    teamTag: 'Team project + my role', teamTagShort: 'Team project', folders: 'folders', accent: '', folderStatus: 'Open a folder to read the case.',
  },
  cover: {
    side: 'At a glance',
    guides: 'Guides',
    linkedin: 'Full history on LinkedIn',
    photoLabel: 'Portrait placeholder; photo to be added, in blue duotone',
    photoPending: 'photo pending · to be added',
  },
  lens: {
    place: { name: 'Place', sub: 'Space and markets' },
    people: { name: 'People', sub: 'Users and audiences' },
    story: { name: 'Story', sub: 'Events and exhibitions' },
  },
  meta: {
    role: 'My role',
    team: 'Team',
    period: 'My involvement',
    type: 'Type',
    lens: 'Lens',
    tools: 'Tools',
    place: 'Location',
    origin: 'Origin',
    teamWithheld: 'size not public',
    published: (m) => `Paper published ${m}`,
  },
  teamOf: (n) => `${n} people`,
  context: { internship: 'Internship', research: 'Research', coursework: 'Coursework', extracurricular: 'Extracurricular' }, // spec 6.6
  experience: {
    heading: 'Experience',
    readout: (m, n, list) => `${m}: ${n} concurrent: ${list}`,
    readoutOne: (m, list) => `${m}: in progress: ${list}`,
    readoutNone: (m) => `${m}: nothing in progress`,
    readoutPending: (list) => `(period not verified, not counted: ${list})`,
    layerNo: (n) => ` (No. ${String(n).padStart(2, '0')})`,
    ground: 'Concurrent items',
    present: 'present',
    month: 'Choose a month', // spec 6.5
  },
  campus: {
    heading: 'Clubs and activities',
    cols: { org: 'Organization', role: 'Role', period: 'Period' },
  },
  resumeRequest: {
    heading: 'Request my résumé',
    intro: 'My résumé is not posted on this site. Fill in the form and I will send it within 1–3 working days.',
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
  index: { heading: 'Other work', cols: { year: 'Year', work: 'Work', type: 'Type', role: 'My role', outcome: 'Outcome', lens: 'Lens' }, note: 'Public figures only; those marked (team) are team results.' }, // note：AD 40-G2 R-05（UX 的建議句）
  tools: {
    heading: 'Methods & tools',
    groups: { 're-analysis': 'Real estate analysis', data: 'Data and analysis', design: 'Design', collab: 'Collaboration', marketing: P, 'ai-build': P },
  },
  footer: {
    heading: 'Contact',
    copy: 'Copy',
    copied: 'Copied',
    mailLabel: (email) => `Email ${email}`,
    version: 'Edition',
    updated: 'Updated',
    sources: 'Data sources',
    edition: (n) => `Edition ${n}`,
    domeSource: "Taipei Dome sales: Taiwan's actual-price registration (Ministry of the Interior); coordinates geocoded with the Google Maps API",
  },
  case: {
    no: (n, total) => `No. ${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
    photoLabel: 'Photo placeholder; to be added, in blue duotone',
    photoCenter: ['photo placeholder', 'to be added · 4:3'],
    photoCaption: 'Photo to be added once cleared.',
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
      nextWork: 'Next',
      situation: 'Context',
      outcomes: 'Outcomes',
      confidential: 'Client and project names are withheld for confidentiality',
    },
  },
  photoStory: {
    label: 'Photos',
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
    readout: (label, n, median) => `${label}: n = ${n}, median distance ${median}`,
    center: 'Dome', // F-4（UX 定稿）：圓心標籤最多 5 字元
    north: 'N', // TS 4.1：「北／N」
    sampling: '2.5 km｜radius｜(no samples)', // F-4（UX 定稿）：「｜」是圖內換行處，三行由上到下 6／6／12 字元
    nearest: (d) => `Nearest ${d}`, // F-4：“Nearest 252 m”
    farthest: (d) => `Far ${d}`, // F-4：“Far 1,900 m”（“Farthest” 16 字元放不下）
    plateLegend: (label, n, rest) => `● ${label} ${n} sales  ○ other two periods ${rest} sales`,
    band: 'Distance band',
    total: 'Total',
    caption: (n, within, maxDeg, lo = '0.25', hi = '1.25') =>
      [
        `Locations of ${n} home sales around the Taipei Dome, plotted by straight-line distance and bearing; no base map`,
        'Dots mark sample locations, not prices',
        `The dashed ring marks the 2.5 km sampling radius; ${within} sales within 1.25 km`, // F-4（UX 定稿）：虛線環＝2.5 km 抽樣半徑
        `Most sales lie ${lo}–${hi} km from the Dome`, // 審查 HM#6：範圍由 transactions.json 算出
        `Dots at the same or neighbouring locations are spread along their distance rings; distances are unchanged, bearings shift by at most ${maxDeg}°`, // F-4：距離保持原值寫 unchanged，不寫 exact
        "Source: Taiwan's actual-price registration (實價登錄), Ministry of the Interior. Coordinates geocoded with the Google Maps API, straight-line distances computed in Excel; positions approximate to the address range", // 術語統一，首次出現附中文（審查 IA#15）
        'Period dates are sample dates',
      ].join('. ') +
      '.',
    summary: (parts, range) => `${parts.join('; ')}; distances ${range}.`,
    summaryPart: (label, n, dates) => `${label}: ${n} sales (${dates})`,
    tableTitle: 'Number of sales by distance band and period',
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
      hidden: 'Segment positions follow the paper’s estimates and each period is labeled only “about a tenth lower”; exact values and significance are not listed here, and the full results are in the citation',
      tbc: '',
    },
    journalPage: 'Journal page',
    summaryPart: (label, dates, n, approx) => `${label} ${dates}, n = ${n}, ${approx} than the reference period`,
    summaryRef: (label, dates, n) => `${label} (reference = 0) ${dates}, n = ${n}`,
    summary: (parts) => `${parts.join('; ')}.`,
  },
  stakeholder: { crew: 'Team members', stall: 'Market stalls', shop: 'Ichiban Kuji shops' },
  plate: { workTypes: 'Work types', assetTypes: 'Asset types' },
  soloCurated: ' (solo curator)',
  timeline: {
    days: (n) => `${n} days`,
    month: (m) => MON[m],
    day: (m, d) => `${MON[m]} ${d}`,
    range: (m, a, b) => `${MON[m]} ${a}–${b}`,
    alt: (days, from, to, events) => `${days}-day timeline, ${from} to ${to}; ${events}`,
  },
  notFound: { title: 'No such parcel', note: 'There is no page at this address; the work may have moved.', home: 'Home' }, // AD 5.11
  external: '(external site)',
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
