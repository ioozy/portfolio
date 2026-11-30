/**
 * 照片版型展示頁（/dev/photo-layouts）用的假資料：只在 dev 輸出，沒有照片檔（畫佔位框）。
 * 之後她給照片時，照這裡每一種版型的欄位寫進作品檔的 photos；tests/photos.test.ts 核對這份資料符合 photoIssues 的規則。
 * 文字是案例頁版型的示意（取自 AD 的 case-open.html），不是正式內容。
 */
import type { PhotoLayout, StoryPhoto } from './photos.ts';

const base = (layout: PhotoLayout, o: Omit<Partial<StoryPhoto>, 'caption'> & { caption: string }): StoryPhoto => ({
  alt: { zh: '照片位置，授權後放入', en: 'Photo placeholder' },
  credit: '攝影：待補',
  team: false,
  layout,
  ...o,
  caption: { zh: o.caption },
});

export const DEMO: Record<PhotoLayout, StoryPhoto[]> = {
  'cover-script': [
    base('cover-script', { caption: '雨山祭 2025 市集現場（照片待提供）', team: true, title: 'Yushan 2025', titleZone: 'tr', focus: { x: 8, y: 28, w: 34, h: 56 }, date: '待補' }),
    base('cover-script', { caption: '攤位細節（待提供）' }),
    base('cover-script', { caption: '人潮（待提供）' }),
  ],
  'rec-frame': [
    base('rec-frame', { caption: '一番賞活動現場（照片待提供）', team: true, title: 'Lucky draw', titleZone: 'bl', focus: { x: 34, y: 18, w: 32, h: 40 }, timecode: '00:30:25' }),
    base('rec-frame', { caption: '抽獎台（待提供）' }),
    base('rec-frame', { caption: '獎品（待提供）' }),
  ],
  'poster-grid': [
    base('poster-grid', {
      caption: '溫哥華街頭展（照片待提供）', team: true, title: 'Vancouver', titleZone: 'tl', focus: { x: 40, y: 40, w: 44, h: 42 }, date: '2026.07–09', sub: { zh: 'street exhibition · 溫哥華街頭' },
      places: [{ name: { zh: '溫哥華', en: 'Vancouver' }, x: 18, y: 60 }, { name: { zh: '多倫多', en: 'Toronto' }, x: 80, y: 54 }],
    }),
    base('poster-grid', { caption: '多倫多港濱展（照片待提供）', team: true, title: 'Toronto', titleZone: 'bl', focus: { x: 30, y: 16, w: 42, h: 40 }, date: '2026.07–09', sub: { zh: 'harbourfront · 多倫多港濱' } }),
  ],
  scrap: [
    base('scrap', { caption: '104 高中生帳號公開貼文（待提供）', credit: '來源：104 公開帳號', tag: { zh: '高中生帳號' }, rotate: -3 }),
    base('scrap', { caption: '104 高中生帳號公開貼文（待提供）', credit: '來源：104 公開帳號', tag: { zh: '公開貼文' }, rotate: 2.5 }),
    base('scrap', { caption: '104 高中生帳號公開貼文（待提供）', credit: '來源：104 公開帳號', tag: { zh: '校園' }, rotate: -1.5 }),
  ],
  plate: [
    base('plate', { caption: '臺北大巨蛋周邊 180 筆住宅交易的位置，依直線距離與方位繪製；無底圖，位置近似。點＝樣本位置，不代表價格。', credit: '資料：實價登錄（研究團隊整理）　圖：陳竹筠重繪', fig: 1, note: { zh: 'center ≈ 25.04°N 121.56°E · n = 180' } }),
    base('plate', { caption: '期別效果（她重繪後放入）', credit: '圖：陳竹筠重繪', fig: 2, alt: { zh: '期別效果圖', en: 'Period effects' } }),
  ],
  strip: [
    base('strip', { caption: '活動現場照（待提供）', credit: '攝影：待提供' }),
    base('strip', { caption: '活動現場照（待提供）', credit: '攝影：待提供' }),
    base('strip', { caption: '活動現場照（待提供）', credit: '攝影：待提供' }),
  ],
  frame: [base('frame', { caption: '活動現場照（待提供）', credit: '攝影：待提供' })],
};

/** 每種版型的適用說明（展示頁的規格表） */
export const SPEC: Record<PhotoLayout, { use: string; count: string; mobile: string; fields: string }> = {
  'cover-script': { use: '雨山祭：市集的開場大圖', count: '1 張主圖＋0–2 張小圖', mobile: '主圖改 4:5，依 focus 裁切；草寫縮到 44px 仍放在 titleZone；小圖移到主圖下方並排', fields: 'title（英文草寫 ≤ 18 字元）、titleZone（tl／tr／bl／br，避開人臉）、focus（x,y,w,h 百分比）、date' },
  'rec-frame': { use: '雨山祭：一番賞活動的現場片段', count: '1 張主圖＋0–2 張底片條', mobile: '主圖全寬 4:3；取景框的四角與 REC 字縮小；底片條兩張並排在下方', fields: 'timecode（選填，純裝飾）、title（選填）、titleZone' },
  'poster-grid': { use: '加拿大臺灣節：多倫多港濱與溫哥華街頭兩檔展覽', count: '2–6 張，偶數最好（2 張＝並排；4、6 張＝2×N）', mobile: '2 張時一欄直排；4 張以上兩欄，海報標題最小 34px；示意地圖在最上面全寬', fields: 'title（每格自己的草寫標題）、sub（極小副標）、date（選填）、places（name、x、y，示意地圖用，選填）' },
  scrap: { use: '104：高中生帳號的公開貼文', count: '3–8 張', mobile: '兩欄，傾斜角度減半；貼紙只留一個', fields: 'tag（每張一個膠囊標籤，≤ 12 字）、rotate（選填，−4°～4°）' },
  plate: { use: '大巨蛋：她自己重繪的圖（不放論文原圖、係數表）', count: '1–2 張', mobile: '一欄；十字記號留在四角', fields: 'fig（圖號）、note（技術註記，選填）；不加草寫、不套雙色調' },
  strip: { use: '活動現場照：一行左右滑動（D-C167）', count: '2–8 張', mobile: '一張約七成寬，露出下一張的邊', fields: '只有共用欄位；保留原色、白邊加紙膠帶' },
  frame: { use: '活動現場照：單張，外加首頁封面的虛線選取框（D-C167）', count: '1 張', mobile: '全寬', fields: '只有共用欄位；保留原色' },
};
