/**
 * 四版公開履歷的內容（委託人 2026-12-12 選四版：估價與顧問、研究與投資、商業分析、商務開發與行銷 × 中英）。
 * 2026-12-15 改寫（求職助理系統 HAMS／ATS 審查）：每條以動詞開頭、一行內、盡量帶數字；摘要寫成一句定位；
 *   技能移到學歷後面並只放該版用得到的；經歷由新到舊（估價、研究版把 KPMG 單獨列在「不動產經歷」）；
 *   商業分析版改為「資料／商業分析」主軸（委託人 2026-12-15：主線改資料分析、科技外商）；大巨蛋迴歸是用 Excel 跑的（委託人 2026-12-15）。
 * 輸出：node scripts/resume-pdf.ts → public/resume/Rita-Chen-Resume-{file}-{ZH,EN}.pdf 與 src/assets/resume/{file}-{zh,en}.png
 * 2026-12-15 第二輪（前 Google 台灣人資長訪談）：最強、最對口的經歷放最上面（資料分析版 KPMG 單獨列「資料分析經歷」）；
 *   摘要結論先行；KPMG 複核寫出結果（定稿前向估價師指出錯誤，委託人 2026-12-15 說明，無錯誤件數）。
 * 規則（CLAUDE.md）：大巨蛋只寫「共同作者」；團隊成果標明是團隊的；KPMG 不寫客戶；104 月度數據不公開；不放電話、地址。
 * 文字裡可以用 <b>、<a href>；其餘照字面輸出。
 */
export type Lang = 'zh' | 'en';
export interface Entry { h: string; date?: string; li?: string[] }
export type Section =
  | { title: string; entries: Entry[] }
  | { title: string; skills: [string, string][] }
  | { title: string; inline: string };
export interface Resume { file: string; lang: Lang; seeking: string; sections: Section[]; foot: string }

const L = {
  journal: 'https://lawdata.com.tw/tw/detail.aspx?no=548518',
  redBrickTo: 'https://programs.torontotaiwanfest.ca/li-chien-lang/',
  redBrickVa: 'https://programs.vancouvertaiwanfest.ca/li-chien-lang/',
  pancouver: 'https://pancouver.ca/a-people-whose-name-means-guest-welcome-visitors-to-hakka-house-in-vancouvers-chinatown/',
};
const a = (href: string, text: string) => `<a href="${href}">${text}</a>`;
const site = (lang: Lang, path: string) => `https://ritachen.vercel.app${lang === 'en' ? '/en' : ''}/work/${path}/`;
const zs = (path: string, text: string) => a(site('zh', path), text);
const es = (path: string, text: string) => a(site('en', path), text);

// ───────── 中文 ─────────
const zh = {
  title: { sum: '摘要', edu: '學歷', exp: '經歷', reExp: '不動產經歷', dataExp: '資料分析經歷', otherExp: '其他經歷', research: '研究', projects: '專案', lead: '領導經驗', other: '其他', skills: '技能' },
  nccu: (li: string[]): Entry => ({ h: '<b>國立政治大學</b> 地政學系土地管理組 學士', date: '2027.07 預計畢業', li }),
  uu: { h: '<b>烏特勒支大學（荷蘭）</b> 交換學生', date: '2027.02–2027.07' } as Entry,
  eduShort: '修畢不動產估價師學分學程、人工智慧跨域微學程',
  eduData: '修畢人工智慧跨域微學程、不動產估價師學分學程',
  kpmgH: `<b>KPMG</b> ${zs('kpmg-advisory', '不動產顧問實習生')}（兼職，臺北）`,
  kpmgDate: '2025.07–2026.06',
  kpmgReview: '定稿前以第三方身分複核 100+ 份商辦、廠房、住宅、土地估價報告書草稿，向估價師提出錯誤意見',
  kpmgReviewShort: '在定稿前以第三方身分複核 100+ 份估價報告書草稿，驗算公式並向估價師提出誤植與錯誤意見',
  kpmgReviewData: '在定稿前逐項驗算 100+ 份估價報告書草稿的數據與公式，向估價師指出誤植與計算錯誤',
  kpmgDb: '逐筆篩選、清理 5,000+ 筆上市櫃公司不動產重大交易（公開資訊觀測站），更新交易資料庫',
  kpmgDbData: '清理 5,000+ 筆上市櫃公司不動產交易：檢核欄位與空值、分類標籤，匯入連動 Power BI 的資料庫',
  kpmgResearch: '蒐集市場資料並製作 5+ 個顧問案簡報，涵蓋商用不動產租賃、公部門計畫提案與企業顧問報告',
  acseaH: `<b>加拿大亞裔活動協會（ACSEA）</b> ${zs('curating-taiwan-canada', '臺灣節策展見習生')}（溫哥華、多倫多）`,
  acseaDate: '2026.07–2026.09',
  acseaFund: '錄取教育部「青年百億海外圓夢基金」，赴加拿大見習 77 天，全程以中英雙語工作',
  acseaRedBrick: `獨立策展《北台灣的紅磚年代》（與李乾朗教授合作），於${a(L.redBrickTo, '多倫多')}、${a(L.redBrickVa, '溫哥華')}臺灣節展出`,
  acseaBooklet: '撰寫中英展板與四面十二欄中英對照展覽小冊',
  acseaTartan: `與夥伴共同策展${zs('curating-taiwan-canada/from-tartan-to-floral-fabric', '《從蘇格蘭格紋，探索加拿大與台灣的文化符號》')}，撰寫展板並中英翻譯`,
  acseaPancouver: `獨立撰寫英文專訪報導，刊登於 ${a(L.pancouver, 'Pancouver')}（2026.09）`,
  j104H: `<b>104人力銀行</b> ${zs('teen-audience-104', '校園大使')} → 大使領頭羊 → 社群合作夥伴（接案）`,
  j104Date: '2023.01–至今',
  j104Excel: '與組員輪流以 Excel 產出 Instagram 成效週報、月報，團隊據以調整貼文方向',
  j104Ig: `在 3–4 人團隊中經營 104 高中生 Instagram，依學校行事曆規劃每週${zs('teen-audience-104/social-posts', '貼文')}與限時動態`,
  j104Lead: '升任大使領頭羊，帶領 30+ 位校園大使經營高中、高職、大學 3 個帳號',
  j104Creators: '與 50 餘位 Instagram 創作者洽談並合作推廣',
  j104Team: '團隊成果（2023.01–2024.01）：粉絲由約 2 萬成長至 3.2 萬，總觸及 349.5 萬，平均互動率 15.7%',
  dome: (li: string[]): Entry => ({ h: `${zs('taipei-dome', '<b>共同作者</b>')}，${a(L.journal, '〈臺北大巨蛋對周邊房價的影響〉')}，《土地問題研究季刊》第 96 期`, date: '2025.12', li }),
  domeData: '清理 180 筆實價登錄住宅交易，以 Google Maps API 地理編碼並計算到大巨蛋的距離',
  domeReg: '以 Excel 建立特徵價格迴歸，比較大巨蛋計畫期、停工期、復工至營運期三個時期的房價',
  domeRegFind: '以 Excel 建立特徵價格迴歸，發現停工與計畫期房價比復工後低約一成（未排除房市走勢）',
  domeFinding: '發現停工期與計畫期成交價比復工至營運期低約一成（未排除整體房市走勢）',
  appraisal: { h: '<b>不動產估價報告書</b>（「不動產估價理論與實務」課程）', li: ['獨立完成一份完整的不動產估價報告書'] } as Entry,
  scam: { h: `${zs('romance-scam-chatbot', '<b>情感詐騙聊天機器人</b>')}（人工智慧專題，9 人團隊作品）`, date: '2025.02–2025.06', li: ['以 Python 寫出詐騙階段偵測與關鍵字判斷的初版 demo，生成兩版測試對話；於 2025 NCCU INNOFEST 展出'] } as Entry,
  yushanH: `<b>雨山祭（政大學生音樂祭）</b> 活動組員 → ${zs('yushan-2025', '活動組長')}`,
  yushanDate: '2023.02–2025.06',
  yushanPm: '與另一位組長共同帶領 9 人活動組，統籌前導活動企劃、現場動線、周邊商圈合作與跨組協調',
  yushanTeam: `團隊成果：前導${zs('yushan-2025/yushan-dabing', '市集')}招募 74 家攤商、一番賞串聯 29 家在地店家；與${zs('yushan-2025/yushan-beiliu', '北流')}合辦工作坊，報名逾 80 人`,
  yushanTeamBd: `擔任對外主要窗口，促成與${zs('yushan-2025/yushan-beiliu', '北流')}的合作（首個與其合作的學生組織，工作坊報名逾 80 人）並洽定${zs('yushan-2025/yushan-dabing', '合作市集')}`,
  other: 'GDSC 行銷幹部（宣傳 10+ 堂社課、2 場期末活動）2023.09–2024.06',
  otherBd: '地政之夜 公關 2023.02–05 · 政大經濟營 隊輔、公關組 2023.03–08 · 政大地政宿營 活動組長 2023.06–10 · GDSC 行銷幹部（10+ 堂社課、2 場期末活動）2023.09–2024.06',
  sk: {
    val: ['估價', '比較法、收益法、成本法；估價報告書撰寫與複核'] as [string, string],
    re: ['不動產分析', '實價登錄資料清理、特徵價格迴歸（Excel）、地理編碼與距離計算'] as [string, string],
    data: ['資料分析', 'Excel（迴歸、報表）、資料清理與驗證、Google Maps API 地理編碼、Power BI（基礎）、Python（基礎）'] as [string, string],
    office: ['文書工具', 'Excel、PowerPoint、Word、Power BI（基礎）、Python（基礎）'] as [string, string],
    design: ['設計', 'Figma、Illustrator、Photoshop、Canva'] as [string, string],
    ai: ['AI 工具', 'Claude Code、Codex、Gemini、NotebookLM'] as [string, string],
    lang: ['語言', '中文（母語）；英文（在加拿大以中英雙語工作 77 天）'] as [string, string],
  },
  foot: (_v: string) => '更新於 2026.12',
};

const zhAcsea = (li: string[]): Entry => ({ h: zh.acseaH, date: zh.acseaDate, li });
const zhKpmg = (li: string[]): Entry => ({ h: zh.kpmgH, date: zh.kpmgDate, li });
const zh104 = (li: string[]): Entry => ({ h: zh.j104H, date: zh.j104Date, li });
const zhYushan = (li: string[]): Entry => ({ h: zh.yushanH, date: zh.yushanDate, li });

export const resumesZh: Resume[] = [
  {
    file: 'Valuation', lang: 'zh', seeking: '不動產估價／顧問 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '在 KPMG 一年以第三方身分複核 100+ 份估價報告書草稿，定稿前向估價師指出誤植與錯誤；修畢不動產估價師學分學程，獨立完成估價報告書，並共同發表大巨蛋周邊房價研究。能直接投入估價報告撰寫與數據查核。' },
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.skills, skills: [zh.sk.val, zh.sk.re, zh.sk.office, zh.sk.lang] },
      { title: zh.title.reExp, entries: [zhKpmg([zh.kpmgReview, zh.kpmgDb, zh.kpmgResearch])] },
      { title: zh.title.research, entries: [zh.appraisal, zh.dome([zh.domeData, zh.domeRegFind])] },
      { title: zh.title.otherExp, entries: [zh104([zh.j104Excel, zh.j104Team]), zhAcsea([zh.acseaFund, zh.acseaRedBrick])] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
    ],
    foot: zh.foot('不動產估價與顧問版'),
  },
  {
    file: 'Research', lang: 'zh', seeking: '不動產研究／資本市場／投資 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '用公開交易資料研究不動產市場：共同發表大巨蛋周邊房價研究（180 筆交易、特徵價格迴歸），在 KPMG 清理 5,000+ 筆上市櫃公司不動產交易並更新資料庫，能直接投入市場研究與交易資料分析。' },
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.skills, skills: [zh.sk.re, zh.sk.office, zh.sk.val, zh.sk.lang] },
      { title: zh.title.research, entries: [zh.dome([zh.domeData, zh.domeReg, zh.domeFinding]), zh.appraisal] },
      { title: zh.title.reExp, entries: [zhKpmg([zh.kpmgDb, zh.kpmgResearch, zh.kpmgReviewShort])] },
      { title: zh.title.otherExp, entries: [zh104([zh.j104Excel, zh.j104Team]), zhAcsea([zh.acseaFund, zh.acseaRedBrick])] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
    ],
    foot: zh.foot('不動產研究與投資版'),
  },
  {
    file: 'Business', lang: 'zh', seeking: '資料分析／商業分析／市場研究 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '擅長把雜亂的資料整理成能回答問題的數字：清理並地理編碼 180 筆交易、以 Excel 跑迴歸並刊登期刊；在 KPMG 清理 5,000+ 筆交易並匯入連動 Power BI 的資料庫，在 104 以 Excel 產出 Instagram 成效週報與月報。具 Python、Power BI 基礎。' },
      { title: zh.title.edu, entries: [zh.nccu([zh.eduData]), zh.uu] },
      { title: zh.title.skills, skills: [zh.sk.data, zh.sk.ai, zh.sk.lang] },
      { title: zh.title.dataExp, entries: [zhKpmg([zh.kpmgDbData, zh.kpmgReviewData, zh.kpmgResearch])] },
      { title: zh.title.projects, entries: [zh.dome([zh.domeData, zh.domeReg, zh.domeFinding]), zh.scam] },
      { title: zh.title.otherExp, entries: [
        zh104([zh.j104Excel, zh.j104Lead, zh.j104Creators, zh.j104Team]),
        zhAcsea([zh.acseaFund, zh.acseaRedBrick]),
      ] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
    ],
    foot: zh.foot('資料分析版'),
  },
  {
    file: 'BD', lang: 'zh', seeking: '商務開發（BD）／策略合作／行銷 · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '擅長跨文化溝通與對外合作：赴加拿大以中英雙語獨立策展並撰寫英文報導，在 104 與 50 餘位創作者合作，擔任雨山祭對外主要窗口促成北流合作，能直接投入合作洽談與內容企劃。' },
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.skills, skills: [zh.sk.lang, zh.sk.design, zh.sk.office, zh.sk.ai] },
      { title: zh.title.exp, entries: [
        zh104([zh.j104Lead, zh.j104Creators, zh.j104Team, zh.j104Excel]),
        zhAcsea([zh.acseaFund, zh.acseaRedBrick, zh.acseaTartan, zh.acseaPancouver]),
        zhKpmg([zh.kpmgResearch, zh.kpmgDb]),
      ] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeamBd])] },
      { title: zh.title.other, inline: zh.otherBd },
    ],
    foot: zh.foot('商務開發與行銷版'),
  },
];

// ───────── English ─────────
const en = {
  title: { sum: 'Summary', edu: 'Education', exp: 'Experience', reExp: 'Real Estate Experience', dataExp: 'Data Experience', otherExp: 'Other Experience', research: 'Research', projects: 'Projects', lead: 'Leadership', other: 'Activities', skills: 'Skills' },
  nccu: (li: string[]): Entry => ({ h: '<b>National Chengchi University</b>, Taipei — BA, Land Economics (Land Management)', date: 'Expected Jul 2027', li }),
  uu: { h: '<b>Utrecht University</b>, the Netherlands — Exchange student', date: 'Feb–Jul 2027' } as Entry,
  eduShort: 'Completed the Real Estate Appraiser Program and the Interdisciplinary AI Micro-Program',
  eduData: 'Completed the Interdisciplinary AI Micro-Program and the Real Estate Appraiser Program',
  kpmgH: `<b>KPMG</b>, Taipei — ${es('kpmg-advisory', 'Real Estate Advisory Intern')} (part-time)`,
  kpmgDate: 'Jul 2025–Jun 2026',
  kpmgReview: 'Reviewed 100+ draft valuation reports across 4 asset types before finalization, flagging errors to appraisers',
  kpmgReviewShort: 'Reviewed 100+ draft valuation reports as a third-party check before finalization, flagging errors to appraisers',
  kpmgReviewData: 'Recalculated figures and formulas in 100+ draft valuation reports, flagging data and calculation errors to appraisers',
  kpmgDb: 'Screened and cleaned 5,000+ property deals filed by listed companies on MOPS for the transaction database',
  kpmgDbData: 'Cleaned 5,000+ property deal records from MOPS, checking fields and nulls and tagging them for a Power BI database',
  kpmgResearch: 'Compiled market data and built slides for 5+ advisory projects: commercial leasing, public-sector and corporate reports',
  acseaH: `<b>Asian-Canadian Special Events Association</b>, Canada — ${es('curating-taiwan-canada', 'TAIWANfest Curatorial Intern')}`,
  acseaDate: 'Jul–Sep 2026',
  acseaFund: 'Selected for the Ministry of Education’s Taiwan Global Pathfinders Initiative; worked 77 days in Mandarin and English',
  acseaRedBrick: `Curated <i>The Red Brick Era of Northern Taiwan</i> solo with Prof. Li Chien-lang, shown at TAIWANfest ${a(L.redBrickTo, 'Toronto')} and ${a(L.redBrickVa, 'Vancouver')}`,
  acseaBooklet: 'Wrote the bilingual exhibition panels and a 12-column bilingual fold-out booklet',
  acseaTartan: `Co-curated ${es('curating-taiwan-canada/from-tartan-to-floral-fabric', '<i>From Tartan to Floral Fabric</i>')}, co-developing the concept and translating panel text`,
  acseaPancouver: `Wrote and published an English feature interview in ${a(L.pancouver, 'Pancouver')} (Sep 2026)`,
  j104H: `<b>104 Job Bank</b> — ${es('teen-audience-104', 'Campus Ambassador')} → Ambassador Lead → Social Media Partner (freelance)`,
  j104Date: 'Jan 2023–present',
  j104Excel: 'Produced weekly and monthly Instagram reports in Excel on a team rotation, used to adjust post direction',
  j104Ig: `Planned weekly ${es('teen-audience-104/social-posts', 'posts')} and stories for the high-school Instagram account in a 3–4 person team`,
  j104Lead: 'Promoted to Ambassador Lead, guiding 30+ campus ambassadors across 3 Instagram accounts',
  j104Creators: 'Partnered with 50+ Instagram creators on promotions',
  j104Team: 'Team results (Jan 2023–Jan 2024): followers grew from ~20K to 32K; 3.5M total reach; 15.7% avg. engagement',
  dome: (li: string[]): Entry => ({ h: `${es('taipei-dome', '<b>Co-author</b>')}, ${a(L.journal, '“The Impact of the Taipei Dome on Surrounding Housing Prices”')}, <i>Land Issues Research Quarterly</i>, No. 96`, date: 'Dec 2025', li }),
  domeData: 'Cleaned 180 registered home sales and geocoded them via Google Maps API to compute distances to the Dome',
  domeReg: 'Ran a hedonic regression in Excel comparing prices across 3 phases of the Taipei Dome project',
  domeRegFind: 'Ran a hedonic regression in Excel, finding prices ~10% lower before the restart than after (market trend not separated)',
  domeFinding: 'Found prices ~10% lower in the halt and planning phases than after restart (market-wide trend not separated)',
  appraisal: { h: '<b>Real Estate Appraisal Report</b> (course: Real Estate Appraisal: Theory and Practice)', li: ['Wrote a complete real estate appraisal report independently'] } as Entry,
  scam: { h: `${es('romance-scam-chatbot', '<b>Romance Scam Detection Chatbot</b>')} (AI project course, team of 9)`, date: 'Feb–Jun 2025', li: ['Built a first Python demo of scam-stage detection and keyword rules; shown at NCCU INNOFEST 2025'] } as Entry,
  yushanH: `<b>NCCU Music Festival</b> (student-run) — Events Team Member → ${es('yushan-2025', 'Events Team Co-lead')}`,
  yushanDate: 'Feb 2023–Jun 2025',
  yushanPm: 'Co-led a 9-member events team, planning pre-festival events, on-site visitor flow and cross-team coordination',
  yushanTeam: `Team results: recruited 74 ${es('yushan-2025/yushan-dabing', 'market vendors')} and 29 local shops; ${es('yushan-2025/yushan-beiliu', 'Taipei Music Center workshop')} (80+ sign-ups)`,
  yushanTeamBd: `As main external contact, landed the first student partnership with ${es('yushan-2025/yushan-beiliu', 'Taipei Music Center’s team')} (80+ sign-ups)`,
  other: 'GDSC — Marketing Officer, promoted 10+ workshops and 2 final events · Sep 2023–Jun 2024',
  otherBd: 'Land Economics Night — PR (Feb–May 2023) · NCCU Economics Camp — Counselor, PR (Mar–Aug 2023) · NCCU Land Economics Camp — Events Lead (Jun–Oct 2023) · GDSC — Marketing Officer, 10+ workshops and 2 final events (Sep 2023–Jun 2024)',
  sk: {
    val: ['Valuation', 'Sales comparison, income and cost approaches; appraisal report writing and review'] as [string, string],
    re: ['Real estate analysis', 'Transaction data cleaning, hedonic regression (Excel), geocoding and distance analysis'] as [string, string],
    data: ['Data analysis', 'Excel (regression, reporting), data cleaning and validation, geocoding (Google Maps API), Power BI (basic), Python (basic)'] as [string, string],
    office: ['Tools', 'Excel, PowerPoint, Word, Power BI (basic), Python (basic)'] as [string, string],
    design: ['Design', 'Figma, Illustrator, Photoshop, Canva'] as [string, string],
    ai: ['AI tools', 'Claude Code, Codex, Gemini, NotebookLM'] as [string, string],
    lang: ['Languages', 'Mandarin (native); English (professional working proficiency; 77 days working bilingually in Canada)'] as [string, string],
  },
  foot: (_v: string) => 'Updated Dec 2026',
};

const enAcsea = (li: string[]): Entry => ({ h: en.acseaH, date: en.acseaDate, li });
const enKpmg = (li: string[]): Entry => ({ h: en.kpmgH, date: en.kpmgDate, li });
const en104 = (li: string[]): Entry => ({ h: en.j104H, date: en.j104Date, li });
const enYushan = (li: string[]): Entry => ({ h: en.yushanH, date: en.yushanDate, li });

export const resumesEn: Resume[] = [
  {
    file: 'Valuation', lang: 'en', seeking: 'Seeking real estate valuation or advisory analyst roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Valuation-focused Land Economics student (BA, Jul 2027): spent a year at KPMG reviewing 100+ draft valuation reports as a third-party check, flagging errors to appraisers before finalization. Completed the Real Estate Appraiser Program, wrote a full appraisal report independently, and co-authored a published Taipei Dome housing price study.' },
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.skills, skills: [en.sk.val, en.sk.re, en.sk.office, en.sk.lang] },
      { title: en.title.reExp, entries: [enKpmg([en.kpmgReview, en.kpmgDb, en.kpmgResearch])] },
      { title: en.title.research, entries: [en.appraisal, en.dome([en.domeData, en.domeRegFind])] },
      { title: en.title.otherExp, entries: [en104([en.j104Excel, en.j104Team]), enAcsea([en.acseaFund, en.acseaRedBrick])] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
    ],
    foot: en.foot('Valuation and advisory version'),
  },
  {
    file: 'Research', lang: 'en', seeking: 'Seeking real estate research, capital markets or investment analyst roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Land Economics student who studies property markets through public transaction data: co-authored a published hedonic study of 180 Taipei Dome-area sales, and screened and cleaned 5,000+ listed companies’ property deals at KPMG for the deal database.' },
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.skills, skills: [en.sk.re, en.sk.office, en.sk.val, en.sk.lang] },
      { title: en.title.research, entries: [en.dome([en.domeData, en.domeReg, en.domeFinding]), en.appraisal] },
      { title: en.title.reExp, entries: [enKpmg([en.kpmgDb, en.kpmgResearch, en.kpmgReviewShort])] },
      { title: en.title.otherExp, entries: [en104([en.j104Excel, en.j104Team]), enAcsea([en.acseaFund, en.acseaRedBrick])] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
    ],
    foot: en.foot('Research and investment version'),
  },
  {
    file: 'Business', lang: 'en', seeking: 'Seeking data analyst, business analyst or market research roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Land Economics student who turns messy public data into answers: cleaned and geocoded 180 sales and ran the Excel regression behind a published housing study, cleaned 5,000+ property deal records for a Power BI database at KPMG, and built weekly Instagram performance reports in Excel at 104 Job Bank. Basic Python and Power BI.' },
      { title: en.title.edu, entries: [en.nccu([en.eduData]), en.uu] },
      { title: en.title.skills, skills: [en.sk.data, en.sk.ai, en.sk.lang] },
      { title: en.title.dataExp, entries: [enKpmg([en.kpmgDbData, en.kpmgReviewData, en.kpmgResearch])] },
      { title: en.title.projects, entries: [en.dome([en.domeData, en.domeReg, en.domeFinding]), en.scam] },
      { title: en.title.otherExp, entries: [
        en104([en.j104Excel, en.j104Lead, en.j104Creators, en.j104Team]),
        enAcsea([en.acseaFund, en.acseaRedBrick]),
      ] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
    ],
    foot: en.foot('Data analysis version'),
  },
  {
    file: 'BD', lang: 'en', seeking: 'Seeking business development, strategic partnerships or marketing roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Cross-cultural communicator who builds partnerships: curated a TAIWANfest exhibition solo in Canada and published an English feature, partnered with 50+ creators at 104 Job Bank, and landed a student festival’s first partnership with Taipei Music Center’s team.' },
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.skills, skills: [en.sk.lang, en.sk.design, en.sk.office, en.sk.ai] },
      { title: en.title.exp, entries: [
        en104([en.j104Lead, en.j104Creators, en.j104Team, en.j104Excel]),
        enAcsea([en.acseaFund, en.acseaRedBrick, en.acseaTartan, en.acseaPancouver]),
        enKpmg([en.kpmgResearch, en.kpmgDb]),
      ] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeamBd])] },
      { title: en.title.other, inline: en.otherBd },
    ],
    foot: en.foot('Business development version'),
  },
];

export const resumes = [...resumesZh, ...resumesEn];
