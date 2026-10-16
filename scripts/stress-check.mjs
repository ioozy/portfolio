/**
 * 壓力測試的版面檢查（M10、spec §10、Q-24）。不在 npm run verify 裡：需要瀏覽器，專案不為它多加依賴（M7）。
 * 先照 scripts/stress.ts 的說明 build 出 .stress/dist-max、.stress/dist-min，再執行：
 *   PW=/path/to/node_modules/playwright node scripts/stress-check.mjs
 * 對最長、最短兩組內容，在 320／375／768／1440 四個寬度逐頁檢查：
 *   1. 沒有水平捲動（documentElement.scrollWidth ≤ 視窗寬）；
 *   2. 標題、清單、段落沒有「最後一行只有一個字」的單字孤行（N7）；
 *   3. 截圖寫到 .stress/shots/。
 * 手機頂列（F-1，AD 60 第 1 點、UX 複審條件 3）：在 320／339／359／360／375／767（MASTHEAD_WIDTHS），中英首頁各一：
 *   4. 頂列高 48px、頂列那一行沒有溢出；
 *   5. 開選單：語言切換連結在 320×568 的視窗裡不用捲動就看得到；
 *   6. 點選單的「作品」後，h2 完整落在頂列下方（上緣 ≥ 頂列下緣、下緣在視窗內），選單關上。
 * 有任何一項不過就 exit 1。寬度清單來自 src/lib/limits.ts 的 STRESS_WIDTHS、MASTHEAD_WIDTHS。
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { STRESS_WIDTHS, MASTHEAD_WIDTHS } from '../src/lib/limits.ts';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW ?? 'playwright');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
const serve = (root) =>
  new Promise((resolve) => {
    const s = createServer((req, res) => {
      let p = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
      res.end(readFileSync(p));
    }).listen(0, () => resolve(s));
  });

/** 在頁面裡執行：回傳最後一行只有一個字的元素 */
const orphans = () => {
  const out = [];
  for (const el of document.querySelectorAll('h1,h2,h3,li,dd,p,.headline')) {
    if (el.closest('.vh') || getComputedStyle(el).writingMode.startsWith('vertical')) continue; // 直排（桌面中文題詞）的「行」是欄，另外看
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    // 同一行＝字框的垂直範圍重疊超過較矮者的一半。不用字框上緣分行：同一行裡不同字級（封面導讀的 17px 數字、13px 單位、22px 角色）的字，
    // 上緣本來就不同，用 round(top/4) 分桶會在進位邊界把單位的單字當成另一行（真字型換掉字框度量後才出現）
    const lines = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement.closest('.vh,[hidden],script,style')) continue;
      const r = document.createRange();
      for (let i = 0; i < n.length; i++) {
        if (!n.data[i].trim()) continue;
        r.setStart(n, i); r.setEnd(n, i + 1);
        const b = r.getClientRects()[0];
        if (!b || !b.width) continue;
        const line = lines.find((l) => Math.min(l.bottom, b.bottom) - Math.max(l.top, b.top) >= 0.5 * Math.min(l.bottom - l.top, b.height));
        if (line) { line.n++; line.top = Math.min(line.top, b.top); line.bottom = Math.max(line.bottom, b.bottom); }
        else lines.push({ top: b.top, bottom: b.bottom, n: 1 });
      }
    }
    lines.sort((a, b) => a.top - b.top);
    if (lines.length > 1 && lines.at(-1).n === 1) out.push(`${el.tagName.toLowerCase()}.${el.className}「${el.textContent.trim().slice(0, 24)}」`);
  }
  return out;
};

mkdirSync('.stress/shots', { recursive: true });
const browser = await chromium.launch();
let bad = 0;
for (const mode of ['max', 'min']) {
  const dir = `.stress/dist-${mode}`;
  if (!existsSync(dir)) { console.error(`找不到 ${dir}；先照 scripts/stress.ts 的說明 build`); process.exit(2); }
  const server = await serve(dir);
  const base = `http://localhost:${server.address().port}`;
  const paths = ['/', '/en/', ...[1, 2, 3, 4, 5].flatMap((n) => [`/work/${mode}-${n}/`, `/en/work/${mode}-${n}/`])];
  for (const w of STRESS_WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    for (const path of paths) {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const lone = await page.evaluate(orphans);
      const tag = `${mode} ${w}px ${path}`;
      if (wide > 0) { bad++; console.error(`水平捲動 +${wide}px：${tag}`); }
      for (const o of lone) { bad++; console.error(`單字孤行：${tag} ${o}`); }
      if (path === '/' || path.includes('-1/')) await page.screenshot({ path: `.stress/shots/${mode}-${w}-${path.replace(/\W+/g, '_')}.png`, fullPage: true });
    }
    await page.close();
  }
  for (const w of MASTHEAD_WIDTHS) {
    for (const path of ['/', '/en/']) {
      const page = await browser.newPage({ viewport: { width: w, height: 568 } });
      await page.goto(base + path, { waitUntil: 'networkidle' });
      const tag = `${mode} 頂列 ${w}px ${path}`;
      const bar = await page.evaluate(() => {
        const h = document.querySelector('.masthead').getBoundingClientRect();
        const row = document.querySelector('.masthead-row');
        return { h: Math.round(h.height * 100) / 100, over: row.scrollWidth - row.clientWidth, page: document.documentElement.scrollWidth - innerWidth };
      });
      if (Math.abs(bar.h - 48) > 0.01) { bad++; console.error(`頂列高 ${bar.h}px ≠ 48px：${tag}`); }
      if (bar.over > 0 || bar.page > 0) { bad++; console.error(`頂列溢出 +${Math.max(bar.over, bar.page)}px：${tag}`); }
      await page.click('.menu-toggle');
      const lang = await page.evaluate(() => {
        const r = document.querySelector('.site-menu .menu-lang a').getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, h: r.height };
      });
      if (lang.top < 0 || lang.bottom > 568) { bad++; console.error(`選單裡的語言切換在視窗外（${lang.top}～${lang.bottom}）：${tag}`); }
      if (lang.h < 44) { bad++; console.error(`選單裡的語言切換高 ${lang.h}px < 44：${tag}`); }
      await page.click('.site-menu .menu-sections a[href$="#work"]');
      await page.waitForFunction(() => !document.querySelector('.site-menu').matches(':popover-open'));
      await page.waitForTimeout(700); // 等捲動停下來
      const land = await page.evaluate(() => {
        const h2 = document.querySelector('#work-h').getBoundingClientRect();
        return { top: h2.top, bottom: h2.bottom, bar: document.querySelector('.masthead').getBoundingClientRect().bottom, scrollY };
      });
      if (land.top < land.bar - 0.01 || land.bottom > 568) { bad++; console.error(`點「作品」後 h2 沒有完整落在頂列下方（h2 ${land.top.toFixed(1)}～${land.bottom.toFixed(1)}，頂列下緣 ${land.bar}）：${tag}`); }
      if (mode === 'max' && path === '/') await page.screenshot({ path: `.stress/shots/masthead-${w}-${path.replace(/\W+/g, '_')}.png` });
      await page.close();
    }
  }
  server.close();
}
await browser.close();
console.log(bad ? `${bad} 項問題` : `通過：${STRESS_WIDTHS.join('／')}px，最長與最短兩組內容，沒有水平捲動與單字孤行；手機頂列 ${MASTHEAD_WIDTHS.join('／')}px 中英都是 48px、不溢出，點「作品」後 h2 在頂列下方`);
process.exit(bad ? 1 : 0);
