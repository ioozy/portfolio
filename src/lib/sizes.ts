/**
 * 元件裡用 JS 畫 SVG 時需要的尺寸（SVG 的 width、height、座標寫在屬性裡，讀不到 CSS 變數）。
 * 數字的唯一來源是 tokens.css；這裡的值由 tests/tokens-sync.test.ts 核對一致（D2）。
 */
/** --key-d：控制項與視角的色點直徑 */
export const KEY_D = 8;
/** --swatch：類型圖樣方塊的邊長（圖樣的座標以 12 為基準，viewBox 不變，只縮放） */
export const SWATCH = 12;
/** 跨視角時兩個色點交疊的 px（AD 5.4；沒有對應的 token） */
export const LENS_OVERLAP = 3;
/** 經歷地層（桌面 SVG）的垂直尺寸 px：地表線區的高度＝--strata-top；一列的高度＝--target。tests/tokens-sync.test.ts 核對 */
export const STRATA = { top: 56, row: 44, step: 10, baseInset: 4 } as const;
