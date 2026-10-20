/**
 * 中文字（Chiron GoRound TC）要收哪些字（spec 3.2；TS 6.2 第 2、5 點；視覺方向定案 D-C19 後，大字與內文都用它）。純函式；讀檔、子集化的是 integrations/cjk-subset.ts。
 *
 * 收字的做法：build 完成後掃 dist 裡每一頁 HTML，取 <body> 裡所有看得到的文字（pageText），加上會被腳本寫進畫面的屬性字串（data-*、title、placeholder）。
 * 這和 TS 6.2 第 2 點「從渲染輸出收字」同一個原則，差別是不在元件裡記錄：build 的頁面是在另一份模組圖裡算的，
 * 元件裡的記錄器和 integration 看不到同一份記憶體，寫到磁碟快取又會留下已刪掉的內容的字；掃輸出沒有這兩個問題，也包含 set:html、slot 與格式化後才出現的字（例如日期的「年」）。
 * displayText（只收 class 含 ff-display 的元素）保留給「大字的字有沒有被收進去」的檢查。
 *
 * 哪些字要靠中文字：西文字面（Instrument Sans）接不住的字。不是只看「漢字＋全形標點」：
 * 中文頁排除的標點（破折號、刪節號、間隔號、彎引號；R-02）、西文字面沒有的符號，都會落到中文字，所以也要收。
 */

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** HTML 字元參照 → 字元（Astro 輸出會用到 &amp; &lt; &gt; &quot; &#39; 與數字參照） */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const cp = g[1].toLowerCase() === 'x' ? Number.parseInt(g.slice(2), 16) : Number.parseInt(g.slice(1), 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return NAMED[g.toLowerCase()] ?? m;
  });
}

const hasClass = (attrs: string, token: string): boolean => {
  const m = attrs.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  return !!m && (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/).includes(token);
};

/** 頁面語言：<html lang="zh-Hant-TW"> → 'zh'，其餘 → 'en'（沒有 lang 也算 'en'） */
export function pageLang(html: string): 'zh' | 'en' {
  const m = html.match(/<html\b[^>]*\blang\s*=\s*["']?([\w-]+)/i);
  return m && /^zh\b/i.test(m[1]) ? 'zh' : 'en';
}

/**
 * 取出 class 含 `ff-display` 的元素（含子孫）的文字，元素之間用換行隔開。
 * 不需要完整的 HTML 解析器：Astro 輸出的是格式正確的 HTML；缺結尾標籤時，遇到外層的結尾標籤會一併關掉。
 */
export function displayText(html: string, token = 'ff-display'): string {
  return collect(html, token);
}

/** 整個 <body> 看得到的文字，加上會被腳本寫進畫面的屬性字串（data-*、title、placeholder；lens.ts、resume-form.ts 讀這些字串），元素之間用換行隔開 */
export function pageText(html: string): string {
  return collect(html, undefined);
}

/**
 * 屬性值：data-*、title、placeholder（這些字串可能被腳本寫進畫面，字型要有它們的字）。
 * 不含 value：表單的 <input type="radio" value="…"> 是送出去的選項文字（要和 Google 表單逐字一致，中英並列），不顯示在畫面上；
 * 英文頁因此不必為了它多載中文字（顯示的字是旁邊 <span> 的英文）。
 */
const RENDERED_ATTR = /\s(?:data-[\w-]+|title|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function collect(html: string, token: string | undefined): string {
  const out: string[] = [];
  const stack: string[] = [];
  let capture = -1; // 開始擷取時的堆疊深度（元素本身已推入）
  let inBody = token === undefined ? false : true;
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let raw = ''; // 正在 <script>／<style> 裡
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[4] !== undefined) {
      if (!raw && (token === undefined ? inBody : capture >= 0)) out.push(decodeEntities(m[4]));
      continue;
    }
    if (m[2] === undefined) continue; // 註解
    const [, slash, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (raw) {
      if (slash && name === raw) raw = '';
      continue;
    }
    if (slash) {
      const at = stack.lastIndexOf(name);
      if (at >= 0) stack.length = at;
      if (capture >= 0 && stack.length < capture) {
        capture = -1;
        out.push('\n');
      }
      continue;
    }
    if (token === undefined) {
      if (name === 'body') inBody = true;
      if (inBody) for (const a of attrs.matchAll(RENDERED_ATTR)) out.push('\n', decodeEntities(a[1] ?? a[2] ?? ''));
    }
    const selfClosed = attrs.trimEnd().endsWith('/');
    if (VOID.has(name) || selfClosed) continue;
    stack.push(name);
    if (RAW.has(name)) raw = name;
    else if (token !== undefined && capture < 0 && hasClass(attrs, token)) capture = stack.length;
  }
  return out.join('');
}

/** 不用字形的碼位：控制字元、空白（U+3000 全形空白除外，標題裡會用到）、零寬字元、變體選擇符 */
const SKIP = (cp: number) =>
  cp <= 0x20 || (cp >= 0x7f && cp <= 0x9f) || (cp >= 0x200b && cp <= 0x200f) || cp === 0x2060 || cp === 0xfeff || (cp >= 0xfe00 && cp <= 0xfe0f);

/** text 裡需要靠中文標題字的碼位（西文字面 covered 接不住的）；回傳排序後的陣列 */
export function cjkCodepoints(text: string, covered: (cp: number) => boolean): number[] {
  const set = new Set<number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (!SKIP(cp) && !covered(cp)) set.add(cp);
  }
  return [...set].sort((a, b) => a - b);
}
