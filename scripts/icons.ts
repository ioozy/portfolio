/**
 * npm run icons：產生網站小圖示（D-C70；src/lib/favicon.ts）。在本機執行，產出的檔案 commit 進 repo；網站的 build 不依賴 resvg（同 og）。
 *   public/favicon.svg          分頁圖示（新瀏覽器用這個）
 *   public/favicon.ico          32×32（不支援 SVG 圖示的瀏覽器、直接要 /favicon.ico 的程式）：ICO 裡包一張 PNG
 *   public/apple-touch-icon.png 180×180，iOS 加到主畫面
 */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { faviconSvg, touchIconSvg } from '../src/lib/favicon.ts';

const png = (svg: string, size: number) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

/** ICO 檔：6 bytes 檔頭＋16 bytes 目錄＋PNG 本體（Vista 以後的格式，瀏覽器都讀得懂） */
function ico(pngData: Buffer, size: number): Buffer {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0); // reserved
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(1, 4); // 一張
  const dir = Buffer.alloc(16);
  dir.writeUInt8(size, 0);
  dir.writeUInt8(size, 1);
  dir.writeUInt8(0, 2); // 不用調色盤
  dir.writeUInt8(0, 3);
  dir.writeUInt16LE(1, 4); // color planes
  dir.writeUInt16LE(32, 6); // bits per pixel
  dir.writeUInt32LE(pngData.length, 8);
  dir.writeUInt32LE(6 + 16, 12);
  return Buffer.concat([head, dir, pngData]);
}

writeFileSync('public/favicon.svg', faviconSvg());
writeFileSync('public/favicon.ico', ico(png(faviconSvg(), 32), 32));
writeFileSync('public/apple-touch-icon.png', png(touchIconSvg(), 180));
console.log('icons：public/favicon.svg、favicon.ico、apple-touch-icon.png');
