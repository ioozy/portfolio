/**
 * 網站小圖示（D-C70）：頂列名字旁那顆鈷藍像素星（src/lib/pixels.ts 的 star，7×7）。純函式，輸出 SVG 字串；
 * npm run icons（scripts/icons.ts）用它寫出 public/favicon.svg，並用 resvg 算出 favicon.ico（32×32）與 apple-touch-icon.png（180×180）。
 *   - 分頁圖示：透明底，7×7 的星放在 8×8 的格子裡（四周各留半格）：16px 時一格剛好 2px、32px 時 4px，像素邊緣不糊。
 *   - 主畫面圖示（iOS）：不能透明（透明會變黑底），用紙色（--paper）底，星約佔三分之二（一格 16px，四周留 34px）。
 * 顏色取 tokens.css 的值（resvg 不吃 CSS 變數；tests/answers.test.ts 核對）。
 */
import { BITMAPS, runs } from './pixels.ts';

/** tokens.css 的 --ui、--paper */
export const FAVICON_COLORS = { ui: '#375FB2', paper: '#FFFFFF' } as const;

const star = () => runs('star').map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="1"/>`).join('');
const N = BITMAPS.star.length; // 7

/** 分頁圖示：透明底，viewBox 8×8（星偏移半格） */
export function faviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 -0.5 ${N + 1} ${N + 1}" shape-rendering="crispEdges"><g fill="${FAVICON_COLORS.ui}">${star()}</g></svg>\n`;
}

/** 主畫面圖示：180×180，紙色底，一格 16px、四周 34px */
export function touchIconSvg(): string {
  const cell = 16;
  const pad = (180 - N * cell) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180" shape-rendering="crispEdges"><rect width="180" height="180" fill="${FAVICON_COLORS.paper}"/><g fill="${FAVICON_COLORS.ui}" transform="translate(${pad} ${pad}) scale(${cell})">${star()}</g></svg>\n`;
}
