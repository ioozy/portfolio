/**
 * integrity.ts（內容檔）與 scripts/check-head.ts（build 產物）共用的用語規則（T-18）。
 * 規則只寫在這一個檔案；加詞、改詞要同時更新 tests/patterns.test.ts 的正反例。
 */

/**
 * 作者用語（D-C01、F-6）：網站任何地方都不寫「第一作者」，也不用其他強調作者順序或作者角色的說法；作者順序只在完整引用裡。
 * 涵蓋：
 *   中文：第一／第二／第三作者（含「第N位作者」）、首位作者、主要作者、通訊作者（通信作者）
 *   英文：first／1st／second／2nd／third／3rd／lead／primary／senior／corresponding author（含 first authorship）
 * 不收「一作」：會誤中「同一作品」。
 */
export const AUTHOR = new RegExp(
  [
    '第[一二三]位?作者', '首位作者', '主要作者', '通[訊信]作者',
    '(?:first|1st|second|2nd|third|3rd|lead|primary|senior|corresponding)[\\s-]*author(?:s|ship)?\\b',
  ].join('|'),
  'i',
);

/**
 * 因果用語（驗收標準 A1）：大巨蛋的文字（中英）只能說「相關、相對於參照期」，不能說成因果或下跌。
 * A1 的詞：跌、下跌、導致、造成、衝擊、fell、dropped、caused、impact of。
 * 加了研究方法審查指出的 “discount from”（「停工造成折價」這類句型），以及英文的詞形變化（drop、cause、fall 的各形）。
 * 掃描範圍（誰掃、掃哪裡）：
 *   - integrity.ts：大巨蛋作品檔（plate 是 dome-dots）與 study.yaml 的雙語欄位；完整引用（citation.text）不掃
 *   - check-head.ts：大巨蛋案例頁的畫面文字（扣掉完整引用）、首頁 No.1 卡片、每一頁的 meta／og 文字
 */
export const CAUSAL = new RegExp(
  [
    '下跌', '跌', '導致', '造成', '衝擊',
    '\\bfell\\b', '\\bfall(?:s|ing|en)?\\b', '\\bdrop(?:s|ped|ping)?\\b', '\\bcaus(?:e|es|ed|ing)\\b',
    'impact of', 'discount from',
  ].join('|'),
  'i',
);

/**
 * 完整引用裡的論文題名（D-C23：大標＝論文題名）。
 *   中文：citation.text 裡的〈…〉（期刊的原文題名，不加書名號放進大標）。
 *   英文：citation.titleEn（團隊翻譯的譯名，不是期刊官方英文題名；英文頁的引用後面用方括號 […] 標示為譯名）。
 * 只有「與這些題名完全相同的 headline」可以不受因果詞掃描限制（題名不是她的文案）；其他地方、其他文字的規則不變。
 * 目前 CAUSAL 的「impact of」會擋英文題名「The Impact of the Taipei Dome on Surrounding Housing Prices」，所以英文這條放行是用得到的；中文「影響」不在詞表裡。
 */
export const citationTitles = (c: { text?: string; titleEn?: string } | undefined): string[] => [
  ...(c?.text ?? '').matchAll(/〈([^〉]+)〉/g),
].map((m) => m[1].trim()).concat(c?.titleEn ? [c.titleEn.trim()] : []);

/** build 出來的頁面上的引用段落（<p class="citation">）裡的題名：中文〈…〉、英文方括號 […]（譯名） */
export const citationTitlesInText = (text: string): string[] => [...text.matchAll(/〈([^〉]+)〉|\[([^\]]+)\]/g)].map((m) => (m[1] ?? m[2]).trim());

/**
 * 英文用詞（F-5）：只掃大巨蛋的英文文字（作品檔、study.yaml、介面字串的 dome 區）。
 *   - 畫面上的交易一律 sales：不寫 transaction／trade／deal
 *   - 期別名稱：Planning／Construction halt／Post-restart（名稱本身由 tests/model.test.ts 釘住）。連字號只在「修飾名詞」時用：
 *     Construction-halt prices、post-restart levels；後面不接名詞（句尾、標點、虛詞、動詞）時拆開寫 construction halt；
 *     名稱（label.en）本身不掃
 */
export const TRADE_TERM = /\b(?:transactions?|trades?|deals?)\b/i;

const NOT_NOUN = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'nor', 'to', 'in', 'of', 'at', 'on', 'by', 'for', 'with', 'from', 'than', 'as', 'that', 'which', 'when', 'while',
  'is', 'are', 'was', 'were', 'be', 'been', 'ran', 'rose', 'stayed', 'remained', 'show', 'shows', 'showed', 'did', 'does', 'do',
]);
const COMPOUND_NOUNS = /^(?:prices?|sales|levels?|period|periods|buyers?|discounts?|effects?|samples?|values?|homes?|years?)$/i;

/** 回傳違規的片段（空陣列＝沒問題） */
export function hyphenIssues(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b(construction-halt|post-restart)\b[ \t]*([A-Za-z]+)?/gi)) {
    const next = m[2]?.toLowerCase();
    if (!next || NOT_NOUN.has(next)) out.push(`${m[1]}${next ? ` ${m[2]}` : ''}（連字號的詞後面要接名詞，否則拆開寫）`);
  }
  for (const m of text.matchAll(/\b(construction halt|post restart)\s+([A-Za-z]+)/gi)) {
    if (COMPOUND_NOUNS.test(m[2])) out.push(`${m[1]} ${m[2]}（修飾名詞要用連字號：${m[1].replace(' ', '-')} ${m[2]}）`);
  }
  return out;
}

/**
 * 團隊作品的提問句與方法段不用第一人稱（故事線 N-6；CLAUDE.md：團隊作品只寫公開成果和她個人負責的部分）。
 * 中文：「我」。英文：I、I'm、I've、I'd、I'll、my、me、mine、myself（大小寫分明，只擋大寫的 I）。
 */
export const FIRST_PERSON_ZH = /我/;
export const FIRST_PERSON_EN = /\b(?:I|I'm|I've|I'd|I'll|my|me|mine|myself)\b/;

/**
 * AD 在故事線文件（90）裡舉的舊示範句：已由 105 的定稿取代，不再使用（E-INT-30，只警告）。
 * 提問句原本規定「由委託人本人寫」；委託人 2026-10-16 授權團隊代寫，PM 在 2026-10-19 定稿（AD 105），所以定稿不算示範句、不被擋。比對前去掉標點與空白
 */
export const AD_DEMO_ASKS = ['大巨蛋周邊的成交價，在計畫、停工、復工三段期間各差多少？'];

/** 提問句比對用：去掉問號、標點與空白（全形／半形統一） */
export const normalizeAsk = (s: string): string => s.normalize('NFKC').replace(/[\s,，、。.?？!！:：;；"'「」『』()（）]/g, '').toLowerCase();


/**
 * 論文的精確係數（委託人 2026-10-19，D-C11）：網站任何地方（正文、圖說、註腳、圖上、alt、meta）都不寫 study.yaml 裡的報告值，
 * 只寫「約一成」。回傳能抓到「報告值（取到小數第 2 位、第 1 位）」的 regex；前後不能是數字或小數點，所以 2.5 km、12.3 不會誤中。沒有可比的值回傳 undefined。
 * integrity.ts（內容檔）與 scripts/check-head.ts（build 產物）共用。
 */
export function coefficientPattern(values: number[]): RegExp | undefined {
  const toks = new Set<string>();
  for (const v of values) {
    const a = Math.abs(v);
    if (!a) continue;
    toks.add(a.toFixed(2));
    toks.add(a.toFixed(1));
  }
  if (!toks.size) return undefined;
  return new RegExp(`(?<![\\d.])(?:${[...toks].map((t) => t.replace('.', '\\.')).join('|')})(?![\\d])`);
}

/** 公開 email 的網域是學校信箱（D-C15）：暫用，上線前要換成長期用的個人信箱（S8） */
export const SCHOOL_MAIL = /@(?:[a-z0-9-]+\.)*nccu\.edu\.tw$/i;
