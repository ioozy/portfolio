/**
 * build 後檢查每一頁的 <head> 與畫面文字（Q-20、T-18）。`npm run build` 結束後自動執行。
 * 輸入：dist/ 的 HTML。輸出：問題清單（錯誤代碼、檔案、說明）。
 * 失敗：
 *   always（任何模式）  E-INT-11 畫面文字出現「第一作者」類用語；E-INT-10 「+」湊整；
 *                        E-INT-36 畫面上出現內部字樣（待補、未查證、委託人、spec、EN pending、TODO／TBD；審查 HR#3）：掃畫面文字、屬性、HTML 註解、meta、地層的 data-strata；dev 頁不掃；
 *                        E-INT-37 英文頁第一次出現「actual-price registration」沒有寫成 “Taiwan's actual-price registration (實價登錄)”（審查 IA#15：術語統一，首次出現附中文）；
 *                        E-FIG2-02 圖 2 畫了百分比刻度數字或格線（審查 HM#6：縱軸只留 0 基準線與「約一成」標籤，D-C11）；
 *                        E-CASE-01 案例頁規格列有「同時進行／同時期／Concurrent」（D-C27：委託人決定案例頁不顯示同時進行的作品）；
 *                        E-INT-23 因果用語（A1）：大巨蛋案例頁（扣掉完整引用）、首頁 No.1 卡片、每一頁的 meta／og 文字；
 *                                 放行只有一種：和「完整引用裡的論文題名」（中文〈…〉、英文方括號譯名）完全相同的字串（D-C23：大標＝論文題名；題名不是她的文案），其餘照掃；
 *                        E-DEV-01 dist 裡有開發用頁面（/dev/…，照片版型展示頁）：正式版（STRICT）一律失敗；預覽版只有設了 SHOW_DEV_PAGES=1 才放行；
 *   strict（正式版）    E-SEO-01 title／description 缺漏或重複；E-SEO-02 canonical 不對；
 *                        E-SEO-03 hreflang 缺一組或指向不存在的頁；E-SEO-04 og 缺漏或 og 圖檔不存在；
 *                        E-SEO-05 <head> 裡還有「待補」或〔EN pending〕；
 *                        E-SEO-06 英文標題用了破折號、漏出斷行標記「｜」、或標點後面黏字（Q-20）；
 *                        E-DOME-04 點圖的 r 屬性和 dome.ts 的公式（dotRadii，手機尺寸）不同，或底層、上層的點數不同（A5、D2）
 *   always（任何模式）  E-VENN-05 文氏圖不是 aria-hidden，或裡面有連結、tabindex、role（文氏圖不可點，spec 6.4）；
 *                        E-STRATA-01 地層：尺規不是 0–59 的 range、預設值與讀數對不上、地表線不是階梯（只有水平與垂直）；
 *                        E-STRATA-02 地層升遷分段（data-segments）：手機清單的段數、迷你時間條與桌面色帶的段數對不上，或同一列的色帶重疊（D-A55）；
 *                        E-FIG2-01 圖 2：有垂直連接線，或沒有標準誤卻畫了信賴區間（spec 8.3）；
 *                        E-CSS-01 build 出來的 CSS：@keyframes 只准螢光筆的 swipe、animation 只准 swipe 且不循環（Y2K 定案 D-C22：不脈動、不閃爍；其餘動態只有 transition 與換頁轉場）；
 *                        E-IMG-01 dist 裡的圖檔（照片）帶 EXIF／GPS／XMP／IPTC、寬度超過 2000px，或 _astro 裡的照片不是 webp（委託人 2026-10-19；規則在 src/lib/images.ts）；
 *                        E-RESUME-01 頁面上有 .pdf 連結（履歷 PDF 不公開放在網頁上，D-C10）；
 *                        E-INT-33 畫面文字、alt、meta 出現論文的精確係數（study.yaml 的報告值，D-C11：只寫「約一成」）；
 *                        E-FORM-02 索取履歷表單（D-C16）的結構：action 只能是 docs.google.com 的 formResponse、method POST、欄位名稱 entry.數字、有隱藏的接收 iframe、每個輸入欄都有 <label>；
 *                        E-JS-01 瀏覽器端 JS 合計超過 8 KB gzip（spec 12）
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';
import { PLUS } from '../src/lib/text.ts';
import { AUTHOR, CAUSAL, coefficientPattern, citationTitlesInText } from '../src/lib/integrity-patterns.ts';
import { imageProblems } from '../src/lib/images.ts';
import { GEOMETRY, dotRadii } from '../src/lib/dome.ts';
import { STRATA } from '../src/lib/sizes.ts';
import { INTERNAL_WORDING } from '../src/lib/pending.ts';

const SITE = 'https://ritachen.vercel.app'; // 與 astro.config.ts 的 site 相同（D-C14）
const STRICT = process.env.VERCEL_ENV === 'production' || process.env.STRICT === '1';
const DIST = process.env.CHECK_DIST ?? 'dist'; // tests/check-head.test.ts 用假的 dist 試這支腳本擋不擋得住
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const allFiles = walk(DIST);
// 開發用頁面（/dev/…）不是網站的一部分：不做 SEO 與內容檢查，只由 E-DEV-01 管它能不能出現在 dist
const isDev = (f: string) => relative(DIST, f).split(/[\\/]/)[0] === 'dev';
const pages = allFiles.filter((f) => f.endsWith('index.html') && !isDev(f));
// D-C11：study.yaml 的報告值（只用來畫圖 2 的位置）不能出現在畫面文字裡
const COEFF = coefficientPattern([...(existsSync('src/data/dome/study.yaml') ? readFileSync('src/data/dome/study.yaml', 'utf8') : '').matchAll(/\breported:\s*(-?[\d.]+)/g)].map((m) => Number(m[1])));

type Sev = 'always' | 'strict';
const issues: { code: string; sev: Sev; file: string; msg: string }[] = [];
const add = (code: string, sev: Sev, file: string, msg: string) => issues.push({ code, sev, file, msg });
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const metas = (head: string, key: string, val: string) => [...head.matchAll(/<(meta|link)\b[^>]*>/g)].map((m) => m[0]).filter((t) => attr(t, key) === val);
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const toFile = (url: string) => join(DIST, new URL(url).pathname.replace(/\/$/, '/index.html'));
const titles = new Map<string, string>();
let maxJsGz = 0;
const textOf = (html: string) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '));
/** 完整引用（期刊與論文題名照原樣列出）不掃因果用語 */
const withoutCitation = (html: string) => html.replace(/<p\b[^>]*\bclass="[^"]*\bcitation\b[^"]*"[^>]*>[\s\S]*?<\/p>/g, ' ');
/** 大巨蛋案例頁：整個 <article class="case …">（含點圖的圖說與表）；首頁資料夾視窗：<section class="… folders-win …">（含懸浮小卡，D-C59） */
const caseArticle = (html: string) => html.match(/<article\b[^>]*\bclass="[^"]*\bcase\b[^"]*"[\s\S]*<\/article>/)?.[0];
const foldersWin = (html: string) => html.match(/<section\b[^>]*\bclass="[^"]*\bfolders-win\b[^"]*"[\s\S]*?<\/section>/)?.[0];

// 完整引用裡的論文題名（D-C23）：先掃全部頁面的 <p class="citation">，收集中文〈…〉與英文頁方括號 […] 的題名。
// 大標、卡片、meta 裡和題名完全相同的字串不受因果詞掃描限制（英文譯名「The Impact of …」含詞表的 impact of）；其他文字照掃。
const CITATION_TITLES = new Set<string>();
for (const file of pages) {
  for (const p of readFileSync(file, 'utf8').matchAll(/<p\b[^>]*\bclass="[^"]*\bcitation\b[^"]*"[^>]*>([\s\S]*?)<\/p>/g)) for (const title of citationTitlesInText(textOf(p[1]))) CITATION_TITLES.add(title);
}
// 標籤拿掉後，重點詞的 <span> 兩側會多出空白（「on  Surrounding Housing Prices 」），所以比對時字與字之間容許空白；除此之外要完全相同。
// 前後不能緊貼字母或數字（「…Pricess」「Re…」不算同一個題名）。
const titlePattern = (title: string) => new RegExp(`(?<![A-Za-z0-9])${[...title.replace(/\s+/g, '')].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')}(?![A-Za-z0-9])`, 'g');
const withoutTitles = (text: string) => [...CITATION_TITLES].sort((a, b) => b.length - a.length).reduce((out, title) => out.replace(titlePattern(title), ' '), text);

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const where = relative(DIST, file);
  const head = html.slice(0, html.indexOf('</head>'));
  const url = `${SITE}/${where.replace(/index\.html$/, '')}`;

  const t = [...head.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => decode(m[1]));
  const desc = metas(head, 'name', 'description').map((m) => attr(m, 'content') ?? '');
  if (t.length !== 1 || !t[0].trim()) add('E-SEO-01', 'strict', where, `<title> 應該剛好一個，目前 ${t.length} 個`);
  if (desc.length !== 1 || !desc[0].trim()) add('E-SEO-01', 'strict', where, 'description 缺漏');
  const lang = where.startsWith('en/') ? 'en' : 'zh';
  if (t[0] && titles.has(`${lang}|${t[0]}`)) add('E-SEO-01', 'strict', where, `<title> 和 ${titles.get(`${lang}|${t[0]}`)} 重複`);
  if (t[0]) titles.set(`${lang}|${t[0]}`, where);

  const canon = metas(head, 'rel', 'canonical').map((m) => attr(m, 'href'));
  if (canon.length !== 1 || canon[0] !== url) add('E-SEO-02', 'strict', where, `canonical 應為 ${url}，目前 ${canon.join(', ') || '無'}`);

  const alt = Object.fromEntries(metas(head, 'rel', 'alternate').map((m) => [attr(m, 'hreflang'), attr(m, 'href')]));
  for (const h of ['zh-TW', 'en', 'x-default']) {
    if (!alt[h]) add('E-SEO-03', 'strict', where, `缺 hreflang="${h}"`);
    else if (!existsSync(toFile(alt[h]!))) add('E-SEO-03', 'strict', where, `hreflang="${h}" 指向不存在的頁 ${alt[h]}`);
  }
  if (alt['x-default'] && alt['x-default'] !== alt.en) add('E-SEO-03', 'strict', where, 'x-default 應該等於英文版（spec §1）');

  const og = (p: string) => metas(head, 'property', p).map((m) => attr(m, 'content'))[0];
  for (const p of ['og:title', 'og:description', 'og:url', 'og:locale']) if (!og(p)) add('E-SEO-04', 'strict', where, `缺 ${p}`);
  if (og('og:url') && og('og:url') !== url) add('E-SEO-04', 'strict', where, 'og:url 和 canonical 不同');
  const img = og('og:image');
  if (!img) add('E-SEO-04', 'strict', where, '缺 og:image（先跑 npm run og）');
  else if (!existsSync(toFile(img.split('?')[0]))) add('E-SEO-04', 'strict', where, `og 圖不存在：${img}`);

  if (/待補|〔EN pending〕/.test(decode(head))) add('E-SEO-05', 'strict', where, '<head> 裡還有佔位文字');

  // 英文標題與分享文字（Q-20）：分隔是「 | 」，不用破折號；斷行標記要換成逗號；標點後面一定有空格
  if (lang === 'en') {
    const shared = [['<title>', t[0] ?? ''], ['og:title', og('og:title') ?? ''], ['description', desc[0] ?? ''], ['og:description', og('og:description') ?? '']];
    for (const [name, v] of shared) {
      if (/[—｜]/.test(v)) add('E-SEO-06', 'strict', where, `${name} 有破折號或斷行標記：「${v}」`);
      if (/[,:;][A-Za-z]/.test(v)) add('E-SEO-06', 'strict', where, `${name} 標點後面黏字：「${v}」`);
    }
  }

  // 點圖：每個點的 r 屬性＝dotRadii 的手機尺寸（≥768 由 CSS r 放大）；底層、上層的點數一樣
  for (const svg of html.matchAll(/<svg\b[^>]*\bclass="[^"]*\bdome-svg\b[^"]*"[\s\S]*?<\/svg>/g)) {
    const m = dotRadii(GEOMETRY, 'mobile');
    const circles = [...svg[0].matchAll(/<circle\b[^>]*\bclass="([^"]*\bdot\b[^"]*)"[^>]*\br="([^"]*)"/g)];
    const base = circles.filter((c) => !/\b(plan|halt|operate)\b/.test(c[1]));
    const top = circles.filter((c) => /\b(plan|halt|operate)\b/.test(c[1]));
    if (base.length !== top.length) add('E-DOME-04', 'strict', where, `底層 ${base.length} 個點、上層 ${top.length} 個點`);
    const badBase = base.filter((c) => Number(c[2]) !== m.base);
    const badTop = top.filter((c) => Number(c[2]) !== m.top);
    if (badBase.length) add('E-DOME-04', 'strict', where, `${badBase.length} 個空心點的 r＝${badBase[0][2]}，公式是 ${m.base}`);
    if (badTop.length) add('E-DOME-04', 'strict', where, `${badTop.length} 個實心點的 r＝${badTop[0][2]}，公式是 ${m.top}`);
  }

  // 瀏覽器端 JS（spec 12：≤8 KB gzip）：這一頁內嵌的 module script，加上 <script src> 指到的檔案
  {
    const bodies = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const external = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => toFile(new URL(m[1], url).href)).filter((f) => existsSync(f)).map((f) => readFileSync(f, 'utf8'));
    const gz = [...bodies, ...external].reduce((n, b) => n + gzipSync(b).length, 0);
    maxJsGz = Math.max(maxJsGz, gz);
    if (gz > 8 * 1024) add('E-JS-01', 'always', where, `瀏覽器端 JS 合計 ${(gz / 1024).toFixed(1)} KB gzip，超過 8 KB（spec 12）`);
  }

  // 履歷 PDF 不公開（D-C10）：頁面上沒有任何 .pdf 連結
  for (const m of html.matchAll(/\bhref="([^"]*\.pdf(?:[?#][^"]*)?)"/gi)) add('E-RESUME-01', 'always', where, `有 PDF 連結 ${m[1]}：履歷 PDF 不公開放在網頁上，改用「索取履歷」（D-C10）`);

  // 索取履歷表單（D-C16）：只送到 docs.google.com 的 formResponse；欄位名稱 entry.數字；有隱藏的接收 iframe；每個輸入欄都有 label
  for (const f of html.matchAll(/<form\b[^>]*\bdata-resume-form\b[^>]*>([\s\S]*?)<\/form>/g)) {
    const tag = f[0].match(/^<form\b[^>]*>/)![0];
    const action = attr(tag, 'action') ?? '';
    if (!/^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/formResponse$/.test(action)) add('E-FORM-02', 'always', where, `表單的 action 只能是 docs.google.com 的 formResponse：${action}`);
    if (!/^post$/i.test(attr(tag, 'method') ?? '')) add('E-FORM-02', 'always', where, '表單的 method 要是 POST');
    const names = [...f[1].matchAll(/<(?:input|textarea)\b[^>]*\bname="([^"]*)"/g)].map((m) => m[1]);
    if (!names.length || names.some((n) => !/^entry\.\d+$/.test(n))) add('E-FORM-02', 'always', where, `欄位名稱要是 entry.數字（Google 表單的欄位編號）：${names.join('、')}`);
    const sink = attr(tag, 'data-sink');
    if (!sink || !new RegExp(`<iframe\\b[^>]*\\bname="${sink}"[^>]*\\bhidden`).test(html)) add('E-FORM-02', 'always', where, '缺隱藏的接收 iframe（送出後留在頁面上）');
    for (const i of f[1].matchAll(/<(?:input|textarea)\b[^>]*>/g)) {
      const type = attr(i[0], 'type') ?? 'text';
      const id = attr(i[0], 'id');
      const wrapped = type === 'radio'; // 單選框包在 <label class="opt"> 裡
      if (!wrapped && !(id && new RegExp(`<label\\b[^>]*\\bfor="${id}"`).test(f[1]))) add('E-FORM-02', 'always', where, `輸入欄 ${id ?? i[0].slice(0, 40)} 沒有 <label for>`);
    }
    if (!/<legend\b/.test(f[1])) add('E-FORM-02', 'always', where, '單選題要用 <fieldset><legend>');
  }

  // 文氏圖不可點（spec 6.4）：每一份都是 aria-hidden，裡面沒有連結、tabindex、role、按鈕
  for (const svg of html.matchAll(/<svg\b[^>]*\bclass="[^"]*\bvenn\b[^"]*"[\s\S]*?<\/svg>/g)) {
    const tag = svg[0].match(/^<svg\b[^>]*>/)![0];
    if (!/aria-hidden="true"/.test(tag)) add('E-VENN-05', 'always', where, '文氏圖不是 aria-hidden');
    if (/<a[\s>]|<button|tabindex=|role=|href=|onclick/i.test(svg[0])) add('E-VENN-05', 'always', where, '文氏圖裡有連結、按鈕、tabindex 或 role：文氏圖不可點，篩選只靠按鈕（spec 6.4）');
  }

  // 經歷地層（spec 6.5）：尺規是 0–59 的原生 range，預設值＝游標位置＝讀數；地表線只有水平與垂直
  const plot = html.match(/<div class="plot[^"]*" data-strata="([^"]*)"/);
  if (plot) {
    const d = JSON.parse(decode(plot[1])) as { n: number; m: string[]; t: string[]; i: number[] };
    const input = html.match(/<input class="slider[^"]*"[^>]*>/)?.[0] ?? '';
    const readout = decode(html.match(/<p class="readout[^"]*"[^>]*data-readout[^>]*>([^<]*)<\/p>/)?.[1] ?? '');
    const value = Number(attr(input, 'value'));
    if (d.n !== 60 || d.m.length !== 60 || d.i.length !== 60) add('E-STRATA-01', 'always', where, `時間窗不是 60 個月（n=${d.n}）`);
    if (attr(input, 'min') !== '0' || attr(input, 'max') !== '59' || attr(input, 'step') !== '1') add('E-STRATA-01', 'always', where, '尺規要是 min 0、max 59、step 1 的原生 range（一格一個月）');
    if (!/aria-label="[^"]+"/.test(input) || /aria-live|role="status"/.test(html.match(/<section id="experience"[\s\S]*?<\/section>/)?.[0] ?? '')) add('E-STRATA-01', 'always', where, '尺規缺 aria-label，或經歷區有 live region（spec 6.5：用 aria-valuetext 報讀，沒有 live region）');
    if (decode(attr(input, 'aria-valuetext') ?? '') !== readout || d.t[d.i[value]] !== readout) add('E-STRATA-01', 'always', where, `預設讀數對不上：valuetext「${attr(input, 'aria-valuetext')}」、讀數「${readout}」、資料「${d.t[d.i[value]]}」`);
    const cursor = html.match(/<g class="cursor"[^>]*><line x1="([^"]+)" x2="([^"]+)"/);
    const want = `${(((value + 0.5) / d.n) * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
    if (!cursor || cursor[1] !== want || cursor[2] !== want) add('E-STRATA-01', 'always', where, `游標線不在預設月份：${cursor?.[1]}，應為 ${want}`);
    const path = html.match(/<svg class="ground"[^>]*>\s*<path d="([^"]*)"/)?.[1] ?? '';
    if (!/^M[\d.]+ [\d.]+(?:[HV][\d.]+)+$/.test(path)) add('E-STRATA-01', 'always', where, `地表線不是階梯（只能有水平與垂直）：${path.slice(0, 60)}`);
    // 升遷分段（D-A55）：data-segments="n" 的層，手機清單有 n 段、桌面同一列的色帶與迷你時間條段數一致（視窗外的段兩邊都不畫），同一列的色帶不重疊
    const layerItems = [...(html.match(/<ol class="layers[^"]*"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '').matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((m) => m[0]);
    const bars = [...(html.match(/<g class="bars"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? '').matchAll(/<rect\b[^>]*>/g)].map((m) => m[0]);
    layerItems.forEach((li, row) => {
      const n = Number(li.match(/\bdata-segments="(\d+)"/)?.[1] ?? 0);
      if (!n) return;
      const rowBars = bars.filter((b) => Number(attr(b, 'y')) === STRATA.top + row * STRATA.row + 9.5).map((b) => ({ x: parseFloat(attr(b, 'x') ?? 'NaN'), w: parseFloat(attr(b, 'width') ?? 'NaN') })).sort((a, b) => a.x - b.x);
      const spans = (li.match(/class="span\b/g) ?? []).length;
      const minis = (li.match(/class="mini-seg\b/g) ?? []).length;
      if (spans !== n || minis !== rowBars.length || rowBars.length > n) add('E-STRATA-02', 'always', where, `第 ${row + 1} 層分 ${n} 段，但手機清單有 ${spans} 段、迷你時間條 ${minis} 段、桌面色帶 ${rowBars.length} 段（D-A55）`);
      for (let k = 1; k < rowBars.length; k++) if (!(rowBars[k - 1].x + rowBars[k - 1].w <= rowBars[k].x + 1e-6)) add('E-STRATA-02', 'always', where, `第 ${row + 1} 層同一列的兩段色帶重疊（D-A55）`);
    });
    // 只有各層本身是連結：svg 與讀數裡沒有 <a>
    const svgHtml = html.match(/<svg class="strata-svg"[\s\S]*?<\/svg>/)?.[0] ?? '';
    if (/<a[\s>]/.test(svgHtml) || /<a[\s>]/.test(html.match(/<p class="readout[^"]*"[^>]*data-readout[^>]*>[\s\S]*?<\/p>/)?.[0] ?? '')) add('E-STRATA-01', 'always', where, '讀數與圖裡不該有連結（spec 6.5：只有各層本身是連結）');
  }

  // 圖 2（spec 8.3）：不畫垂直連接線；沒有標準誤就不畫信賴區間
  for (const fig of html.matchAll(/<figure class="effects"[\s\S]*?<\/figure>/g)) {
    for (const g of fig[0].matchAll(/<g class="segs"[^>]*>([\s\S]*?)<\/g>/g))
      for (const l of g[1].matchAll(/<line\b[^>]*>/g)) if (attr(l[0], 'y1') !== attr(l[0], 'y2')) add('E-FIG2-01', 'always', where, `圖 2 有垂直（非水平）的時期線段：${l[0]}`);
    for (const t of fig[0].matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)) if (/%/.test(decode(t[1]))) add('E-FIG2-02', 'always', where, `圖 2 有百分比刻度數字「${decode(t[1])}」：縱軸只留 0 基準線與「約一成」標籤（審查 HM#6，D-C11）`);
    if (/<g class="grid"/.test(fig[0])) add('E-FIG2-02', 'always', where, '圖 2 有格線：縱軸只留 0 基準線（審查 HM#6）');
    const hasSe = /\bse:\s*[\d.]/.test(readFileSync('src/data/dome/study.yaml', 'utf8'));
    if (!hasSe && /class="ci"/.test(fig[0])) add('E-FIG2-01', 'always', where, '沒有標準誤（study.yaml 沒有 se）卻畫了信賴區間');
  }

  // A1：因果用語。meta／og 文字（每一頁）、大巨蛋案例頁、首頁資料夾的懸浮小卡（D-C59）；完整引用不掃
  const caseHtml = caseArticle(html);
  const metaText = [...head.matchAll(/<title>([^<]*)<\/title>/g), ...head.matchAll(/<meta\b[^>]*\bcontent="([^"]*)"/g)].map((m) => decode(m[1])).join(' ');
  const scopes: [string, string][] = [['meta／og 文字', metaText]];
  if (caseHtml && /\bdome-interactive\b/.test(caseHtml)) scopes.push(['大巨蛋案例頁', textOf(withoutCitation(caseHtml))]);
  const fw = foldersWin(html);
  if (fw) scopes.push(['首頁資料夾的懸浮小卡', textOf(fw)]);
  for (const [name, text] of scopes) {
    const hit = withoutTitles(text).match(CAUSAL);
    if (hit) add('E-INT-23', 'always', where, `${name}出現因果用語「${hit[0]}」；只能寫相關，並寫出參照期（A1）`);
  }

  // 內部字樣一律不出現在 HTML（任何模式；審查 HR#3）。掃整份 HTML：畫面文字、屬性值、註解、meta、data-strata；script／style 與 class／id／網址屬性不掃（class="spec" 之類是樣式名稱）
  {
    const raw = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/\s(?:class|id|href|src|srcset|d|points|for|name|type|rel|hreflang|data-astro-cid-[\w-]+)="[^"]*"/g, ' ');
    const hit = raw.match(INTERNAL_WORDING);
    if (hit) add('E-INT-36', 'always', where, `畫面上出現內部字樣「${hit[0]}」：…${decode(raw.slice(Math.max(0, hit.index! - 20), hit.index! + 30)).replace(/\s+/g, ' ')}…；待補欄位整行不輸出，內部用語不寫進模板或註解（審查 HR#3）`);
  }

  // 英文頁：實價登錄的英文統一為 “Taiwan's actual-price registration (實價登錄)”，第一次出現一定附中文（審查 IA#15）
  if (lang === 'en') {
    const body = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '));
    const first = body.search(/actual-price registration/i);
    const FULL = "Taiwan's actual-price registration (實價登錄)";
    if (first >= 0 && body.slice(Math.max(0, first - "Taiwan's ".length), first - "Taiwan's ".length + FULL.length) !== FULL) add('E-INT-37', 'always', where, `第一次出現「actual-price registration」要寫成 ${FULL}：…${body.slice(Math.max(0, first - 20), first + 50).replace(/\s+/g, ' ')}…`);
  }

  // 案例頁規格列不放「同時進行」的作品（D-C27）
  if (/(^|\/)work\//.test(where) && /<dt>\s*(?:同時進行|同時期|Concurrent)\s*<\/dt>/.test(html)) add('E-CASE-01', 'always', where, '案例頁規格列有「同時進行」：委託人決定案例頁不顯示同時進行的作品（D-C27，資訊太亂）');

  // 畫面上看得到的文字＋head 裡會被分享出去的文字（title、description、og、alt）
  const visible = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '));
  const attrs = [...html.matchAll(/(?:content|alt|aria-label)="([^"]*)"/g)].map((m) => decode(m[1])).join(' ');
  for (const text of [visible, attrs]) {
    if (AUTHOR.test(text)) add('E-INT-11', 'always', where, `出現「${text.match(AUTHOR)![0]}」；網站一律寫「共同作者」（D-C01）`);
    if (PLUS.test(text)) add('E-INT-10', 'always', where, `「${text.match(PLUS)![0]}」用了「+」湊整`);
    if (COEFF?.test(text)) add('E-INT-33', 'always', where, `畫面文字出現論文的精確係數「${text.match(COEFF)![0]}」：網站只寫「約一成」（D-C11）`);
  }
}

// build 出來的 CSS：@keyframes 只有螢光筆的 swipe、animation 只有 swipe 且不循環（Y2K 定案：不脈動、不閃爍）；瀏覽器端 JS 合計 ≤ 8 KB gzip（spec 12）
const assets = existsSync(join(DIST, '_astro')) ? walk(join(DIST, '_astro')) : [];
for (const f of assets.filter((x) => x.endsWith('.css'))) {
  const css = readFileSync(f, 'utf8');
  const frames = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  const anims = [...css.matchAll(/animation(?:-name)?\s*:\s*([^;}]*)/g)].map((m) => m[1].trim());
  if (frames.some((n) => n !== 'swipe') || anims.some((a) => !/^swipe\b/.test(a) || /infinite|\b[2-9]\s*(?:;|$)/.test(a))) add('E-CSS-01', 'always', relative(DIST, f), `CSS 裡有清單外的 @keyframes 或 animation（${[...frames, ...anims].join('；')}）：只准螢光筆的 swipe，不循環`);
}

// 圖檔（照片）：不帶 EXIF／GPS、寬度 ≤2000px；_astro 裡（Astro 圖片管線的輸出）一律 webp。public 的 og 圖等不是照片，不要求格式（E-IMG-01）
for (const f of allFiles.filter((x) => /\.(jpe?g|png|webp|avif|heic|tiff?)$/i.test(x))) {
  const inAstro = relative(DIST, f).split(/[\\/]/)[0] === '_astro';
  for (const problem of imageProblems(readFileSync(f), inAstro ? 'output' : 'asset')) add('E-IMG-01', 'always', relative(DIST, f), problem);
}

// 開發用頁面不進正式版（E-DEV-01）
const devFiles = allFiles.filter(isDev);
if (devFiles.length) add('E-DEV-01', STRICT || process.env.SHOW_DEV_PAGES !== '1' ? 'always' : 'strict', 'dev/', `dist 裡有開發用頁面（${devFiles.length} 個檔）：正式版與一般預覽不輸出；要看版型展示頁時設 SHOW_DEV_PAGES=1 並且不要放進正式版`);
console.log(`[check-head] 瀏覽器端 JS：每頁最多 ${(maxJsGz / 1024).toFixed(2)} KB gzip（內嵌與外部 script 合計；上限 8 KB）`);

const fatal = issues.filter((i) => i.sev === 'always' || STRICT);
for (const i of issues) (fatal.includes(i) ? console.error : console.warn)(`[check-head] ${i.code} ${i.file}：${i.msg}`);
console.log(`[check-head] ${pages.length} 頁；${issues.length} 項問題（${fatal.length} 項讓 build 失敗）`);
if (fatal.length) process.exit(1);
