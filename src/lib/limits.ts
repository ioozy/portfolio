/**
 * 字數上限（spec §10；長文沿用 TS 2.2）。content.config.ts、integrity.ts、tests 共用（Q-24）。
 * 量的是「畫出來的字串」：中文算顯示寬度（全形 1、半形 0.5、「｜」不計），英文算字元（「｜」算一個空格）。
 * 程式自動加上的字（例：「（團隊）」）在 integrity 另外量（E-INT-21）。
 */
export type Limit = { zh: number; en: number; enUnit?: 'chars' | 'width' };

/** 字數上限（spec §10；長文沿用 TS 2.2） */
export const L = {
  claim: { zh: 16, en: 44 }, //          主張句
  headline: { zh: 20, en: 64 }, //       發現大標（卡片與案例 H1 共用）。英文 56 → 64：要同時放進 construction、about、參照期（R-10）
  title: { zh: 20, en: 60 }, //          作品標題
  coverFigure: { zh: 8, en: 9, enUnit: 'width' }, // 封面導讀：數字（英文也用顯示寬度）。英文 8 → 9：「Jul 2025–Jun 2026」是 8.5（R-07）
  coverRole: { zh: 20, en: 40 },
  coverNote: { zh: 16, en: 44 },
  specValue: { zh: 20, en: 48 },
  host: { zh: 20, en: 52 }, //           規格列「見習機構」（D-C139）：英文要寫官方全名 Asian-Canadian Special Events Association (ACSEA)，49 字元 //      規格表每一項的值
  seeking: { zh: 20, en: 56 }, //       Now 列「職位」。英文 48 → 56：「Real estate valuation / advisory / research analyst」51（審查 HR#2，PM 給的句子），待 AD 確認
  languages: { zh: 40, en: 120 }, //     Now 列「語言」：兩句話的保守寫法（D-C12：在溫哥華以中英雙語工作 77 天；英文：專業工作程度），比 specValue 寬，欄內折行；上限是待 AD 確認的實作值
  metricLabel: { zh: 8, en: 34 }, //     卡片數據說明。英文 22 → 34：「Sample: actual-price registration」（33）——術語統一為 actual-price registration（審查 IA#15），待 AD 確認
  role: { zh: 24, en: 60 },
  team: { zh: 20, en: 48 },
  outcome: { zh: 16, en: 40 }, //        Index 成果
  dek: { zh: 60, en: 140 }, //           導言
  decision: { zh: 20, en: 70 }, //       「決策」不編號、不縮排（Q-24 補、L5），無縮排時 375px 一行放得下 20.5 字；回到 spec §10 的值
  oneLine: { zh: 40, en: 110 }, //       限制、下一步
  caption: { zh: 120, en: 320 }, //      圖說
  situation: { zh: 120, en: 290 }, //    實務模板的「情境」：提問句（ask）＋情境句（situationRest）。120＝30＋90；290＝90＋200（故事線 N-7、N-8）
  ask: { zh: 30, en: 90 }, //            提問句（「問題」或「情境」的第一句，N-7）。明體字檔超過 65 KB 時降到 askReduced
  askReduced: { zh: 24, en: 72 }, //     明體 rest 檔 >65 KB 的上限（N-7：先降上限，不換字體）
  situationRest: { zh: 90, en: 200 }, // 情境句：提問句之後的部分，≤2 句（N-8、AD 96）
  basis: { zh: 20, en: 48 }, //          成果旁邊的期間、n 或出處（N17）
  question: { zh: 120, en: 260 }, //     以下沿用 TS 2.2
  approach: { zh: 160, en: 340 },
  partNote: { zh: 24, en: 70 }, //       我做的部分連到專案頁時，下面一行的產出小字（D-C111）。比動作小一級（--fs-label），手機折行
  myPart: { zh: 18, en: 70 }, //         每個動作一條。中文 18：375px 內容寬 335px 扣掉編號欄（--list-indent）後一行放得下 19 字，留 1 字的餘裕（Q-24；tests/limits.test.ts 驗算）
  finding: { zh: 80, en: 180 },
  implication: { zh: 100, en: 220 },
  footnote: { zh: 160, en: 320 },
  long: { zh: 400, en: 900 }, //         TS 2.2 的 bi() 預設
  workType: { zh: 10, en: 30 }, //       TS 2.2
  typeLabel: { zh: 12, en: 30 }, //      類型欄改寫的字（D-C31：104 寫「104人力銀行」，不歸入 4 個類型）
  assetType: { zh: 8, en: 24 },
  shortLabel: { zh: 8, en: 24 },
  peek: { zh: 40, en: 100 }, //          見習週記的迷你貼文卡：那一週 Threads 貼文的開頭一句（D-C112）
  weekNote: { zh: 16, en: 36 }, //       見習週記一格的重點（D-C111）：一週一短句；手機兩欄、一格寬約 150px，中文兩行內
  folderLabel: { zh: 12, en: 24 }, //    首頁作品區資料夾下的短名（ab2：「大巨蛋」「KPMG 兼職實習」「104 高中生帳號」）
  mark: { zh: 12, en: 30 }, //           標題裡的重點詞（中文頁螢光筆、英文頁草寫；必須是標題的一段連續文字）
  textMark: { zh: 16, en: 40 }, //       內文的重點詞（D-C77：導言、提問句後的段落、成果；中英文頁都用螢光筆、不換行，所以有上限）
  claimNote: { zh: 30, en: 90 }, //      主張句下面的技術註記（ab2：交易資料＝實價登錄的成交紀錄）
  photoAlt: { zh: 80, en: 180 }, //      照片的替代文字（照片故事）
  photoCaption: { zh: 80, en: 200 }, //  照片的圖說
} satisfies Record<string, Limit>;


/**
 * 壓力測試的寬度（spec §10、M10、Q-24）：375／768／1440 是 spec 的三個寬度；320 是最窄的支援寬度（TS 7、WCAG 1.4.10）。
 * scripts/stress-check.mjs 與 tests/limits.test.ts 讀這一份。
 */
export const STRESS_WIDTHS = [320, 375, 768, 1440] as const;

/**
 * 手機頂列的驗收寬度（AD 60 第 1 點、UX 複審條件 3）：中英各一，頂列高 48px、不溢出，點選單「作品」後 h2 完整落在頂列下方。
 * 339＝英文整列 299px 加內距後剛好放得下的最窄視窗；359／360＝英文履歷鈕收起「 PDF」的斷點兩側；767＝手機最寬。
 * scripts/stress-check.mjs 與 tests/masthead.test.ts 讀這一份。
 */
export const MASTHEAD_WIDTHS = [320, 339, 359, 360, 375, 767] as const;

/** 明體 rest 檔超過這個大小（KB）時，提問句上限降到 askReduced（N-7；spec 3.2 的 65 KB 警告線） */
export const ASK_REDUCE_ABOVE_KB = 65;

/** 提問句的上限：字型檔大小未知（build 前）時用 ask；已知且超過 65 KB 就用 askReduced */
export const askLimit = (restFontKB?: number): Limit => (restFontKB !== undefined && restFontKB > ASK_REDUCE_ABOVE_KB ? L.askReduced : L.ask);
