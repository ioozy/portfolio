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
  meta: { role: '角色', team: '團隊', period: '期間', type: '類型', lens: '視角', tools: '工具', place: '地點', origin: '起源' }, // AD 5.4、4.6
  teamOf: (n: number) => `${n} 人`,
  context: { internship: '實習', research: '研究', coursework: '課程', extracurricular: '課外' }, // spec 6.6（P-05）
  experience: {
    heading: '經歷',
    readout: (m: string, n: number, list: string) => `${m}　同時進行 ${n} 項：${list}`, // spec 6.5
    month: '選擇月份', // spec 6.5
    periodPending: `${P}：期間`,
  },
  index: {
    heading: '其他作品', // AD 4.3
    cols: { year: '年份', work: '作品', type: '類型', role: '我的角色', outcome: '成果', lens: '視角' }, // spec 6.6
    note: '註：成果欄為公開數據；團隊作品的數字是團隊成果。', // AD 4.4（D-P07）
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
    sampling: '抽樣範圍｜2.5 km｜（無樣本）', // spec 8.2（P-01）；「｜」是圖內換行處（D-A21）
    nearest: (d: string) => `最近 ${d}`,
    farthest: (d: string) => `最遠 ${d}`,
    plateLegend: (label: string, n: number, rest: number) => `● ${label} ${n} 筆　○ 其他兩期 ${rest} 筆`, // spec 8.2
    band: '距離帶',
    total: '合計',
    /** spec 8.2 圖說的要素 1–6（措辭後補），數字由 build 算出 */
    caption: (n: number, within: number, sites: number, maxDeg: string) =>
      [
        `臺北大巨蛋周邊 ${n} 筆住宅交易的位置，依直線距離與方位繪製，無底圖`,
        '點＝樣本位置，不代表價格',
        `抽樣範圍 2.5 km；${within} 筆在 1.25 km 內`,
        `同址 ${sites} 處沿距離環錯開；距離為原值，方位最多偏移 ${maxDeg}°`,
        '資料：內政部實價登錄。座標以 Google Maps API 地理編碼，直線距離以 Excel 計算；位置依門牌區間近似',
        '期別日期依樣本日期',
      ].join('。') + '。',
    /** 文字替代：各期 n、日期範圍、252 m–1.9 km（spec 8.2） */
    summary: (parts: string[], range: string) => `${parts.join('、')}；距離 ${range}。`,
    summaryPart: (label: string, n: number, dates: string) => `${label} ${n} 筆（${dates}）`,
    tableTitle: `${P}：表題`,
  },
  stakeholder: { crew: '組員', volunteer: '志工', stall: '攤位', shop: '店家' }, // spec 6.2、9.2
  figPending: (what: string) => `${P}：${what}（尚未實作）`,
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
    availableValue: (m) => `${P}：${m}`, // spec 6.2：日期寫成「Sep 2027」
    graduation: (m) => `${P}：${m}`,
    remote: P,
  },
  work: { heading: 'Work', filter: P, all: P, notInLens: P, notInLensShort: P, read: P, status: P, statusAll: P, or: P },
  lens: {
    place: { name: 'Place', sub: P },
    people: { name: 'People', sub: P },
    story: { name: 'Story', sub: P },
  },
  meta: { role: P, team: P, period: P, type: P, lens: P, tools: P, place: P, origin: P },
  teamOf: (n) => `${P}：${n}`,
  context: { internship: 'Internship', research: 'Research', coursework: 'Coursework', extracurricular: 'Extracurricular' }, // spec 6.6
  experience: {
    heading: 'Experience',
    readout: (m, n, list) => `${P}：${m} ${n} ${list}`,
    month: 'Choose a month', // spec 6.5
    periodPending: P,
  },
  index: { heading: P, cols: { year: P, work: P, type: P, role: P, outcome: P, lens: P }, note: P },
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
    },
  },
  fig: (n) => `Fig. ${n}`, // AD 7-4
  table: (n) => `${P}：${n}`,
  dome: {
    legend: P,
    byDate: P,
    count: (n) => `n = ${n}`,
    readout: (label, n, median) => `${P}：${label} ${n} ${median}`,
    center: P,
    north: 'N', // TS 4.1：「北／N」
    sampling: P,
    nearest: (d) => `${P}：${d}`,
    farthest: (d) => `${P}：${d}`,
    plateLegend: (label, n, rest) => `${P}：${label} ${n} ${rest}`,
    band: P,
    total: P,
    caption: () => P,
    summary: () => P,
    summaryPart: () => P,
    tableTitle: P,
  },
  stakeholder: { crew: P, volunteer: P, stall: P, shop: P },
  figPending: (what) => `${P}：${what}`,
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
