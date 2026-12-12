/**
 * 四版公開履歷的內容（委託人 2026-12-12 選四版：估價與顧問、研究與投資、商業分析、商務開發與行銷 × 中英）。
 * 輸出：node scripts/resume-pdf.ts → public/resume/Rita-Chen-Resume-{file}-{ZH,EN}.pdf 與 src/assets/resume/{file}-{zh,en}.png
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
// 作品集頁面（委託人 2026-12-12：「在履歷中多處帶入超連結」）：中文版連中文頁，英文版連 /en/
const site = (lang: Lang, path: string) => `https://ritachen.vercel.app${lang === 'en' ? '/en' : ''}/work/${path}/`;
const zs = (path: string, text: string) => a(site('zh', path), text);
const es = (path: string, text: string) => a(site('en', path), text);

// ───────── 中文 ─────────
const zh = {
  title: { sum: '摘要', edu: '學歷', exp: '經歷', research: '研究', projects: '專案', lead: '領導經驗', other: '其他經歷', skills: '技能' },
  nccu: (li: string[]): Entry => ({ h: '<b>國立政治大學</b> 地政學系土地管理組 學士', date: '2027.07 預計畢業', li }),
  uu: { h: '<b>烏特勒支大學（荷蘭）</b> 交換學生', date: '2027.02–2027.07' } as Entry,
  eduShort: '修畢不動產估價師學分學程、人工智慧跨域微學程',
  kpmgH: `<b>KPMG</b> ${zs('kpmg-advisory', '不動產顧問實習')}（臺北）`,
  kpmgDate: '2025.07–2026.06',
  kpmgReview: '協助複核商辦、廠房、住宅、土地估價報告書：檢查報告內容與估價過程的適宜性，驗算數據與公式，查核標的資料',
  kpmgReviewShort: '協助複核估價報告書（商辦、廠房、住宅、土地），驗算數據與公式，查核標的資料',
  kpmgDb: '每月追蹤上市櫃公司於公開資訊觀測站公告的不動產重大交易（取得與處分），持續更新並清理交易資料庫',
  kpmgResearch: '蒐集市場趨勢資料，協助顧問案的數據整理與簡報製作',
  acseaH: `<b>加拿大亞裔活動協會（ACSEA）</b> ${zs('curating-taiwan-canada', '臺灣節策展見習')}（溫哥華、多倫多）`,
  acseaDate: '2026.07–2026.09',
  acseaFund: '錄取教育部「青年百億海外圓夢基金」，赴加拿大見習 77 天，全程以中英雙語工作',
  acseaRedBrick: `獨立策展《北台灣的紅磚年代》（與李乾朗教授合作），於${a(L.redBrickTo, '多倫多')}、${a(L.redBrickVa, '溫哥華')}臺灣節展出；撰寫中英展板及四面十二欄中英對照展覽小冊`,
  acseaRedBrickShort: `獨立策展《北台灣的紅磚年代》（與李乾朗教授合作），於${a(L.redBrickTo, '多倫多')}、${a(L.redBrickVa, '溫哥華')}臺灣節展出，撰寫中英展板與展覽小冊`,
  acseaTartan: `與夥伴共同策展${zs('curating-taiwan-canada/from-tartan-to-floral-fabric', '《從蘇格蘭格紋，探索加拿大與台灣的文化符號》')}：一起發想展覽概念，撰寫展板文字與中英翻譯`,
  acseaPancouver: `獨立撰寫英文專訪報導，刊登於 ${a(L.pancouver, 'Pancouver')}（2026.09）`,
  // 審查（2026-12-12）：三個職稱疊放會讓條列被讀成只屬於最後一行，改成一個標題寫職稱演進
  j104H: `<b>104人力銀行</b> ${zs('teen-audience-104', '校園大使')} → 大使領頭羊 → 社群合作夥伴（接案）`,
  j104Date: '2023.01–至今',
  j104Ig: `與團隊共同經營 104 高中生 Instagram 帳號，依學校行事曆規劃每週${zs('teen-audience-104/social-posts', '貼文')}與限時動態`,
  j104Lead: '升任大使領頭羊後，帶領高中生、高職生、大學生三個帳號的內容',
  j104Excel: '以 Excel 彙整 Instagram 成效數據，製作週報與月報',
  j104Creators: '與 50 餘位 Instagram 創作者合作推廣',
  j104Team: '校園大使期間團隊成果（2023.01–2024.01）：粉絲由約 2 萬成長至 3.2 萬；總觸及 349.5 萬；平均互動率 15.7%',
  dome: (li: string[]): Entry => ({ h: `${zs('taipei-dome', '<b>共同作者</b>')}，${a(L.journal, '〈臺北大巨蛋對周邊房價的影響〉')}，《土地問題研究季刊》第 96 期，頁 62–76`, date: '2025.12', li }),
  domeData: '清理實價登錄資料，完成地理編碼、距離計算與特徵價格迴歸',
  domeScope: '以 180 筆實價登錄住宅交易，比較大巨蛋三個時期周邊房價的差異',
  domeFinding: '結果：停工期與計畫期的成交價均較復工至營運期低約一成（未排除整體房市走勢）',
  // 委託人 2026-12-12：估價報告書放進研究段，取代嘉義朴子、民雄的團隊作品；學期待她提供
  appraisal: { h: '<b>不動產估價報告書</b>（「不動產估價理論與實務」課程，獨立完成）' } as Entry,
  scam: { h: `${zs('romance-scam-chatbot', '<b>情感詐騙聊天機器人</b>')}（人工智慧專題，9 人團隊作品）`, date: '2025.02–2025.06', li: ['以 Python 完成詐騙階段偵測與關鍵字判斷的初版 demo，並生成兩版測試用對話；於 2025 NCCU INNOFEST 展出'] } as Entry,
  yushanH: `<b>雨山祭（政大學生音樂祭）</b> 活動組員 → ${zs('yushan-2025', '活動組長')}`,
  yushanDate: '2023.02–2025.06',
  yushanPm: '共同帶領 11 人活動組，統籌前導活動企劃，規劃現場動線，並處理周邊商圈合作與跨組協調',
  yushanPmBd: '共同帶領 11 人活動組，統籌前導活動企劃與周邊商圈合作，規劃現場動線並處理跨組協調',
  yushanTeam: `團隊成果：與${zs('yushan-2025/yushan-beiliu', '臺北流行音樂中心')}合辦工作坊，報名逾 80 人；洽定音樂節當日的${zs('yushan-2025/yushan-dabing', '合作市集')}`,
  yushanTeamBd: `擔任對外主要洽談窗口：促成與${zs('yushan-2025/yushan-beiliu', '臺北流行音樂中心')}的合作（第一組與其合作的學生組織，工作坊報名逾 80 人），洽定音樂節當日的${zs('yushan-2025/yushan-dabing', '合作市集')}；團隊共創互動打卡裝置`,
  other: 'GDSC 行銷幹部 2023.09–2024.06',
  otherBd: '地政之夜 公關 2023.02–05 · 政大經濟營 隊輔、公關組 2023.03–08 · 政大地政宿營 活動組長 2023.06–10 · GDSC 行銷幹部 2023.09–2024.06',
  sk: {
    re: ['不動產分析', '實價登錄資料清理、特徵價格迴歸、地理編碼與距離計算'] as [string, string],
    val: ['估價方法', '比較法、收益法、成本法'] as [string, string],
    data: ['資料與文書', 'Excel、Word、PowerPoint、Power BI（基礎）、Python（基礎）'] as [string, string],
    design: ['設計', 'Figma、Illustrator、Photoshop、Canva'] as [string, string],
    ai: ['AI 工具', 'Claude Code、Codex、Gemini、NotebookLM'] as [string, string],
    lang: ['語言', '中文（母語）；英文（曾於加拿大以中英雙語工作 77 天）'] as [string, string],
  },
  // 委託人 2026-12-12：頁尾只留更新日期（版本名與「可依職缺調整」會讓人資覺得是通用版）
  foot: (_v: string) => '更新於 2026.12',
};

const zhAcsea = (li: string[]): Entry => ({ h: zh.acseaH, date: zh.acseaDate, li });
const zhKpmg = (li: string[]): Entry => ({ h: zh.kpmgH, date: zh.kpmgDate, li });
const zh104 = (li: string[]): Entry[] => [{ h: zh.j104H, date: zh.j104Date, li }];
const zhYushan = (li: string[]): Entry => ({ h: zh.yushanH, date: zh.yushanDate, li });

export const resumesZh: Resume[] = [
  {
    file: 'Valuation', lang: 'zh', seeking: '不動產估價／顧問 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '政大地政系土地管理組，修畢不動產估價師學分學程。於 KPMG 不動產顧問實習一年，協助複核商辦、廠房、住宅、土地估價報告書，並為臺北大巨蛋周邊房價研究的共同作者。' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.exp, entries: [
        zhKpmg([zh.kpmgReview, zh.kpmgDb, zh.kpmgResearch]),
        zhAcsea([zh.acseaRedBrick]),
        ...zh104([zh.j104Ig, zh.j104Team]),
      ] },
      { title: zh.title.research, entries: [zh.dome([zh.domeScope, zh.domeData]), zh.appraisal] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
      { title: zh.title.other, inline: zh.other },
      { title: zh.title.skills, skills: [zh.sk.val, zh.sk.re, zh.sk.data, zh.sk.ai, zh.sk.design, zh.sk.lang] },
    ],
    foot: zh.foot('不動產估價與顧問版'),
  },
  {
    file: 'Research', lang: 'zh', seeking: '不動產研究／資本市場／投資 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '擅長以實價登錄等公開資料做量化分析。共同發表大巨蛋周邊房價研究（180 筆交易、特徵價格迴歸），並在 KPMG 每月追蹤上市櫃公司的不動產重大交易。' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.research, entries: [zh.dome([zh.domeScope, zh.domeFinding, zh.domeData]), zh.appraisal] },
      { title: zh.title.exp, entries: [
        zhKpmg([zh.kpmgDb, zh.kpmgResearch, zh.kpmgReviewShort]),
        zhAcsea([zh.acseaRedBrick]),
        ...zh104([zh.j104Ig, zh.j104Team]),
      ] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
      { title: zh.title.other, inline: zh.other },
      { title: zh.title.skills, skills: [zh.sk.re, zh.sk.data, zh.sk.val, zh.sk.ai, zh.sk.design, zh.sk.lang] },
    ],
    foot: zh.foot('不動產研究與投資版'),
  },
  {
    file: 'Business', lang: 'zh', seeking: '商業分析／營運分析／市場研究 Analyst · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '能把零散的資料整理成資料庫與定期報表。在 KPMG 維護不動產交易資料庫，在 104 以 Excel 追蹤 Instagram 成效，也具備 Python、Power BI 基礎。' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.exp, entries: [
        ...zh104([zh.j104Excel, zh.j104Ig, zh.j104Lead, zh.j104Creators, zh.j104Team]),
        zhKpmg([zh.kpmgDb, zh.kpmgResearch, zh.kpmgReviewShort]),
        zhAcsea([zh.acseaRedBrickShort, zh.acseaTartan, zh.acseaPancouver]),
      ] },
      { title: zh.title.projects, entries: [zh.dome([zh.domeScope, zh.domeData]), zh.scam] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPm, zh.yushanTeam])] },
      { title: zh.title.skills, skills: [zh.sk.data, zh.sk.ai, zh.sk.re, zh.sk.design, zh.sk.lang] },
    ],
    foot: zh.foot('商業分析版'),
  },
  {
    file: 'BD', lang: 'zh', seeking: '商務開發（BD）／策略合作／行銷 · 2027.09 起可全職',
    sections: [
      { title: zh.title.sum, inline: '擅長跨文化溝通與對外合作。曾赴加拿大以中英雙語策劃兩檔臺灣節展覽，在 104 與 50 餘位創作者合作，也擔任雨山祭對外的主要洽談窗口。' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: zh.title.edu, entries: [zh.nccu([zh.eduShort]), zh.uu] },
      { title: zh.title.exp, entries: [
        zhAcsea([zh.acseaFund, zh.acseaRedBrick, zh.acseaTartan, zh.acseaPancouver]),
        ...zh104([zh.j104Creators, zh.j104Ig, zh.j104Excel, zh.j104Team]),
        zhKpmg([zh.kpmgResearch, zh.kpmgDb]),
      ] },
      { title: zh.title.lead, entries: [zhYushan([zh.yushanPmBd, zh.yushanTeamBd])] },
      { title: zh.title.research, entries: [zh.dome([zh.domeData])] },
      { title: zh.title.other, inline: zh.otherBd },
      { title: zh.title.skills, skills: [zh.sk.lang, zh.sk.design, zh.sk.data, zh.sk.ai] },
    ],
    foot: zh.foot('商務開發與行銷版'),
  },
];

// ───────── English ─────────
const en = {
  title: { sum: 'Summary', edu: 'Education', exp: 'Experience', research: 'Research', projects: 'Projects', lead: 'Leadership', other: 'Other experience', skills: 'Skills' },
  nccu: (li: string[]): Entry => ({ h: '<b>National Chengchi University</b>, Taipei — BA, Land Economics (Land Management Program)', date: 'Expected Jul 2027', li }),
  uu: { h: '<b>Utrecht University</b>, the Netherlands — Exchange student', date: 'Feb–Jul 2027' } as Entry,
  eduShort: 'Completed the Real Estate Appraiser Program and the Interdisciplinary AI Micro-Program',
  kpmgH: `<b>KPMG</b>, Taipei — ${es('kpmg-advisory', 'Real estate advisory intern')}`,
  kpmgDate: 'Jul 2025–Jun 2026',
  kpmgReview: 'Assisted with valuation report reviews for office, industrial, residential and land assets: checked report content and the soundness of the valuation process, recalculated figures and formulas, verified property data',
  kpmgReviewShort: 'Assisted with valuation report reviews (office, industrial, residential, land): recalculated figures and formulas, verified property data',
  kpmgDb: 'Each month, tracked major property acquisitions and disposals disclosed by listed companies on Taiwan’s Market Observation Post System (MOPS); updated and cleaned the transaction database',
  kpmgResearch: 'Collected market data for trend research; prepared data and slides for advisory projects',
  acseaH: `<b>Asian-Canadian Special Events Association (ACSEA)</b>, Vancouver and Toronto — ${es('curating-taiwan-canada', 'TAIWANfest curatorial intern')}`,
  acseaDate: 'Jul–Sep 2026',
  acseaFund: 'Selected for the Taiwan Global Pathfinders Initiative (2025 cohort, Ministry of Education); 77 days working in Mandarin and English',
  acseaRedBrick: `Sole curator of <i>The Red Brick Era of Northern Taiwan</i> (with Prof. Li Chien-lang), shown at TAIWANfest ${a(L.redBrickTo, 'Toronto')} and ${a(L.redBrickVa, 'Vancouver')}; wrote the bilingual panels and a bilingual fold-out booklet`,
  acseaRedBrickShort: `Sole curator of <i>The Red Brick Era of Northern Taiwan</i> (with Prof. Li Chien-lang), shown at TAIWANfest ${a(L.redBrickTo, 'Toronto')} and ${a(L.redBrickVa, 'Vancouver')}; wrote bilingual panels and booklet`,
  acseaTartan: `Co-curated ${es('curating-taiwan-canada/from-tartan-to-floral-fabric', '<i>From Tartan to Floral Fabric</i>')}: co-developed the concept, wrote panel text and translated between Chinese and English`,
  acseaPancouver: `Independently wrote an English feature interview, published by ${a(L.pancouver, 'Pancouver')} (Sep 2026)`,
  j104H: `<b>104 Job Bank</b> — ${es('teen-audience-104', 'Campus ambassador')} → Ambassador lead → Social media partner (freelance)`,
  j104Date: 'Jan 2023–present',
  j104Ig: `Co-ran the high school Instagram account in a team of 3–4: weekly ${es('teen-audience-104/social-posts', 'posts')} and stories planned around the school calendar`,
  j104Lead: 'As ambassador lead, oversaw content for the high school, vocational school and university accounts',
  j104Excel: 'Tracked Instagram metrics in Excel for weekly and monthly reports',
  j104Creators: 'Partnered with 50+ Instagram creators on promotion',
  j104Team: 'Team results as campus ambassadors (Jan 2023–Jan 2024): followers from about 20K to 32K; 3.5M total reach; avg. engagement 15.7%',
  dome: (li: string[]): Entry => ({ h: `${es('taipei-dome', '<b>Co-author</b>')}, ${a(L.journal, '“The Impact of the Taipei Dome on Surrounding Housing Prices”')}, <i>Land Issues Research Quarterly</i>, No. 96, pp. 62–76 (title and journal translated)`, date: 'Dec 2025', li }),
  domeData: 'Cleaned actual-price registration data, geocoded sales, computed distances and ran the hedonic regression',
  domeScope: 'Compared nearby housing prices across three phases of the Dome project, using 180 registered residential transactions',
  domeFinding: 'Result: prices in the halt and planning phases were about a tenth below post-restart levels (overall market trends not separated)',
  appraisal: { h: '<b>Real estate appraisal report</b> (course: Real Estate Appraisal: Theory and Practice; written alone)' } as Entry,
  scam: { h: `${es('romance-scam-chatbot', '<b>Romance scam detection chatbot</b>')} (AI project course, team of 9)`, date: 'Feb–Jun 2025', li: ['Built a first Python demo of scam-stage detection and keyword rules, tested on generated dialogues; shown at NCCU INNOFEST 2025'] } as Entry,
  yushanH: `<b>NCCU Music Festival</b> (student-run) — Events team member → ${es('yushan-2025', 'Events team co-lead')}`,
  yushanDate: 'Feb 2023–Jun 2025',
  yushanPm: 'Co-led an 11-person events team: planned pre-festival events; managed on-site visitor flow, nearby-business partnerships and cross-team coordination',
  yushanPmBd: 'Co-led an 11-person events team: planned pre-festival events and nearby-business partnerships; managed on-site visitor flow and cross-team coordination',
  yushanTeam: `Team results: co-hosted a workshop with ${es('yushan-2025/yushan-beiliu', 'Taipei Music Center’s team')} (80+ sign-ups); secured a festival-day ${es('yushan-2025/yushan-dabing', 'market partner')}`,
  yushanTeamBd: `As main external contact, negotiated the partnership with ${es('yushan-2025/yushan-beiliu', 'Taipei Music Center’s team')} (first student group to partner with them; 80+ workshop sign-ups) and secured a festival-day ${es('yushan-2025/yushan-dabing', 'market partner')}; the team co-created a photo installation`,
  other: 'GDSC — Marketing officer · Sep 2023–Jun 2024',
  otherBd: 'Land Economics Night — PR (Feb–May 2023) · NCCU Economics Camp — Counselor, PR team (Mar–Aug 2023) · NCCU Land Economics Camp — Events team lead (Jun–Oct 2023) · GDSC — Marketing officer (Sep 2023–Jun 2024)',
  sk: {
    re: ['Real estate analysis', 'Actual-price registration data cleaning, hedonic regression, geocoding and distance analysis'] as [string, string],
    val: ['Valuation approaches', 'Sales comparison, income and cost approaches'] as [string, string],
    data: ['Data and office', 'Excel, Word, PowerPoint, Power BI (basic), Python (basic)'] as [string, string],
    design: ['Design', 'Figma, Illustrator, Photoshop, Canva'] as [string, string],
    ai: ['AI tools', 'Claude Code, Codex, Gemini, NotebookLM'] as [string, string],
    lang: ['Languages', 'Mandarin (native); English (77 days working bilingually in Canada)'] as [string, string],
  },
  foot: (_v: string) => 'Updated Dec 2026',
};

const enAcsea = (li: string[]): Entry => ({ h: en.acseaH, date: en.acseaDate, li });
const enKpmg = (li: string[]): Entry => ({ h: en.kpmgH, date: en.kpmgDate, li });
const en104 = (li: string[]): Entry[] => [{ h: en.j104H, date: en.j104Date, li }];
const enYushan = (li: string[]): Entry => ({ h: en.yushanH, date: en.yushanDate, li });

export const resumesEn: Resume[] = [
  {
    file: 'Valuation', lang: 'en', seeking: 'Seeking real estate valuation or advisory analyst roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Land Economics student at NCCU who completed the Real Estate Appraiser Program. A year as a KPMG real estate advisory intern, assisting with valuation report reviews for office, industrial, residential and land assets; co-author of a Taipei Dome housing price study.' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.exp, entries: [
        enKpmg([en.kpmgReview, en.kpmgDb, en.kpmgResearch]),
        enAcsea([en.acseaRedBrick]),
        ...en104([en.j104Ig, en.j104Team]),
      ] },
      { title: en.title.research, entries: [en.dome([en.domeScope, en.domeData]), en.appraisal] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
      { title: en.title.other, inline: en.other },
      { title: en.title.skills, skills: [en.sk.val, en.sk.re, en.sk.data, en.sk.ai, en.sk.design, en.sk.lang] },
    ],
    foot: en.foot('Valuation and advisory version'),
  },
  {
    file: 'Research', lang: 'en', seeking: 'Seeking real estate research, capital markets or investment analyst roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Analyses property markets with public data such as Taiwan’s actual-price registration records. Co-authored a Taipei Dome housing price study (180 transactions, hedonic regression) and tracked listed companies’ major property transactions monthly at KPMG.' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.research, entries: [en.dome([en.domeScope, en.domeFinding, en.domeData]), en.appraisal] },
      { title: en.title.exp, entries: [
        enKpmg([en.kpmgDb, en.kpmgResearch, en.kpmgReviewShort]),
        enAcsea([en.acseaRedBrick]),
        ...en104([en.j104Ig, en.j104Team]),
      ] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
      { title: en.title.other, inline: en.other },
      { title: en.title.skills, skills: [en.sk.re, en.sk.data, en.sk.val, en.sk.ai, en.sk.design, en.sk.lang] },
    ],
    foot: en.foot('Research and investment version'),
  },
  {
    file: 'Business', lang: 'en', seeking: 'Seeking business analyst, operations analyst or market research roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Turns scattered data into usable databases and regular reports: maintained a property transaction database at KPMG and tracked Instagram performance in Excel at 104 Job Bank; basic Python and Power BI.' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.exp, entries: [
        ...en104([en.j104Excel, en.j104Ig, en.j104Lead, en.j104Creators, en.j104Team]),
        enKpmg([en.kpmgDb, en.kpmgResearch, en.kpmgReviewShort]),
        enAcsea([en.acseaRedBrickShort, en.acseaTartan, en.acseaPancouver]),
      ] },
      { title: en.title.projects, entries: [en.dome([en.domeScope, en.domeData]), en.scam] },
      { title: en.title.lead, entries: [enYushan([en.yushanPm, en.yushanTeam])] },
      { title: en.title.skills, skills: [en.sk.data, en.sk.ai, en.sk.re, en.sk.design, en.sk.lang] },
    ],
    foot: en.foot('Business analysis version'),
  },
  {
    file: 'BD', lang: 'en', seeking: 'Seeking business development, strategic partnerships or marketing roles · Available full-time from Sep 2027',
    sections: [
      { title: en.title.sum, inline: 'Cross-cultural communicator: curated two TAIWANfest exhibitions in Canada in Mandarin and English, partnered with 50+ creators at 104 Job Bank, and was the main external contact for the NCCU Music Festival events team.' }, // 委託人 2026-12-12 同意加摘要（參考她 LinkedIn 儲存的 Google 招募官履歷結構）
      { title: en.title.edu, entries: [en.nccu([en.eduShort]), en.uu] },
      { title: en.title.exp, entries: [
        enAcsea([en.acseaFund, en.acseaRedBrick, en.acseaTartan, en.acseaPancouver]),
        ...en104([en.j104Creators, en.j104Ig, en.j104Excel, en.j104Team]),
        enKpmg([en.kpmgResearch, en.kpmgDb]),
      ] },
      { title: en.title.lead, entries: [enYushan([en.yushanPmBd, en.yushanTeamBd])] },
      { title: en.title.research, entries: [en.dome([en.domeData])] },
      { title: en.title.other, inline: en.otherBd },
      { title: en.title.skills, skills: [en.sk.lang, en.sk.design, en.sk.data, en.sk.ai] },
    ],
    foot: en.foot('Business development version'),
  },
];

export const resumes = [...resumesZh, ...resumesEn];
