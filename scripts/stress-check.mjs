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
 * 資料圖與故事線（要先跑 npm run build 產生 dist/；最長內容的項目另外用 .stress/dist-max）：
 *   7. 首屏（375×667、360×640，中英）看得到至少 2 列封面導讀（N-4）；
 *   8. 經歷地層（768／1024／1440）：每層一列、列高 44px、列的位置和 SVG 的列對齊；標籤不溢出；尺規的滑塊中心＝游標線；
 *      鍵盤 ←→ 每次一個月、讀數＝aria-valuetext；60 個月的讀數都不是空的；<768 是清單（有迷你時間條與 1px 預設月份線）；
 *   9.（文氏圖與視角篩選隨 D-C29 拿掉，這一項已刪）
 *  10. 精簡作品卡（D-C28）：資料列只有「我的角色」、閱讀順序 發現句 → 圖 → 資料列、只有大巨蛋有圖；作品與資料夾分兩組（D-C29）；
 *  11. 圖 2：時期線段全是水平線、標籤彼此不重疊、不出界；
 *  12. 實務頁（最長內容）手機上「我做的部分」在兩屏內、主圖不是 h2（N-8）；研究頁規格列的角色放在第一屏（N-1）。
 * 有任何一項不過就 exit 1。寬度清單來自 src/lib/limits.ts 的 STRESS_WIDTHS、MASTHEAD_WIDTHS。
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { STRESS_WIDTHS, MASTHEAD_WIDTHS } from '../src/lib/limits.ts';
import { STRATA } from '../src/lib/sizes.ts';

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

/* ───────── 資料圖與故事線（真實的 dist/） ───────── */
const fail = (msg) => { bad++; console.error(msg); };
if (existsSync('dist')) {
  const server = await serve('dist');
  const base = `http://localhost:${server.address().port}`;
  const open = async (path, w, h, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'networkidle' });
    return { page, close: () => ctx.close() };
  };

  // 7. 首屏至少 2 列封面導讀（N-4）
  for (const [w, h] of [[375, 667], [360, 640]]) for (const path of ['/', '/en/']) {
    const { page, close } = await open(path, w, h);
    const rows = await page.evaluate(() => [...document.querySelectorAll('.leads li')].map((li) => li.getBoundingClientRect().bottom));
    const seen = rows.filter((b) => b <= h).length;
    if (seen < 2) fail(`首屏只看得到 ${seen} 列封面導讀（要 ≥2；各列下緣 ${rows.map(Math.round)}）：${w}×${h} ${path}`);
    const now = await page.evaluate(() => { const d = document.querySelector('.now'); return d && [...d.querySelectorAll(':scope > div')].map((r) => { const t = r.querySelector('dt').getBoundingClientRect(), v = r.querySelector('dd').getBoundingClientRect(); return { sameRow: Math.abs(t.top - v.top) < 6, dtRight: t.right, ddLeft: v.left }; }); });
    if (!now || now.some((r) => !r.sameRow)) fail(`Now 表在手機不是兩欄（欄名與值不在同一列）：${w}×${h} ${path}`);
    if (now && new Set(now.map((r) => Math.round(r.ddLeft))).size !== 1) fail(`Now 表的值沒有靠同一條左緣：${w}×${h} ${path}`);
    await close();
  }

  // 8. 經歷地層
  for (const w of [768, 1024, 1440]) for (const path of ['/', '/en/']) {
    const { page, close } = await open(path, w, 900);
    const tag = `地層 ${w}px ${path}`;
    const g = await page.evaluate((STRATA) => {
      const plot = document.querySelector('.plot').getBoundingClientRect();
      const svg = document.querySelector('.strata-svg').getBoundingClientRect();
      const lis = [...document.querySelectorAll('.layers li')];
      return {
        display: getComputedStyle(document.querySelector('.plot')).display,
        rows: lis.map((li) => { const r = li.getBoundingClientRect(); return { top: r.top - svg.top, h: r.height, overW: li.scrollWidth - li.clientWidth, overH: li.scrollHeight - li.clientHeight }; }),
        svgH: svg.height, plotW: plot.width, bars: [...document.querySelectorAll('.strata-svg .bar')].map((b) => ({ y: +b.getAttribute('y'), h: +b.getAttribute('height') })),
        mini: [...document.querySelectorAll('.mini')].filter((m) => getComputedStyle(m).display !== 'none').length,
        page: document.documentElement.scrollWidth - innerWidth, STRATA,
      };
    }, STRATA);
    if (g.display === 'none') { fail(`桌面沒有地層圖：${tag}`); await close(); continue; }
    g.rows.forEach((r, i) => {
      if (Math.abs(r.h - STRATA.row) > 0.5) fail(`第 ${i + 1} 層列高 ${r.h}px ≠ ${STRATA.row}px：${tag}`);
      if (Math.abs(r.top - (STRATA.top + i * STRATA.row)) > 0.5) fail(`第 ${i + 1} 層和 SVG 的列沒對齊（左欄 ${r.top.toFixed(1)}px，SVG ${STRATA.top + i * STRATA.row}px）：${tag}`);
      if (r.overW > 1 || r.overH > 1) fail(`第 ${i + 1} 層的標籤溢出（+${r.overW}×${r.overH}px）：${tag}`);
    });
    g.bars.forEach((b) => { const row = Math.floor((b.y - STRATA.top) / STRATA.row); if (b.y < STRATA.top + row * STRATA.row || b.y + b.h > STRATA.top + (row + 1) * STRATA.row) fail(`色帶跑出自己的那一列：${tag}`); });
    if (g.mini) fail(`桌面不該顯示迷你時間條：${tag}`);
    if (g.page > 0) fail(`水平捲動 +${g.page}px：${tag}`);
    // 滑塊中心＝游標線；鍵盤 ←→ 每次一個月；讀數＝aria-valuetext
    const slider = page.locator('input.slider');
    if (!(await slider.isVisible())) { fail(`尺規沒有出現（JS 啟用後應顯示）：${tag}`); await close(); continue; }
    for (const v of [0, 30, 45, 59]) {
      const off = await page.evaluate((v) => {
        const i = document.querySelector('input.slider');
        i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true }));
        const r = i.getBoundingClientRect(), svg = document.querySelector('.strata-svg').getBoundingClientRect();
        const thumb = r.left + 22 + (r.width - 44) * (v / 59);
        const line = document.querySelector('.cursor line');
        const x = svg.left + (parseFloat(line.getAttribute('x1')) / 100) * svg.width;
        return { diff: thumb - x, text: document.querySelector('[data-readout]').textContent, vt: i.getAttribute('aria-valuetext') };
      }, v);
      if (Math.abs(off.diff) > 1) fail(`尺規的滑塊中心和游標線差 ${off.diff.toFixed(1)}px（月份 ${v}）：${tag}`);
      if (!off.text || off.text !== off.vt || /undefined|NaN/.test(off.text)) fail(`讀數「${off.text}」≠ aria-valuetext「${off.vt}」（月份 ${v}）：${tag}`);
    }
    await slider.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    if ((await slider.inputValue()) !== '2') fail(`鍵盤 → 兩次後月份應為 2：${tag}`);
    await page.keyboard.press('ArrowLeft');
    if ((await slider.inputValue()) !== '1') fail(`鍵盤 ← 一次後月份應為 1：${tag}`);
    const all = await page.evaluate(() => JSON.parse(document.querySelector('[data-strata]').dataset.strata).i.length);
    if (all !== 60) fail(`讀數不是 60 個月：${tag}`);
    await close();
  }
  for (const w of [320, 375]) {
    const { page, close } = await open('/', w, 800);
    const m = await page.evaluate(() => ({
      plot: getComputedStyle(document.querySelector('.plot')).display,
      mini: [...document.querySelectorAll('.layers .mini')].map((s) => getComputedStyle(s).display !== 'none' && s.getBoundingClientRect().width > 100),
      now: [...document.querySelectorAll('.mini-now')].map((l) => { const s = l.closest('svg').getBoundingClientRect(); return (parseFloat(l.getAttribute('x1')) / 100) * s.width; }),
      page: document.documentElement.scrollWidth - innerWidth,
    }));
    if (m.plot !== 'none') fail(`手機不該顯示地層圖：${w}px`);
    if (!m.mini.length || !m.mini.every(Boolean)) fail(`手機每列都要有迷你時間條：${w}px`);
    if (new Set(m.now.map((x) => Math.round(x))).size !== 1) fail(`迷你時間條的預設月份線不在同一個位置：${w}px`);
    if (m.page > 0) fail(`水平捲動 +${m.page}px：地層 ${w}px`);
    await close();
  }

  // 9.（文氏圖與視角篩選隨 D-C29 拿掉）
  // 10. 精簡作品卡（D-C28）：只有一行「我的角色」；閱讀順序 發現句 → 圖（只有大巨蛋）→ 資料列；作品分兩組（D-C29）
  for (const w of [375, 1440]) {
    const { page, close } = await open('/', w, 900);
    const r = await page.evaluate(() => ({
      groups: [...document.querySelectorAll('#work .grp-h')].map((h) => h.textContent.trim()),
      cards: [...document.querySelectorAll('[data-work-card]')].map((c) => ({
        rows: c.querySelectorAll('.meta > div').length,
        order: [...c.querySelectorAll('.card-head, .card-figure, .card-data')].map((e) => e.className.replace('card-', '')),
        fig: !!c.querySelector('.card-figure'),
      })),
      folderGroups: [...document.querySelectorAll('.folders-win .group')].map((g) => g.querySelectorAll('li').length),
    }));
    if (r.groups.length !== 2) fail(`作品應分兩組（不動產分析、溝通與企劃）：${r.groups}`);
    if (r.folderGroups.join() !== '2,3') fail(`資料夾分組應為 2＋3：${r.folderGroups}`);
    r.cards.forEach((c, i) => {
      if (c.rows > 1) fail(`卡片 ${i + 1} 的資料列是 ${c.rows} 行，應只有「我的角色」（D-C28；大標退到角色時這一行不印）：${w}px`);
      if (c.order.join() !== (c.fig ? 'head,figure,data' : 'head,data')) fail(`卡片 ${i + 1} 的閱讀順序不對：${c.order}`);
    });
    if (r.cards.filter((c) => c.fig).length !== 1) fail(`首頁只保留大巨蛋點圖（D-C28）：${r.cards.filter((c) => c.fig).length} 張卡有圖`);
    await close();
  }

  // 11. 圖 2：水平線、標籤不重疊、不出界
  for (const w of [375, 768, 1440]) for (const path of ['/work/taipei-dome/', '/en/work/taipei-dome/']) {
    const { page, close } = await open(path, w, 900);
    const f = await page.evaluate(() => {
      const fig = document.querySelector('.effects'); if (!fig) return null;
      const svg = fig.querySelector('svg').getBoundingClientRect();
      const lines = [...fig.querySelectorAll('.segs line')].map((l) => [l.getAttribute('y1'), l.getAttribute('y2')]);
      const texts = [...fig.querySelectorAll('svg text')].map((t) => { const r = t.getBoundingClientRect(); return { s: t.textContent, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
      return { svg: { l: svg.left, r: svg.right, t: svg.top, b: svg.bottom }, lines, texts, page: document.documentElement.scrollWidth - innerWidth };
    });
    const tag = `圖 2 ${w}px ${path}`;
    if (!f) { fail(`找不到圖 2：${tag}`); await close(); continue; }
    if (f.lines.length !== 3 || f.lines.some(([a, b]) => a !== b)) fail(`圖 2 的時期線段要剛好 3 條、全是水平線：${JSON.stringify(f.lines)}：${tag}`);
    f.texts.forEach((t) => { if (t.l < f.svg.l - 60 || t.r > f.svg.r + 12 || t.t < f.svg.t - 4 || t.b > f.svg.b + 4) fail(`圖 2 的字出界「${t.s}」：${tag}`); });
    for (let i = 0; i < f.texts.length; i++) for (let j = i + 1; j < f.texts.length; j++) {
      const a = f.texts[i], b = f.texts[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 1 && oy > 2) fail(`圖 2 的字互相重疊「${a.s}」「${b.s}」：${tag}`);
    }
    if (f.page > 0) fail(`水平捲動 +${f.page}px：${tag}`);
    await close();
  }

  // 12-a. 研究頁規格列的角色在第一屏（N-1）
  for (const [w, h] of [[1440, 900], [375, 667], [320, 568]]) {
    const { page, close } = await open('/work/taipei-dome/', w, h);
    const r = await page.evaluate(() => { const dd = document.querySelector('.spec .role dd').getBoundingClientRect(); return { bottom: dd.bottom, lines: Math.round(dd.height / parseFloat(getComputedStyle(document.querySelector('.spec .role dd')).lineHeight)) }; });
    if (r.bottom > h) fail(`研究頁規格列的角色沒有落在第一屏（下緣 ${Math.round(r.bottom)}px > ${h}px）：${w}×${h}`);
    await close();
  }
  server.close();
} else {
  console.log('（沒有 dist/，略過資料圖與故事線的檢查；先跑 npm run build）');
}

/* ───────── 12-b. 實務頁（最長內容）手機上「我做的部分」在兩屏內；主圖不當 h2（N-8） ─────────
 * 兩屏＝2 × 667（AD 96 的量法）。最長內容是「每個欄位都到上限」（角色 24 字、團隊 20 字……），比真實內容長得多：
 * 375×667（spec 的手機寬度）要通過；320／360 只印出數字，不擋（AD 用真實的 KPMG 內容量到 320 寬結束於 y906）。 */
if (existsSync('.stress/dist-max')) {
  const server = await serve('.stress/dist-max');
  const base = `http://localhost:${server.address().port}`;
  for (const [w, h, enforce] of [[375, 667, true], [360, 640, false], [320, 568, false]]) for (const path of ['/work/max-4/', '/work/max-5/', '/en/work/max-4/']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => {
      const sec = [...document.querySelectorAll('section.part')].find((p) => p.querySelector('ul.plain') && p.querySelector('.label'));
      return {
        bottom: sec ? sec.getBoundingClientRect().bottom + scrollY : -1,
        figH2: [...document.querySelectorAll('h2')].some((h) => h.nextElementSibling?.tagName === 'FIGURE' || h.closest('.part')?.querySelector(':scope > figure')),
        figcap: !document.querySelector('.plate-main') || !!document.querySelector('.plate-main figcaption'),
      };
    });
    const tag = `實務頁 ${w}×${h} ${path}`;
    if (r.bottom < 0) fail(`找不到「我做的部分」：${tag}`);
    else if (r.bottom > 2 * 667) (enforce ? fail : console.log)(`${enforce ? '' : '（提示）'}手機上「我做的部分」結束在 ${Math.round(r.bottom)}px，超過兩屏（${2 * 667}px，最長內容）：${tag}`);
    if (r.figH2) fail(`主圖不該有 h2（N-8）：${tag}`);
    if (!r.figcap) fail(`主圖要有 figcaption（N-8）：${tag}`);
    await ctx.close();
  }
  server.close();
}
await browser.close();
console.log(bad ? `${bad} 項問題` : `通過：${STRESS_WIDTHS.join('／')}px，最長與最短兩組內容，沒有水平捲動與單字孤行；手機頂列 ${MASTHEAD_WIDTHS.join('／')}px 中英都是 48px、不溢出，點「作品」後 h2 在頂列下方`);
process.exit(bad ? 1 : 0);
