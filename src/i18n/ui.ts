/**
 * 介面字串。`const en: typeof zh`：少一個 key，`astro check` 就會失敗（TS 3.2）。
 * 來源寫在行尾。規格沒有寫的英文字串一律寫「待補」，正式版由 integrity 擋下（E-INT-UI）。
 */
const P = '待補';

const zh = {
  skip: '跳到主要內容', // TS 7
  nav: { work: '作品', experience: '經歷', tools: '工具', contact: '聯絡' }, // spec 5.2
  langSwitch: 'English', // spec 5.3：中文頁顯示「English」
  menu: '選單', // spec 5.5
  menuClose: `${P}：關閉選單`, // 規格沒寫
  resume: '履歷 PDF', // AD 5.1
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
  },
  lens: {
    place: { name: 'Place', sub: '空間與市場' }, // TS 4.3
    people: { name: 'People', sub: '使用者與受眾' },
    story: { name: 'Story', sub: '活動與展覽' },
  },
  meta: { role: '角色', team: '團隊', period: '期間', type: '類型', lens: '視角', tools: '工具', place: '地點', origin: '起源', teamWithheld: '人數不公開', overlap: '同時期' }, // AD 5.4、4.6；teamWithheld＝D-T17（研究方法審查 G1：不留白，寫明確的字）
  teamOf: (n: number) => `${n} 人`,
  context: { internship: '實習', research: '研究', coursework: '課程', extracurricular: '課外' }, // spec 6.6（P-05）
  experience: {
    heading: '經歷',
    readout: (m: string, n: number, list: string) => `${m}　同時進行 ${n} 項：${list}`, // spec 6.5；只在已查證的項目 ≥2 時用（N-5）
    readoutOne: (m: string, list: string) => `${m}　進行中：${list}`, // 只有一項時不說「同時」
    readoutNone: (m: string) => `${m}　沒有進行中的項目`,
    readoutPending: (list: string) => `（期間未查證，未計入：${list}）`, // 預覽版才有：未查證的期間不算進「同時進行」（N-5）
    layerNo: (n: number) => `（No. ${n}）`, // 讀數指回精選作品（AD 90）；讀數是純文字，只有各層本身是連結（spec 6.5）
    ground: '同時進行的項目數', // 地表線左側的小字（AD 5.6）
    month: '選擇月份', // spec 6.5
    periodPending: `${P}：期間`,
  },
  index: {
    heading: '其他作品', // AD 4.3
    cols: { year: '年份', work: '作品', type: '類型', role: '我的角色', outcome: '成果', lens: '視角' }, // spec 6.6
    note: '註：只列公開數據；標「（團隊）」的是團隊成果。', // AD 40-G2 R-05：手機沒有欄，不提「成果欄」
  },
  tools: {
    heading: '工具',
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
    resumeLang: '中文',
    mailLabel: (email: string) => `寄信到 ${email}`,
    version: '版本', // spec 6.8
    updated: '更新日期',
    sources: '資料出處',
    edition: (n: number) => `第 ${n} 版`, // AD 4.4
    domeSource: '大巨蛋交易：內政部實價登錄；座標以 Google Maps API 地理編碼', // AD 4.4
  },
  case: {
    no: (n: number, total: number) => `作品 No. ${n}／${total}`, // spec 7
    prev: '上一件',
    next: '下一件',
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
    caption: (n: number, within: number, maxDeg: string) =>
      [
        `臺北大巨蛋周邊 ${n} 筆住宅交易的位置，依直線距離與方位繪製，無底圖`,
        '點＝樣本位置，不代表價格',
        `抽樣範圍 2.5 km；${within} 筆在 1.25 km 內`,
        `同址與相鄰的點沿距離環錯開；距離為原值，方位最多偏移 ${maxDeg}°`, // 第 4 點：同址與相鄰的點；N 由 build 從實際畫出的點算出，含 D-T27 的鬆開（研究方法審查、PM）
        '資料：內政部實價登錄。座標以 Google Maps API 地理編碼，直線距離以 Excel 計算；位置依門牌區間近似',
        '期別日期依樣本日期',
      ].join('。') + '。',
    /** 文字替代：各期 n、日期範圍、252 m–1.9 km（spec 8.2） */
    summary: (parts: string[], range: string) => `${parts.join('、')}；距離 ${range}。`,
    summaryPart: (label: string, n: number, dates: string) => `${label} ${n} 筆（${dates}）`,
    tableTitle: `${P}：表題`,
  },
  /** 圖 2：時期效果（spec 8.3）。期別名稱、報告值、顯著性都來自 study.yaml，這裡只有圖上的固定字 */
  effects: {
    title: '時期效果', // 圖號後面的短標題
    caption: '各期是相對參照期的平均差異，不代表期內走勢', // spec 8.3 研究方法審查的條件
    reference: (_label: string) => '參照期（定義為 0）', // spec 8.3；圖上標在零線的線段旁
    noSamples: '無樣本', // spec 8.3：兩段之間沒有樣本的空檔
    n: (n: number) => `n = ${n}`,
    tick: (v: number) => (v === 0 ? '0' : `−${Math.abs(v)}%`), // 縱軸只標 0、−5%、−10%、−15%（spec 8.3）
    sigPending: `${P}：顯著性（尚未確認）`, // study.yaml 的 sig 是 tbc 時，預覽版在註腳提醒
    ns: '不顯著', // sig: ns 的註腳用字
    reportedAs: {
      'coef×100': '圖上數值是論文報告的迴歸係數乘以 100，相對於參照期', // 依 study.yaml 的 reportedAs 產生（spec 8.3 數值段）
      percent: '圖上數值是論文報告的百分比差異，相對於參照期',
      tbc: `${P}：數值的性質（係數乘以 100 或百分比，待委託人確認）`,
    },
    source: '出處', // 圖旁邊附完整引用（spec 8.3）
    summaryPart: (label: string, dates: string, n: number, value: string) => `${label} ${dates}，${n} 筆，${value}`,
    summaryRef: (label: string, dates: string, n: number) => `${label}（參照期，定義為 0） ${dates}，${n} 筆`,
    summary: (parts: string[]) => `${parts.join('；')}。`,
  },
  stakeholder: { crew: '組員', volunteer: '志工', stall: '攤位', shop: '店家' }, // spec 6.2、9.2
  plate: {
    workTypes: '工作類型', // KPMG 三線表的表名（<caption>）：黑體 600、--fs-label、--ink-2，離表頂線 0.25 行，不編號（AD 96；R-05）
    assetTypes: '資產類型', // 委託人提供資產類型後才加的一欄（spec 8.4）
  },
  figPending: (what: string) => `${P}：${what}（尚未實作）`,
  soloCurated: '（獨立策展）', // 時間條：她獨立策展的那一檔（Q-11；AD 40-G2）
  notFound: {
    title: '查無此地號', // spec 6.9
    note: '這個網址沒有對應的頁面，可能是作品換了網址。', // AD 5.11
    home: '首頁',
  },
  external: '（外部網站）', // TS 7
  unverified: '〔未查證〕', // 預覽版標出 period.verified: false
};

const en: typeof zh = {
  skip: `${P}`,
  nav: { work: 'Work', experience: 'Experience', tools: 'Tools', contact: 'Contact' }, // spec 5.2
  langSwitch: '中文', // spec 5.3
  menu: P,
  menuClose: P,
  resume: 'Résumé PDF', // AD 4.4
  now: {
    available: P,
    role: P,
    exchange: P,
    languages: P,
    updated: P,
    availableValue: (m) => `Full-time from ${m}`, // spec 6.2：日期寫成「Sep 2027」；「全職」依招募 G1 Q-20（只有日期會被讀成畢業或實習開始），Now 列、description、og 同一句
    graduation: (m) => `${P}：${m}`,
    remote: P,
  },
  work: { heading: 'Work', filter: P, all: P, notInLens: P, notInLensShort: P, read: P, status: P, statusAll: P, or: P },
  lens: {
    place: { name: 'Place', sub: P },
    people: { name: 'People', sub: P },
    story: { name: 'Story', sub: P },
  },
  meta: { role: P, team: P, period: P, type: P, lens: P, tools: P, place: P, origin: P, teamWithheld: P, overlap: P },
  teamOf: (n) => `${P}：${n}`,
  context: { internship: 'Internship', research: 'Research', coursework: 'Coursework', extracurricular: 'Extracurricular' }, // spec 6.6
  experience: {
    heading: 'Experience',
    readout: (m, n, list) => `${P}：${m} ${n} ${list}`,
    readoutOne: (m, list) => `${P}：${m} ${list}`,
    readoutNone: (m) => `${P}：${m}`,
    readoutPending: (list) => `${P}：${list}`,
    layerNo: (n) => ` (No. ${n})`,
    ground: P,
    month: 'Choose a month', // spec 6.5
    periodPending: P,
  },
  index: { heading: P, cols: { year: P, work: P, type: P, role: P, outcome: P, lens: P }, note: 'Public figures only; those marked (team) are team results.' }, // note：AD 40-G2 R-05（UX 的建議句）
  tools: {
    heading: 'Tools',
    groups: { 're-analysis': P, data: P, design: P, collab: P, marketing: P, 'ai-build': P },
  },
  footer: {
    heading: 'Contact',
    copy: P,
    copied: P,
    resumeLang: 'English', // AD 4.4
    mailLabel: (email) => `${P}：${email}`,
    version: P,
    updated: P,
    sources: P,
    edition: (n) => `${P}：${n}`,
    domeSource: P,
  },
  case: {
    no: (n, total) => `${P}：${n}/${total}`,
    prev: P,
    next: P,
    sections: {
      myPart: P,
      question: P,
      approach: P,
      decisions: P,
      findings: P,
      implication: P,
      limitation: P,
      next: P,
      citation: P,
      evidence: P,
      nextWork: P,
      situation: P,
      outcomes: P,
      confidential: P,
    },
  },
  fig: (n) => `Fig. ${n}`, // AD 7-4
  table: (n) => `${P}：${n}`,
  dome: {
    legend: P,
    byDate: 'by sample date', // 措辭：AD 40-G2 R-10（UX 定稿）
    count: (n) => `n = ${n}`,
    readout: (label, n, median) => `${P}：${label} ${n} ${median}`,
    center: 'Dome', // F-4（UX 定稿）：圓心標籤最多 5 字元
    north: 'N', // TS 4.1：「北／N」
    sampling: '2.5 km｜radius｜(no samples)', // F-4（UX 定稿）：「｜」是圖內換行處，三行由上到下 6／6／12 字元
    nearest: (d) => `Nearest ${d}`, // F-4：“Nearest 252 m”
    farthest: (d) => `Far ${d}`, // F-4：“Far 1,900 m”（“Farthest” 16 字元放不下）
    plateLegend: (label, n, rest) => `${P}：${label} ${n} ${rest}`,
    band: P,
    total: P,
    // 英文先照中文的意思寫（措辭由 UX 定稿，所以開頭留「待補」，正式版 build 仍會擋下）
    caption: (n, within, maxDeg) =>
      `${P}：` +
      [
        `Locations of ${n} home sales around the Taipei Dome, plotted by straight-line distance and bearing; no base map`,
        'Dots mark sample locations, not prices',
        `The dashed ring marks the 2.5 km sampling radius; ${within} sales within 1.25 km`, // F-4（UX 定稿）：虛線環＝2.5 km 抽樣半徑
        `Dots at the same or neighbouring locations are spread along their distance rings; distances are unchanged, bearings shift by at most ${maxDeg}°`, // F-4：距離保持原值寫 unchanged，不寫 exact
        'Source: Ministry of the Interior actual-price registration. Coordinates geocoded with the Google Maps API, straight-line distances computed in Excel; positions approximate to the address range',
        'Period dates are sample dates',
      ].join('. ') +
      '.',
    summary: () => P,
    summaryPart: () => P,
    tableTitle: P,
  },
  effects: {
    title: P,
    caption: P,
    reference: (label) => `${label} (reference = 0)`, // F-5（UX 定稿）：“Post-restart (reference = 0)”；期別名稱照 study.yaml（N-10）
    noSamples: P,
    n: (n) => `n = ${n}`,
    tick: (v) => (v === 0 ? '0' : `−${Math.abs(v)}%`),
    sigPending: P,
    ns: P,
    reportedAs: { 'coef×100': P, percent: P, tbc: P },
    source: P,
    summaryPart: () => P,
    summaryRef: () => P,
    summary: () => P,
  },
  stakeholder: { crew: P, volunteer: P, stall: P, shop: P },
  plate: { workTypes: P, assetTypes: P },
  figPending: (what) => `${P}：${what}`,
  soloCurated: P,
  notFound: { title: 'No such parcel', note: P, home: P }, // AD 5.11
  external: P,
  unverified: '〔unverified〕',
};

export const ui = { zh, en };
export type Ui = typeof zh;

/** 找出還寫著「待補」的字串（給 integrity 用） */
export function pendingUiKeys(dict: object = en, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(dict)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string' && v.includes(P)) out.push(key);
    else if (typeof v === 'function' && String((v as (...a: unknown[]) => unknown)(1, 1, '1')).includes(P)) out.push(key);
    else if (v && typeof v === 'object') out.push(...pendingUiKeys(v, key));
  }
  return out;
}
