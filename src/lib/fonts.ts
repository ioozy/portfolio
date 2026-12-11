/**
 * 字型的預算、字集與度量（Q-07 附、R-03、R-02；spec 3.2、P-12；視覺方向定案 D-C19、D-C22 後改寫）。純函式，不讀檔；
 * 讀檔的是 scripts/font-report.ts（報告）、scripts/make-latin-fonts.ts（西文子集）與 integrations/cjk-subset.ts（中文字）。
 *
 * 四套字體（D-C19，組 2）：中文大字與內文 Chiron GoRound TC（昭源環方，build 時依全站實際用字子集化）；英文 Instrument Sans（正體、斜體）；
 * 草寫 Allura（只用在 ≥26px；D-C36 取代 Ballet）；技術註記 Departure Mono。
 *
 * 中文字檔分兩份、字集不重疊：
 *   "en" 檔＝英文頁用到的、西文字面（Instrument Sans）接不住的字（她的中文名、少數全形標點）；體積很小，兩種語言的頁面都載入它；
 *   "zh" 檔＝中文頁用到、但不在 "en" 檔裡的字；只有中文頁載入。
 * 所以英文頁不必為了署名裡的「陳竹筠」下載整份中文字檔。
 *
 * 預算（CDev 提案，待 PM、AD 確認；視覺方向定案前是「標題字 ≤80 KB、首頁字型合計 ≤140 KB」，內文改用 Chiron 後不可能維持）：
 *   中文字 "zh" 檔：AD 的 ab2 樣稿用 3 頁的 626 字就是 337 KB，全站用字更多；上限 480 KB、440 KB 起警告（可變字重軸已限縮到實際用的 400–900）。
 *     D-C163（委託人 2026-11-30）：警告線 400 → 440 KB（KPMG 頁「學到的」加了 15 個新字，zh 檔 404.6 KB）；上限 480 不變。
 *     D-C219（委託人 2026-12-11「調高」，雨山祭第一屆拆成三個活動頁，要放回活動的正式名稱）：中文頁合計 640 → 680 KB；zh 檔上限 480 → 490、警告線 440 → 470 KB
 *     （其他字型合計約 194 KB，所以中文頁 680 KB 時 zh 檔最多約 486 KB，上限 490 只是單檔的保險）。
 *   其餘：Instrument Sans 單檔 ≤90 KB（含寬度與字重兩軸）、Allura ≤40 KB、Departure Mono ≤10 KB。
 *   頁面合計：中文頁 ≤680 KB（D-C219）、英文頁 ≤260 KB。
 */
export const FONT_BUDGET_KB = { cjkZh: 490, cjkZhWarn: 470, cjkEn: 40, instrument: 90, allura: 40, departure: 10, pageZh: 680, pageEn: 260 } as const;

export interface FontFileInfo {
  file: string;
  kb: number;
}

/** 依檔名把字型檔歸類 */
const ROLE = [
  ['cjkZh', /chiron.*-zh\b/i],
  ['cjkEn', /chiron.*-en\b/i],
  ['instrument', /instrument/i],
  ['allura', /allura/i],
  ['departure', /departure/i],
] as const;
export type FontRole = (typeof ROLE)[number][0];
export const roleOf = (file: string): FontRole | undefined => ROLE.find(([, re]) => re.test(file))?.[0];

/** 單檔的預算。level＝error（超過）或 warn */
export function checkFileBudgets(files: FontFileInfo[]): { level: 'error' | 'warn'; message: string }[] {
  const out: { level: 'error' | 'warn'; message: string }[] = [];
  const limit: Record<FontRole, number> = { cjkZh: FONT_BUDGET_KB.cjkZh, cjkEn: FONT_BUDGET_KB.cjkEn, instrument: FONT_BUDGET_KB.instrument, allura: FONT_BUDGET_KB.allura, departure: FONT_BUDGET_KB.departure };
  const label: Record<FontRole, string> = { cjkZh: '中文字（zh 檔）', cjkEn: '中文字（en 檔）', instrument: 'Instrument Sans', allura: 'Allura', departure: 'Departure Mono' };
  for (const f of files) {
    const role = roleOf(f.file);
    if (!role) continue;
    if (f.kb > limit[role]) out.push({ level: 'error', message: `${f.file} ${f.kb} KB，超過${label[role]}的預算 ${limit[role]} KB` });
    else if (role === 'cjkZh' && f.kb > FONT_BUDGET_KB.cjkZhWarn) out.push({ level: 'warn', message: `${f.file} ${f.kb} KB，接近${label[role]}的預算（${FONT_BUDGET_KB.cjkZhWarn} KB 起警告，上限 ${FONT_BUDGET_KB.cjkZh} KB）` });
  }
  return out;
}

/** 檔案清單（視為同一頁載入的字型）的合計；超過上限回傳 error */
export function checkTotal(files: FontFileInfo[], limitKB: number, label = '字型檔'): { level: 'error' | 'warn'; message: string }[] {
  const total = Math.round(files.reduce((n, f) => n + f.kb, 0) * 10) / 10;
  return total > limitKB ? [{ level: 'error', message: `${label}合計 ${total} KB，超過預算 ${limitKB} KB` }] : [];
}

/** 單檔預算加上整份清單的合計（清單要先挑成「同一頁會載入」的檔案，見 pageFonts；中文頁的合計上限） */
export function checkBudget(files: FontFileInfo[]): { level: 'error' | 'warn'; message: string }[] {
  const out = checkFileBudgets(files);
  const total = files.reduce((n, f) => n + f.kb, 0);
  if (total > FONT_BUDGET_KB.pageZh) out.push({ level: 'error', message: `字型檔合計 ${Math.round(total * 10) / 10} KB，超過中文頁字型合計的預算 ${FONT_BUDGET_KB.pageZh} KB` });
  return out;
}

/* ───────── 哪一頁載入哪些檔 ───────── */

export type PageKind = 'homeZh' | 'homeEn' | 'caseZh' | 'caseEn';
/** 中文頁載入全部（Instrument Sans 的斜體與 Allura、Departure Mono 在每一頁的首屏都用到）；英文頁不載入 "zh" 檔 */
const ENGLISH = [/chiron.*-en\b/i, /instrument/i, /allura/i, /departure/i];
const USES: Record<PageKind, RegExp[]> = {
  homeZh: [/chiron/i, ...ENGLISH.slice(1)],
  homeEn: ENGLISH,
  caseZh: [/chiron/i, ...ENGLISH.slice(1)],
  caseEn: ENGLISH,
};
export const PAGE_KIND_LABEL: Record<PageKind, string> = { homeZh: '中文首頁', homeEn: '英文首頁', caseZh: '中文案例頁', caseEn: '英文案例頁' };

/** 這種頁面會載入的字型檔（依檔名；檔名規則見 USES） */
export function pageFonts(files: FontFileInfo[], kind: PageKind): FontFileInfo[] {
  return files.filter((f) => USES[kind].some((re) => re.test(f.file)));
}

/** 四種頁面各自的合計預算（中文頁、英文頁）。回傳每種頁面的合計與超過預算的訊息 */
export function checkPageTotals(files: FontFileInfo[]): { totals: Record<PageKind, number>; problems: { level: 'error' | 'warn'; message: string }[] } {
  const totals = {} as Record<PageKind, number>;
  const problems: { level: 'error' | 'warn'; message: string }[] = [];
  for (const kind of Object.keys(USES) as PageKind[]) {
    const list = pageFonts(files, kind);
    totals[kind] = Math.round(list.reduce((n, f) => n + f.kb, 0) * 10) / 10;
    const limit = kind.endsWith('Zh') ? FONT_BUDGET_KB.pageZh : FONT_BUDGET_KB.pageEn;
    problems.push(...checkTotal(list, limit, PAGE_KIND_LABEL[kind]));
  }
  return { totals, problems };
}

/* ───────── 西文子集的字集（R-02、AD 2.6 第 1 點） ───────── */

/** 碼位範圍 [起, 迄]，含兩端 */
export type CodeRange = readonly [number, number];

/**
 * 西文子集保留的碼位＝Google Fonts 的 latin 切片範圍（去掉控制字元 U+0000–001F、U+FEFF、U+FFFD），加箭頭 U+2190–2199（「→」「←」「↗」，導讀、上一件／下一件、外部連結用）。
 * 實際進檔的只有字型本身有字形的碼位（scripts/make-latin-fonts.ts 讀回來核對）。
 */
export const LATIN_RANGES: readonly CodeRange[] = [
  [0x20, 0x7e], [0xa0, 0xff], [0x131, 0x131], [0x152, 0x153], [0x2bb, 0x2bc], [0x2c6, 0x2c6], [0x2da, 0x2da], [0x2dc, 0x2dc],
  [0x304, 0x304], [0x308, 0x308], [0x329, 0x329], [0x2000, 0x206f], [0x20ac, 0x20ac], [0x2122, 0x2122], [0x2190, 0x2199],
  [0x2212, 0x2212], [0x2215, 0x2215],
];

/**
 * 瀏覽器預設就開啟的 OpenType 功能（沒有任何 CSS 也會套用）：草寫的連筆（curs、calt）、字距（kern）、合字（liga、clig、rlig）、組字與附加符號（ccmp、mark、mkmk）、在地字形（locl）、必要的上下文替換（rclt）。
 * Allura 只保留這些（make-latin-fonts.ts）：花飾與替代字（salt、swsh、ss01…）網站不用，留著會讓檔案大三倍。
 */
export const DEFAULT_FEATURES = ['kern', 'liga', 'clig', 'calt', 'rlig', 'rclt', 'curs', 'ccmp', 'locl', 'mark', 'mkmk'] as const;

/**
 * 裝飾用字面（Instrument Sans 斜體、Allura）的字集：基本拉丁加英文標點與箭頭。這兩個字面只用在英文大字（英文主張句、案例頁的英文副標、草寫的詞），
 * 不放重音字母與符號，檔案小一半；缺的字落到堆疊的下一個字體。
 */
export const DECOR_RANGES: readonly CodeRange[] = [[0x20, 0x7e], [0xa0, 0xa0], [0xd7, 0xd7], [0x2013, 0x2014], [0x2018, 0x201d], [0x2022, 0x2022], [0x2026, 0x2026], [0x2190, 0x2199]];

/** 中文頁的西文字面不收的標點（AD R-02）：破折號、刪節號、間隔號、彎引號落到中文字型，維持全形、置中 */
export const ZH_EXCLUDED_RANGES: readonly CodeRange[] = [[0xb7, 0xb7], [0x2014, 0x2014], [0x2018, 0x201d], [0x2026, 0x2026]];

export function expandRanges(ranges: readonly CodeRange[]): number[] {
  const out: number[] = [];
  for (const [a, b] of ranges) for (let cp = a; cp <= b; cp++) out.push(cp);
  return out;
}

export function inRanges(cp: number, ranges: readonly CodeRange[]): boolean {
  return ranges.some(([a, b]) => cp >= a && cp <= b);
}

/** 碼位集合 → CSS unicode-range（排序、合併相鄰；至少 4 位十六進位大寫），例：`U+0020-007E, U+00A0-00FF, U+2013` */
export function unicodeRange(codepoints: Iterable<number>): string {
  const sorted = [...new Set(codepoints)].sort((x, y) => x - y);
  const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? `U+${hex(sorted[i])}` : `U+${hex(sorted[i])}-${hex(sorted[j])}`);
    i = j + 1;
  }
  return parts.join(', ');
}

/* ───────── 備用字型的度量（避免字型替換時版面跳動；AD 2.8、Q-07） ───────── */

export interface FaceMetrics {
  ascent: number;
  descent: number;
  lineGap: number;
  unitsPerEm: number;
  xWidthAvg: number;
}

/**
 * 常見系統字型的度量（capsize 的資料庫；從 Astro 7.3.8 的 system-fallbacks-provider 抄來，那邊也是同一份來源）。
 * 西文備用字型用 Arial（Instrument Sans 是無襯線）；Italic 與 Regular 同度量（capsize 的註解）。
 */
export const SYSTEM_METRICS = {
  Arial: { ascent: 1854, descent: -434, lineGap: 67, unitsPerEm: 2048, xWidthAvg: 913 },
  'Arial Bold': { ascent: 1854, descent: -434, lineGap: 67, unitsPerEm: 2048, xWidthAvg: 983 },
} as const satisfies Record<string, FaceMetrics>;

/** capsize 的進位：百分比取到小數 4 位 */
const pct = (v: number) => `${Number.parseFloat((v * 100).toFixed(4))}%`;

/**
 * 備用字型的 @font-face 覆寫值（capsize 算式）：size-adjust 讓備用字的平均字寬等於網頁字型，
 * ascent／descent／line-gap-override 把備用字的垂直度量改成網頁字型的值（以調整後的 em 為單位）。
 */
export function fallbackOverrides(font: FaceMetrics, system: FaceMetrics): { sizeAdjust: string; ascent: string; descent: string; lineGap: string } {
  const ratio = font.xWidthAvg / font.unitsPerEm / (system.xWidthAvg / system.unitsPerEm);
  const adjusted = font.unitsPerEm * ratio;
  return { sizeAdjust: pct(ratio), ascent: pct(font.ascent / adjusted), descent: pct(Math.abs(font.descent) / adjusted), lineGap: pct(font.lineGap / adjusted) };
}

/* ───────── 中文字（Chiron GoRound TC）的檔案與佔位字串 ───────── */

/** 完整原始檔（可變字重軸 200–900；只在 build 時讀，不進 dist）；沒有這個檔時，中文改用系統黑體（fonts.cjkSubset: false 的同一條退路） */
export const CJK_SOURCE = 'fonts-src/ChironGoRoundTC-wght.ttf';
/** 實際讀的原始檔路徑；環境變數 CJK_FONT_SRC 可以暫時換一個檔（只用來驗證子集化的流程，不影響 repo） */
export const cjkSource = (): string => process.env.CJK_FONT_SRC || CJK_SOURCE;
/** 網站實際用的字重範圍（內文 400、粗體 700、大字 900）：build 時把可變軸從 200–900 限縮成這個 */
export const CJK_WEIGHTS = { min: 400, max: 900 } as const;
/** 中文字的 @font-face 字族名；tokens.css 的 --font-zh-display 以西文字面開頭、接這個、再接備用面 */
export const CJK_FAMILY = 'Chiron GoRound TC';
export const CJK_FALLBACK_FAMILY = `${CJK_FAMILY} fallback`;
/** <head> 裡的佔位字串；build 完成後由 integrations/cjk-subset.ts 換成有雜湊的檔名（HTML 不長期快取，換檔名一定會更新） */
export const CJK_PLACEHOLDER = { css: '__ZH_FONT_CSS__', woff2: '__ZH_FONT_WOFF2__', woff2En: '__EN_FONT_WOFF2__' } as const;
/** 開發模式（astro dev）由 integration 的 middleware 直接提供完整原始檔，不做子集化 */
export const CJK_DEV = { css: '/fonts/dev/cjk-display.css', file: '/fonts/dev/ChironGoRoundTC-wght.ttf' } as const;
