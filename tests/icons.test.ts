// 網站小圖示（D-C70）與 sitemap、robots（TS 3.6）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faviconSvg, FAVICON_COLORS } from '../src/lib/favicon.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const token = (name: string) => read('src/styles/tokens.css').match(new RegExp(`--${name}:\\s*([^;]+);`))![1].trim();
/** PNG 的寬高（IHDR） */
const pngSize = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)];

test('小圖示的顏色＝tokens.css 的 --ui（星）與 --paper（主畫面圖示的底）', () => {
  assert.equal(FAVICON_COLORS.ui.toLowerCase(), token('ui').toLowerCase());
  assert.equal(FAVICON_COLORS.paper.toLowerCase(), token('paper').toLowerCase());
});

test('public 裡的小圖示是最新的（改了星星或顏色要重跑 npm run icons）', () => {
  assert.equal(read('public/favicon.svg'), faviconSvg());
  const ico = readFileSync('public/favicon.ico');
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)], [0, 1, 1], 'ICO 檔頭：一張圖示');
  assert.deepEqual(pngSize(ico.subarray(ico.readUInt32LE(18))), [32, 32], 'ICO 裡是 32×32 的 PNG');
  assert.deepEqual(pngSize(readFileSync('public/apple-touch-icon.png')), [180, 180]);
});

test('每頁的 <head> 都連到三個小圖示', () => {
  const head = read('src/components/Head.astro');
  assert.match(head, /<link rel="icon" href="\/favicon\.ico" sizes="32x32" \/>/);
  assert.match(head, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml" \/>/);
  assert.match(head, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png" \/>/);
});

test('sitemap 列中英首頁與每件有案例頁的作品，附中、英、x-default（英文）三個 alternate；robots 允許全部並寫出 sitemap', () => {
  const sm = read('src/pages/sitemap.xml.ts');
  // D-C107、D-C124、D-C132：首頁、關於、製作說明、每件有案例頁的作品與底下的專案頁（D-C164 起每頁另帶內容檔，用來算 lastmod）
  for (const path of [`path: '/'`, `path: '/about/'`, `path: '/build-log/'`, 'path: `/work/${w.id}/`', 'path: `/work/${w.id}/${p.id}/`']) assert.ok(sm.includes(path), path);
  assert.match(sm, /works\.filter\(\(w\) => w\.data\.page\)/);
  assert.match(sm, /hreflang="x-default" href="\$\{abs\('en', p\)\}"/, 'x-default＝英文（同 Head.astro）');
  const robots = read('src/pages/robots.txt.ts');
  assert.match(robots, /User-agent: \*\\nAllow: \/\\n\\nSitemap: \$\{new URL\('\/sitemap\.xml', site\)\.href\}/);
});
