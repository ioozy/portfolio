/**
 * 照片故事（案例頁頁首與正文之間；委託人 2026-10-19，D-C24、D-C25；AD 的 case-open.html ③④⑤）。純函式，不依賴 Astro；schema、元件、測試、integrity 共用。
 *
 * 五種版型（layout）：每種有自己適用的作品、張數、多出來的欄位（對照表見 docs/maintenance.md 與 /dev/photo-layouts）：
 *   cover-script  雨山祭市集開場：1 張主圖＋0–2 張小圖；title（英文草寫）、titleZone、focus、date
 *   rec-frame     雨山祭一番賞：1 張主圖＋0–2 張底片條；timecode（選填）、title（選填）、titleZone
 *   poster-grid   加拿大兩檔展覽：2–6 張；title、sub、date（選填）；places（示意地圖，選填）
 *   scrap         104 公開貼文：3–8 張；tag、rotate（−4°–4°）
 *   plate         大巨蛋她自己重繪的圖：1–2 張；fig、note；不加草寫、不套調色（重繪圖不是照片）
 *   strip         活動現場照（D-C167）：2–8 張排成一行、左右滑動；白邊照片＋紙膠帶（同首頁手機版封面的拍立得），保留原色
 *   frame         活動現場照（D-C167）：1 張，外面是首頁封面那種虛線選取框與 8 個控制點，保留原色
 * cover-script 到 scrap 套藍色雙色調（D-C24）；strip、frame 不套色（委託人 2026-11-30：「請勿套太多藍色濾鏡，頂多加上匡」）。
 * strip、frame 放在頁尾（作品頁的證據下方、專案頁的連結下方，前往下一件的上方；END_LAYOUTS），其餘在頁首與正文之間。KPMG 有一張 frame（D-C186）。
 * photos 是空陣列時，整區完全不輸出（PhotoStory.astro）。
 */

export const LAYOUTS = ['cover-script', 'rec-frame', 'poster-grid', 'scrap', 'plate', 'strip', 'frame'] as const;
export type PhotoLayout = (typeof LAYOUTS)[number];
/** 放在頁尾的版型（D-C167）：原色的活動現場照，不在頁首搶走正文 */
export const END_LAYOUTS: readonly PhotoLayout[] = ['strip', 'frame'];
export const ZONES = ['tl', 'tr', 'bl', 'br'] as const;
export type Zone = (typeof ZONES)[number];

/** 每種版型的張數（同一個作品裡，同一種版型的照片算一組） */
export const COUNTS: Record<PhotoLayout, { min: number; max: number }> = {
  'cover-script': { min: 1, max: 3 },
  'rec-frame': { min: 1, max: 3 },
  'poster-grid': { min: 2, max: 6 },
  scrap: { min: 3, max: 8 },
  plate: { min: 1, max: 2 },
  strip: { min: 2, max: 8 },
  frame: { min: 1, max: 1 },
};

/**
 * 每種版型多出來的欄位：required＝一定要寫；allowed＝可以寫；其餘一律不准寫（例如 plate 不加草寫）。
 * mainOnly＝required 只要求這一組的第一張（主圖；小圖、底片條不需要大標與主體框）。
 */
export const FIELDS: Record<PhotoLayout, { required: string[]; allowed: string[]; mainOnly?: boolean }> = {
  'cover-script': { required: ['title', 'titleZone', 'focus'], allowed: ['title', 'titleZone', 'focus', 'date'], mainOnly: true },
  'rec-frame': { required: [], allowed: ['title', 'titleZone', 'timecode', 'focus'] },
  'poster-grid': { required: ['title'], allowed: ['title', 'titleZone', 'date', 'sub', 'places', 'focus'] },
  scrap: { required: ['tag'], allowed: ['tag', 'rotate'] },
  plate: { required: ['fig'], allowed: ['fig', 'note'] },
  strip: { required: [], allowed: [] }, // 只有共用欄位：圖說與署名寫在白邊下
  frame: { required: [], allowed: [] },
};
/** 版型專屬欄位的全集（共用欄位 src、alt、caption、credit、team、layout 不在這裡） */
export const EXTRA_FIELDS = ['title', 'titleZone', 'focus', 'date', 'timecode', 'sub', 'places', 'tag', 'rotate', 'fig', 'note'] as const;

/** 草寫大標可以放的四個角（百分比外框；寬約半張、高約四分之一）。focus（主體：人臉）與它重疊就不行 */
export const ZONE_BOX: Record<Zone, Box> = {
  tl: { x: 3, y: 8, w: 46, h: 28 },
  tr: { x: 51, y: 10, w: 46, h: 28 },
  bl: { x: 3, y: 62, w: 46, h: 28 },
  br: { x: 51, y: 62, w: 46, h: 28 },
};

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const titleOverlapsFocus = (zone: Zone, focus: Box): boolean => overlaps(ZONE_BOX[zone], focus);

/** 資料裡一張照片（schema 解析後）；src 在開發用的版型展示頁沒有（畫佔位框） */
export interface StoryPhoto {
  src?: { src: string; width: number; height: number; format: string };
  alt: { zh: string; en?: string };
  caption?: { zh: string; en?: string };
  credit?: string;
  byMe?: boolean;
  team: boolean;
  layout: PhotoLayout;
  title?: string;
  titleZone?: Zone;
  focus?: Box;
  date?: string;
  timecode?: string;
  sub?: { zh: string; en?: string };
  places?: { name: { zh: string; en?: string }; x: number; y: number }[];
  tag?: { zh: string; en?: string };
  rotate?: number;
  fig?: number;
  note?: { zh: string; en?: string };
}

/** 依版型分組，順序照第一次出現 */
export function groupByLayout(photos: StoryPhoto[]): { layout: PhotoLayout; photos: StoryPhoto[] }[] {
  const out: { layout: PhotoLayout; photos: StoryPhoto[] }[] = [];
  for (const p of photos) {
    const g = out.find((x) => x.layout === p.layout);
    if (g) g.photos.push(p);
    else out.push({ layout: p.layout, photos: [p] });
  }
  return out;
}

/**
 * 一個作品的 photos 的跨欄位規則（schema 的 superRefine 與測試共用）。回傳問題清單（path 相對於 photos 陣列）。
 *   - 每種版型的張數在範圍內；版型專屬欄位：required 都有、不在 allowed 的一律不准寫
 *   - 有草寫大標時要有 titleZone；有 focus 時，大標的角落不能壓到主體
 *   - rotate −4°–4°（schema 也擋）
 */
export function photoIssues(photos: StoryPhoto[]): { path: (string | number)[]; message: string }[] {
  const out: { path: (string | number)[]; message: string }[] = [];
  const seen = new Map<PhotoLayout, number>();
  photos.forEach((p, i) => {
    const rule = FIELDS[p.layout];
    const nth = seen.get(p.layout) ?? 0;
    seen.set(p.layout, nth + 1);
    for (const f of rule.required) if ((!rule.mainOnly || nth === 0) && p[f as keyof StoryPhoto] === undefined) out.push({ path: [i, f], message: `layout ${p.layout} 一定要寫 ${f}` });
    for (const f of EXTRA_FIELDS) if (p[f] !== undefined && !rule.allowed.includes(f)) out.push({ path: [i, f], message: `layout ${p.layout} 不使用 ${f}${p.layout === 'plate' ? '（重繪圖不加草寫、不套調色）' : ''}` });
    if (p.title && !p.titleZone && p.layout !== 'plate') out.push({ path: [i, 'titleZone'], message: '有草寫大標（title）就要指定 titleZone（tl／tr／bl／br，避開主體）' });
    if (p.titleZone && p.focus && titleOverlapsFocus(p.titleZone, p.focus)) out.push({ path: [i, 'titleZone'], message: `草寫大標放在 ${p.titleZone} 會壓到主體（focus）；換一個角落（草寫只放在不壓人臉的地方）` });
  });
  for (const g of groupByLayout(photos)) {
    const { min, max } = COUNTS[g.layout];
    if (g.photos.length < min || g.photos.length > max) out.push({ path: [photos.indexOf(g.photos[0])], message: `layout ${g.layout} 要 ${min}–${max} 張，目前 ${g.photos.length} 張` });
  }
  return out;
}

/**
 * 照片上的手繪筆畫（每張最多三筆，放在照片的空白處：避開草寫大標的角落與主體）。位置是固定的候選點，依序挑第一批不壓到的；
 * 同一張照片永遠畫一樣的東西（不隨機，build 可重現）。kind：dw 白色閃光星、dy 黃色閃光星、dwl 白色描線、dpk 粉色波浪線。
 */
export type DoodleKind = 'dw' | 'dy' | 'dwl' | 'dpk';
const CANDIDATES: { x: number; y: number; kind: DoodleKind }[] = [
  { x: 84, y: 20, kind: 'dw' }, { x: 12, y: 76, kind: 'dy' }, { x: 66, y: 82, kind: 'dpk' }, { x: 90, y: 34, kind: 'dy' }, { x: 16, y: 24, kind: 'dwl' }, { x: 40, y: 50, kind: 'dw' },
  { x: 90, y: 74, kind: 'dw' }, { x: 8, y: 46, kind: 'dy' },
];
export function doodles(zone?: Zone, focus?: Box): { x: number; y: number; kind: DoodleKind }[] {
  const out: { x: number; y: number; kind: DoodleKind }[] = [];
  for (const c of CANDIDATES) {
    if (out.length === 3) break;
    const dot: Box = { x: c.x - 6, y: c.y - 6, w: 12, h: 12 };
    if (zone && overlaps(dot, ZONE_BOX[zone])) continue;
    if (focus && overlaps(dot, focus)) continue;
    out.push(c);
  }
  return out;
}
