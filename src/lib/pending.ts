/**
 * 待補欄位不上畫面（審查修正 2026-10-20，HR#3；PM 決定）。
 * 契約：純函式，不依賴 Astro 執行期；元件、dev 頁（/dev/pending）、integrity、測試共用。
 *
 * 規則：
 *   - 內容檔裡還沒有的字寫「待補：…」（中文）或不寫 en（英文）。這兩種欄位在 build 輸出時整行／整塊不渲染：
 *     卡片、規格列、Now、導讀、案例頁的段落都一樣，畫面上看不到「待補」「〔未查證〕」「EN pending」，也不留空標題或空的欄位。
 *   - 元件用 `pick(欄位, 語言)` 取字：有可印的字回傳字串，沒有（缺、空字串、或是佔位）回傳 undefined，呼叫端據此決定整行要不要輸出。
 *   - 整件作品的標題都還待補（例：No. 5）時，卡片、選單、同時進行、下一件等地方用該作品已知的角色或類型當標題（`displayTitle`）；
 *     連這兩個都沒有，該卡片不輸出（`displayTitle` 回傳 undefined），並在 dev 頁列出。
 *   - 每頁還缺哪些欄位，只在 dev 輸出的 /dev/pending 頁給委託人與 PM 看（`collectPending`；不進 production、noindex）。
 *   - 正式版（STRICT）仍然用 integrity 的 E-INT-01／E-INT-02／E-INT-17 擋下：這裡只管「畫面上看不看得到」，不放寬任何上線條件。
 *   - build 後 scripts/check-head.ts 的 E-INT-36 再掃一次 dist：任何模式都不准有內部字樣（待補、〔未查證〕、委託人、spec、EN pending）。
 */
import type { Locale } from '../i18n/locale.ts';

/** 佔位字樣：中文「待補」、TODO／TBD、手寫的〔未查證〕、舊的〔EN pending〕標記 */
export const PENDING = /待補|TODO|TBD|〔未查證〕|〔EN pending〕|EN pending/;

/**
 * 內部字樣：build 輸出的 HTML 任何地方（畫面文字、屬性、註解、meta）都不准出現（scripts/check-head.ts 的 E-INT-36，任何模式都擋）。
 * 比 PENDING 寬：連沒有〔〕的「未查證」、「委託人」（網站不能讓人看出是別人代做）、規格書的 spec、舊的 EN pending 標記都算。
 */
export const INTERNAL_WORDING = /待補|未查證|委託人|EN pending|\bspec\b|\bTODO\b|\bTBD\b/i;

export const isPendingText = (s: string | undefined | null): boolean => s == null || s.trim() === '' || PENDING.test(s);

type BiLike = { zh?: string; en?: string };

/** 該語言有可印的字就回傳，沒有（缺、空、佔位）回傳 undefined */
export function pick(v: BiLike | undefined | null, l: Locale): string | undefined {
  const s = v?.[l];
  return isPendingText(s) ? undefined : s;
}

/** 雙語欄位在這個語言有字嗎 */
export const has = (v: BiLike | undefined | null, l: Locale): boolean => pick(v, l) !== undefined;

/**
 * 作品的顯示標題：title → 資料夾短名（short）→ 角色（role）→ 類型（context）→ undefined（卡片不輸出）。
 * short 排在 role 前面（專家審查 2026-10-20，D-R29）：short 是 title 的截短，title 待補時它是這件作品最接近的名字；
 * 用角色當標題時，資料夾寫「加拿大臺灣節」、卡片卻寫「策展見習：……」，讀者會當成兩件作品，卡片也因此少了「我的角色」那一行。
 * contextLabel：ui[locale].context。選單、卡片、同時進行、下一件、工具反查、資料夾都用這一個函式（審查 IA#4：一件作品一個名字）。
 */
export function displayTitle(d: { title?: BiLike; short?: BiLike; role?: BiLike; context?: string; typeLabel?: BiLike }, l: Locale, contextLabel: Record<string, string>): string | undefined {
  return pick(d.title, l) ?? pick(d.short, l) ?? pick(d.role, l) ?? typeName(d, l, contextLabel);
}

/** 類型欄的字：typeLabel（D-C31：104 寫機構名「104人力銀行」，不歸入 4 個類型）→ 類型名稱（contextLabel＝ui[locale].context）。有 typeLabel 的不畫類型圖樣 */
export const typeName = (d: { context?: string; typeLabel?: BiLike }, l: Locale, contextLabel: Record<string, string>): string | undefined =>
  pick(d.typeLabel, l) ?? (d.context ? contextLabel[d.context] : undefined);

/** 首頁資料夾下的名字：folder（機構或作品類型，D-C59）→ short → 顯示標題 */
export const folderName = (d: { folder?: BiLike; short?: BiLike; title?: BiLike; role?: BiLike; context?: string; typeLabel?: BiLike }, l: Locale, contextLabel: Record<string, string>): string | undefined =>
  pick(d.folder, l) ?? pick(d.short, l) ?? displayTitle(d, l, contextLabel);

/**
 * 「截短」：短名只准從標題刪字，不改字、不調順序（審查 IA#4：資料夾短名只能是 title 的截短）。
 * 比對時忽略空白、標點與大小寫。回傳 true＝short 是 title 的截短（含相同）。
 */
export function isTruncationOf(short: string, title: string): boolean {
  const norm = (s: string) => [...s.normalize('NFKC').toLowerCase().replace(/[\s,.，。、：:；;－—\-–()（）「」]/g, '')];
  const a = norm(short);
  const b = norm(title);
  if (!a.length) return false;
  let i = 0;
  for (const ch of b) if (ch === a[i]) i++;
  return i === a.length;
}

/* ───────── dev 頁（/dev/pending）：每頁還缺哪些欄位 ───────── */

export interface PendingItem {
  /** 欄位在哪個檔案 */
  source: string;
  /** 欄位路徑（例：case.myPart[0]） */
  path: string;
  /** 缺的是哪個語言 */
  locale: Locale;
  /** pending＝寫著「待補」（或空的）；missing＝中文有、英文還沒寫 */
  kind: 'pending' | 'missing';
  /** 現有的內容（中文有字時給中文，讓委託人知道要補哪一句） */
  text: string;
  /** 受影響的頁面：'home'、'work/{id}' */
  pages: string[];
}

/** 欄位路徑的第一層鍵 → 人看得懂的名稱（dev 頁用；沒列的照原路徑顯示） */
export const FIELD_LABELS: Record<string, string> = {
  title: '作品標題', short: '資料夾短名', headline: '發現大標', headlineMark: '大標重點詞', dek: '導言', role: '角色', team: '團隊', cover: '封面導讀', metrics: '卡片數據',
  outcome: '成果（其他作品）', plate: '主圖與圖說', locations: '地點', org: '單位', workTypes: '工作類型', assetTypes: '資產類型', period: '期間',
  'case.origin': '起源', 'case.host': '見習機構', 'case.question': '問題', 'case.approach': '方法', 'case.myPart': '我做的部分', 'case.learned': '學到的', 'case.decisions': '決策', 'case.findings': '發現', 'case.implication': '對投資與開發的意涵',
  'case.limitation': '限制', 'case.next': '下一步', 'case.situation': '情境', 'case.outcomes': '成果', 'case.evidence': '證據', 'case.footnotes': '註腳',
};
const labelOf = (path: string): string => {
  const caseKey = path.match(/^case\.\w+/)?.[0];
  const root = path.split(/[.[]/)[0];
  return (caseKey && FIELD_LABELS[caseKey]) || FIELD_LABELS[root] || '';
};
export const fieldLabel = (item: PendingItem): string => {
  const l = labelOf(item.path);
  return l ? `${l}（${item.path}）` : item.path;
};

/** 這些第一層欄位會出現在首頁（卡片、資料夾、導讀、選單）；其餘只在案例頁 */
const HOME_FIELDS = new Set(['title', 'short', 'headline', 'headlineMark', 'role', 'team', 'metrics', 'plate', 'cover', 'outcome', 'period', 'context']);
/** 其他作品（沒有 featured）在首頁只有這幾欄 */
const INDEX_FIELDS = new Set(['title', 'role', 'outcome', 'period']);
/** 不在任何頁面上顯示的欄位（作者用） */
const HIDDEN_FIELDS = new Set(['indexOrder', 'featured', 'lenses', 'draft', 'page', 'belongsTo', 'tools', 'stakeholders', 'photos', 'kind', 'context']);

/**
 * 照片的 src（Astro image() 的影像資料）不走進去：讀它的屬性會讓 Astro 認為原圖被直接使用，build 就多輸出一份 jpg（E-IMG-01 擋下；D-C167）。
 * 文字檢查只需要雙語欄位，影像資料裡沒有字。integrity.ts 的 texts／missingEn 也用這一個。
 */
export const isImageRef = (k: string, x: unknown): boolean => (k === 'src' || k === 'thumb' || k === 'cover') && typeof x === 'object' && x !== null; // thumb：連結小卡片的縮圖（D-C172）；cover：貼文封面（D-C200）

function* biNodes(v: unknown, path = ''): Generator<{ path: string; bi: BiLike }> {
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) yield* biNodes(v[i], `${path}[${i}]`);
  } else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.zh === 'string') yield { path, bi: o as BiLike };
    for (const [k, x] of Object.entries(o)) if (k !== 'zh' && k !== 'en' && !isImageRef(k, x)) yield* biNodes(x, path ? `${path}.${k}` : k);
  }
}

/** 一個雙語欄位缺什麼：[] 都有、['zh'] 中文待補、['en'] 英文缺或待補 */
function lacking(bi: BiLike): Locale[] {
  if (isPendingText(bi.zh)) return ['zh'];
  return isPendingText(bi.en) ? ['en'] : [];
}

export interface PendingInput {
  works: { id: string; data: Record<string, unknown> & { featured?: number; page?: boolean } }[];
  profile: Record<string, unknown>;
  roles?: { id: string; data: Record<string, unknown> & { other?: boolean; type?: string } }[];
  /** 有作品佐證、會顯示的工具 */
  tools?: { id: string; data: { name: BiLike } }[];
  study: Record<string, unknown>;
  /** ui.en 裡還寫「待補」的鍵（pendingUiKeys） */
  uiPending?: string[];
}

export function collectPending(input: PendingInput): PendingItem[] {
  const out: PendingItem[] = [];
  const add = (source: string, path: string, bi: BiLike, pages: string[]) => {
    for (const locale of lacking(bi)) {
      const text = bi.zh ?? '';
      const kind = locale === 'en' && bi.en == null ? 'missing' : 'pending';
      out.push({ source, path, locale, kind, text, pages });
    }
  };

  for (const w of input.works) {
    const file = `src/content/work/${w.id}.md`;
    const featured = w.data.featured !== undefined;
    const caseHere = w.data.page ? [`work/${w.id}`] : [];
    for (const n of biNodes(w.data)) {
      const root = n.path.split(/[.[]/)[0];
      if (HIDDEN_FIELDS.has(root)) continue;
      const pages = [
        ...(featured ? (HOME_FIELDS.has(root) ? ['home'] : []) : INDEX_FIELDS.has(root) ? ['home'] : []),
        ...(root === 'cover' || root === 'short' || root === 'outcome' ? [] : caseHere),
      ];
      if (pages.length) add(file, n.path, n.bi, pages);
    }
  }

  for (const n of biNodes(input.profile)) add('src/data/profile.yaml', n.path, n.bi, ['home']);
  for (const r of input.roles ?? []) {
    // 首頁只印「其他經歷」表（other: true，D-C91）與 Now 列的交換
    const shown = r.data.other || r.data.type === 'exchange';
    for (const n of biNodes(r.data)) {
      if (shown && ['org', 'title', 'term'].includes(n.path)) add('src/data/roles.yaml', `${r.id}.${n.path}`, n.bi, ['home']);
    }
  }
  for (const t of input.tools ?? []) add('src/data/tools.yaml', `${t.id}.name`, t.data.name, ['home']);

  // 大巨蛋的期別名稱、註腳、線段旁的字：只在大巨蛋案例頁（圖 2）
  const study = input.study as { periods?: { id: string; label: BiLike; note?: BiLike }[]; effects?: { period: string; approx?: BiLike }[] };
  for (const p of study.periods ?? []) {
    add('src/data/dome/study.yaml', `periods.${p.id}.label`, p.label, ['work/taipei-dome']);
    if (p.note) add('src/data/dome/study.yaml', `periods.${p.id}.note`, p.note, ['work/taipei-dome']);
  }
  for (const e of study.effects ?? []) if (e.approx) add('src/data/dome/study.yaml', `effects.${e.period}.approx`, e.approx, ['work/taipei-dome']);

  for (const k of input.uiPending ?? []) out.push({ source: 'src/i18n/ui.ts', path: `en.${k}`, locale: 'en', kind: 'pending', text: '', pages: ['*'] });
  return out;
}

/** 一頁（pageId）、一種語言缺的欄位（不含全站共用的介面字串，那些用 sharedPending 另列一次） */
export const pendingFor = (items: PendingItem[], page: string, locale: Locale): PendingItem[] =>
  items.filter((i) => i.locale === locale && i.pages.includes(page));

/** 全站共用的介面字串（src/i18n/ui.ts）還沒定案的項目：不是某一頁的欄位，另列一次 */
export const sharedPending = (items: PendingItem[]): PendingItem[] => items.filter((i) => i.pages.includes('*'));
