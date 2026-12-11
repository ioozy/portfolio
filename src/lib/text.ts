/**
 * 文字工具：字數上限的計算、標題斷行標記。
 * 契約：純函式，不依賴 Astro；schema、元件、測試共用。
 */

/** 標題斷行標記（spec §4、P-13）：寫在 YAML 同一行，例如「停工期成交價｜比復工後低約一成」 */
export const BREAK = '｜';

// 全形（East Asian Width = W／F）的主要範圍：CJK、注音、全形標點與全形英數
const WIDE =
  /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3FFFD}]/u;

/** 中文欄位的顯示寬度：全形 1、半形 0.5；斷行標記不計（spec §10） */
export function displayWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (ch === BREAK) continue;
    w += WIDE.test(ch) ? 1 : 0.5;
  }
  return w;
}

/** 英文欄位的字元數（以 code point 計）。畫面上英文的斷行標記代替一個空格，所以算 1 個字元（Q-24：量的是畫出來的字串） */
export function charCount(s: string): number {
  return [...s.replace(/\s*｜\s*/g, ' ')].length;
}

/** 依斷行標記拆成多行 */
export const lines = (s: string): string[] => s.split(BREAK);

/**
 * 斷行處接上什麼（Q-20）：畫面用 <br> 斷行、不放標點；報讀器（隱藏的逗號）、`<title>`、description、og 文字用同一個接法。
 * 中文接「，」、英文接「, 」；前一段已經以標點結尾時，中文不再加、英文只補一個空格。
 * Lines.astro 與 plain() 共用這一個函式，所以畫面以外的各處念出來都一樣。
 */
export const breakJoiner = (prev: string, l: 'zh' | 'en'): string =>
  l === 'zh' ? (/[，。、；：！？]$/.test(prev) ? '' : '，') : /[,:;.!?]$/.test(prev) ? ' ' : ', ';

/** `<title>`、description、og 文字：把斷行標記換成 breakJoiner 的接法（spec §4，Q-20 改寫） */
export const plain = (s: string, l: 'zh' | 'en'): string =>
  lines(s)
    .map((p) => p.trim())
    .filter(Boolean)
    .reduce((acc, p, i) => (i === 0 ? p : acc + breakJoiner(acc, l) + p), '');

/** 句子相接：先去掉前一句結尾的標點，再用該語言的句號接（description、og 文字） */
export const joinSentences = (parts: string[], l: 'zh' | 'en'): string => {
  const end = l === 'zh' ? /[。．！？!?.]+$/ : /[.。!?！？]+$/;
  return parts.filter(Boolean).map((p) => p.trim().replace(end, '')).join(l === 'zh' ? '。' : '. ');
};

/**
 * 比對「開頭」之前先統一寫法（Q-15）：NFKC 把全形冒號、全形空白變成半形；連續空白併成一個；冒號前後的空白拿掉；去頭尾空白。
 * 例：「共同作者：實價登錄清理」與「共同作者:」、「共同作者 ：」比對起來都是同一個開頭。
 */
export const normalizeLead = (s: string): string =>
  s.normalize('NFKC').replace(/\s+/g, ' ').replace(/\s*:\s*/g, ':').trim();

/** summary 是不是 role 的開頭（先 normalizeLead） */
export const isLeadOf = (summary: string, role: string): boolean => normalizeLead(role).startsWith(normalizeLead(summary));

/** 「+」掃描（spec §9.2）：Metric.value 與內容欄位都不能用加號湊整 */
export const PLUS = /\d\s*[+＋]|萬\s*[+＋]/;

/**
 * 英文發現句：含連字號的詞（Construction-halt、post-restart）不在連字號處斷行（R-10）。
 * 回傳片段，nb: true 的片段要包在 white-space: nowrap 裡。
 */
export function hyphenated(s: string): { text: string; nb: boolean }[] {
  const out: { text: string; nb: boolean }[] = [];
  let last = 0;
  for (const m of s.matchAll(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), nb: false });
    out.push({ text: m[0], nb: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last), nb: false });
  return out;
}

/** 欄位內是否有拉丁字母（直排題詞不放拉丁字母，spec §6.5） */
export const hasLatin = (s: string): boolean => /[A-Za-z]/.test(s);

/**
 * 提問句（故事線 N-7）：「問題」（研究）或「情境」（實務）欄位的第一句，如果它是問句（結尾是「？」或 “?”），就是她的提問句，
 * 在案例頁單獨用明體排在欄位的第一塊。不加欄位：欄位內容＝提問句＋後面的句子。
 * 第一句不是問句（沒有「？」、或「？」之前已經有句號）就回傳 { rest: 整段 }，版面不出提問句。
 */
export function splitAsk(s: string): { ask?: string; rest: string } {
  const m = s.match(/^([\s\S]*?[？?])\s*([\s\S]*)$/);
  if (!m) return { rest: s };
  // 「？」之前已經有句號（。！ . ! 後接空格）＝第一句不是問句
  if (/[。！!]|[.]\s/.test(m[1].slice(0, -1))) return { rest: s };
  return { ask: m[1], rest: m[2] };
}

/** 句數：以句末標點「。！？」與英文 .!? 後接空白或結尾計（情境「≤2 句」用） */
export const sentenceCount = (s: string): number => (s.trim().match(/[。！？!?]|\.(?=\s|$)/g) ?? []).length;

/**
 * 大字、非內文的一句話不加句號（D-C214，委託人 2026-12-11：「小標題/非內文等比較大的字級段落，可以減少『。』的使用」）：
 * 只處理中文、只有一句（句尾之外沒有別的「。」）的字串；多句的段落與內文照舊。英文不動。
 */
export const dropFinalStop = (s: string, l: 'zh' | 'en'): string =>
  l === 'zh' && s.endsWith('。') && !s.slice(0, -1).includes('。') ? s.slice(0, -1) : s;
