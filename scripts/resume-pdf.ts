/**
 * 產生公開履歷 PDF 與首頁縮圖（D-C227）。內容在 resume-src/resumes.ts。
 * 用法：node scripts/resume-pdf.ts
 *   → public/resume/Rita-Chen-Resume-{file}-{ZH,EN}.pdf（A4 一頁，單欄、文字型，ATS 讀得到）
 *   → src/assets/resume/{file}-{zh,en}.png（首頁縮圖，寬 495）
 * 需要 Playwright 與 Chromium（雲端環境已裝；本機：npx playwright install chromium）。
 * 字型：Noto Sans TC（SIL OFL 1.1），第一次執行時下載到 fonts-src/ 並切出靜態字重（不進 repo），核對 sha256。
 * 版面沿用 2026.11 版（D-C143、D-C150）：段落標題藍 #274482、內文連結同色不加底線、自己畫的 4px 圓點用 float（不用 position，
 *   PDF 依串流順序抽字時每個職稱後面緊接自己的條列）。
 */
import { existsSync, writeFileSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { resumes, type Resume, type Section } from '../resume-src/resumes.ts';

const ROOT = new URL('..', import.meta.url).pathname;
// 靜態字重：Chromium 把可變字型和 CFF（.otf）字型都存成 Type 3，有些 ATS 讀不好；
// 所以下載 Google Fonts 的可變 TTF，用 fontTools 切出 400／500／700 三個靜態 TTF（存成 CID TrueType）。需要 pip install fonttools。
// 西文用 Noto Sans（Noto Sans TC 的引號、撇號是全形），中文用 Noto Sans TC；兩者都是 SIL OFL 1.1。
const VARS = [
  { family: 'Resume Latin', name: 'NotoSans', axes: ['wdth=100'], url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf', sha256: 'bfb7bb691513f12e734dc346c03a03f784912432d7e3fa8e56efcf906fe86b3d' },
  { family: 'Resume CJK', name: 'NotoSansTC', axes: [], url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf', sha256: '864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f' },
];
const sha = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const FONTS: { family: string; weight: number; path: string }[] = [];
for (const v of VARS) {
  const varPath = join(ROOT, `fonts-src/${v.name}-var.ttf`);
  if (!existsSync(varPath) || sha(varPath) !== v.sha256) {
    console.log(`[resume] 下載 ${v.name} 可變字型`);
    execFileSync('curl', ['-fsSL', '--retry', '3', '-o', `${varPath}.download`, v.url], { stdio: 'inherit' });
    if (sha(`${varPath}.download`) !== v.sha256) throw new Error(`[resume] ${v.name} 的 sha256 不符，上游可能換版了`);
    renameSync(`${varPath}.download`, varPath);
  }
  for (const weight of [400, 500, 700]) {
    const path = join(ROOT, `fonts-src/${v.name}-${weight}.ttf`);
    if (!existsSync(path)) execFileSync('python3', ['-m', 'fontTools.varLib.instancer', varPath, `wght=${weight}`, ...v.axes, '-o', path, '--update-name-table'], { stdio: 'inherit' });
    FONTS.push({ family: v.family, weight, path });
  }
}

const NAME = { zh: '陳竹筠 <span class="en-name">Rita Chen</span>', en: 'Rita Chen' };
// 聯絡資訊分兩行（委託人 2026-12-12：首行資訊太多、人看了會疲乏，但 LinkedIn 網址要留著給只讀文字的 ATS）：
// 第一行 Email 與作品集，第二行 LinkedIn 完整網址。每項前加小標（委託人 2026-12-12，中文用全形｜，英文用 | ）。地點不寫：學歷與經歷已有臺北、荷蘭。
const CONTACT = {
  zh: 'Email｜<a class="plain" href="mailto:ioozy.yun@gmail.com">ioozy.yun@gmail.com</a><span class="sep"> · </span>作品集｜<a class="plain" href="https://ritachen.vercel.app/">ritachen.vercel.app</a><br>LinkedIn｜<a class="plain" href="https://www.linkedin.com/in/rita-chen-22774725b/">linkedin.com/in/rita-chen-22774725b</a>',
  en: 'Email | <a class="plain" href="mailto:ioozy.yun@gmail.com">ioozy.yun@gmail.com</a><span class="sep"> · </span>Portfolio | <a class="plain" href="https://ritachen.vercel.app/en/">ritachen.vercel.app</a><br>LinkedIn | <a class="plain" href="https://www.linkedin.com/in/rita-chen-22774725b/">linkedin.com/in/rita-chen-22774725b</a>',
};

function section(s: Section): string {
  let body = '';
  if ('entries' in s) {
    body = s.entries.map((e) => `<div class="entry"><p class="head"><span class="h">${e.h}</span>${e.date ? `<span class="date">${e.date}</span>` : ''}</p>${
      e.li?.length ? `<ul>${e.li.map((t) => `<li><span class="dot" aria-hidden="true"></span><span class="t">${t}</span></li>`).join('')}</ul>` : ''}</div>`).join('');
  } else if ('skills' in s) {
    body = `<table class="skills">${s.skills.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>`;
  } else {
    body = `<p class="inline">${s.inline}</p>`;
  }
  return `<section><h2>${s.title}</h2>${body}</section>`;
}

function html(r: Resume): string {
  const zh = r.lang === 'zh';
  return `<!doctype html><html lang="${zh ? 'zh-Hant-TW' : 'en'}"><head><meta charset="utf-8"><title>${zh ? '陳竹筠 履歷' : 'Rita Chen résumé'}</title><style>
${FONTS.map((f) => `@font-face { font-family: "${f.family}"; src: url("file://${f.path}"); font-weight: ${f.weight}; }`).join('\n')}
@page { size: A4; margin: 13mm 15mm 11mm; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: "Resume Latin", "Resume CJK", sans-serif; font-size: ${zh ? '9.8pt' : '8.8pt'}; line-height: ${zh ? 1.5 : 1.38}; color: #1d1d1f; font-kerning: normal; text-spacing-trim: space-all; }
a { color: #274482; text-decoration: none; }
a.plain { color: inherit; }
h1 { font-size: 21pt; font-weight: 700; line-height: 1.15; letter-spacing: 0; }
h1 .en-name { font-size: 12pt; font-weight: 500; margin-left: 2pt; }
.contact, .seeking { color: #444; margin-top: 2pt; }
.seeking { margin-top: 1pt; color: #1d1d1f; font-weight: 500; }
.contact .sep { color: #999; }
section { margin-top: 7pt; }
h2 { font-size: 10.6pt; font-weight: 700; color: #274482; border-bottom: 0.8pt solid #274482; padding-bottom: 1pt; margin-bottom: 3pt; }
.entry { margin-top: 2.6pt; }
.head { display: flex; justify-content: space-between; align-items: baseline; gap: 10pt; }
.head .h { min-width: 0; }
.head b { font-weight: 700; }
.date { color: #555; white-space: nowrap; flex-shrink: 0; }
ul { list-style: none; }
li { overflow: hidden; }
li .dot { float: left; width: 4px; height: 4px; border-radius: 50%; background: #1d1d1f; margin: ${zh ? '0.6em' : '0.58em'} 6pt 0 1pt; }
li .t { display: block; overflow: hidden; }
.inline { margin-top: 2pt; }
.skills { border-collapse: collapse; margin-top: 2pt; }
.skills th { text-align: left; font-weight: 700; padding: 0.6pt 12pt 0.6pt 0; vertical-align: top; white-space: nowrap; }
.skills td { padding: 0.6pt 0; }
.foot { margin-top: 8pt; color: #555; font-size: 0.92em; }
</style></head><body>
<h1>${NAME[r.lang]}</h1>
<p class="contact">${CONTACT[r.lang]}</p>
<p class="seeking">${r.seeking}</p>
${r.sections.map(section).join('\n')}
<p class="foot">${r.foot}</p>
</body></html>`;
}

const require = createRequire(import.meta.url);
// Playwright 不是這個 repo 的依賴（只有產生履歷時要用），所以不 import 型別
type Browser = { newPage(o: object): Promise<any>; close(): Promise<void> };
let pw: { chromium: { launch(): Promise<Browser> } };
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1 });
const tmp = join(ROOT, '.resume-build');
mkdirSync(tmp, { recursive: true });
mkdirSync(join(ROOT, 'src/assets/resume'), { recursive: true });
const only = process.argv[2];
for (const r of resumes) {
  if (only && !`${r.file}-${r.lang}`.toLowerCase().includes(only.toLowerCase())) continue;
  const name = `${r.file}-${r.lang.toUpperCase()}`;
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, html(r));
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  const pdf = join(ROOT, 'public/resume', `Rita-Chen-Resume-${name}.pdf`);
  await page.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
  const pages = Number(execFileSync('pdfinfo', [pdf]).toString().match(/Pages:\s+(\d+)/)?.[1]);
  if (pages !== 1) console.error(`[resume] ${name}: ${pages} 頁（應為 1 頁）`);
  // 縮圖：PDF 第一頁轉 PNG，寬 495（ResumeRequest.astro 的 Image 寬）
  const png = join(ROOT, 'src/assets/resume', `${r.file.toLowerCase()}-${r.lang}`);
  execFileSync('pdftoppm', ['-png', '-singlefile', '-scale-to-x', '990', '-scale-to-y', '-1', pdf, png]);
  console.log(`[resume] ${name}：${pages} 頁`);
}
await browser.close();
