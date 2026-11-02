/**
 * 中文字（Chiron GoRound TC，昭源環方；D-C19：中文大字與內文）：build 完成後依「實際渲染出來的文字」子集化（spec 3.2；TS 6.2；D-T07）。
 *
 * 流程（`astro:build:done`）：
 *   1. 掃 dist 裡每一頁 HTML，收 <body> 裡看得到的文字與會被腳本寫進畫面的屬性字串（src/lib/glyphs.ts 的 pageText）；
 *      中文頁、英文頁各自判斷哪些字西文字面（Instrument Sans）接不住——只有接不住的字才進中文字檔。
 *   2. 分成兩份、字集不重疊：「en 檔」＝英文頁需要的字（她的中文名、少數全形標點，很小；中英文頁都載入）；
 *      「zh 檔」＝中文頁需要、但不在 en 檔的字（只有中文頁載入）。英文頁不必為了署名下載整份中文字。
 *   3. 用 subset-font（harfbuzz WASM，不需要 Python）把 fonts-src/ChironGoRoundTC-wght.ttf 子集化成 woff2；
 *      可變字重軸從 200–900 限縮成網站實際用的 400–900（CJK_WEIGHTS）；保留全部 OpenType 功能。
 *   4. 寫出 dist/fonts/ChironGoRoundTC-{en,zh}.[hash].woff2 與 cjk-display.[hash].css（@font-face，font-display: swap；unicode-range 只列實際用到的碼位；
 *      另有 "Chiron GoRound TC fallback"：本機黑體（蘋方、微軟正黑體、思源黑體）套上這個字型的上下度量，載入前後行內位置不跳），
 *      再把所有 HTML 裡的佔位字串換成有雜湊的檔名。CSS 另成一檔而不是 inline：Astro 的 CSP 依 inline <style> 的內容算雜湊，build 後再改內容會被擋。
 *   5. 印出字數、大小與預算（超過 FONT_BUDGET_KB 就 build 失敗，E-FONT-01）。
 * 開發模式（`astro dev`）：middleware 直接提供完整原始檔，不做子集化。
 * 沒有原始檔，或 site.config.ts 的 fonts.cjkSubset 是 false：什麼都不做，<head> 也不輸出這些標籤（src/components/FontLinks.astro），中文用系統黑體，版面不變（spec 3.2 的退路）。
 */
import type { AstroIntegration } from 'astro';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkitten';
import { fromBuffer } from '@capsizecss/unpack';
import subsetFont from 'subset-font';
import { cjkSource, CJK_FAMILY, CJK_FALLBACK_FAMILY, CJK_PLACEHOLDER, CJK_DEV, CJK_WEIGHTS, FONT_BUDGET_KB, ZH_EXCLUDED_RANGES, inRanges, unicodeRange } from '../src/lib/fonts.ts';
import { pageText, pageLang, cjkCodepoints } from '../src/lib/glyphs.ts';

export interface CjkSubsetOptions {
  /** site.config.ts 的 fonts.cjkSubset */
  enabled: boolean;
}

interface FontLike {
  characterSet: number[];
  hasGlyphForCodePoint(cp: number): boolean;
}

const htmlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith('.html') ? [p] : [];
  });
const sha8 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 8);
const kb = (n: number) => Math.round((n / 1024) * 10) / 10;
const pctOf = (v: number) => `${Number.parseFloat((v * 100).toFixed(4))}%`;

/** 西文字面（Instrument Sans）實際有字形的碼位：中文頁還要去掉排除的標點（那些字落到中文字） */
function latinCoverage(root: string): { zh: Set<number>; en: Set<number> } {
  const cmap = new Set((create(readFileSync(join(root, 'src/fonts/InstrumentSans.woff2'))) as unknown as FontLike).characterSet);
  return { en: cmap, zh: new Set([...cmap].filter((cp) => !inRanges(cp, ZH_EXCLUDED_RANGES))) };
}

export default function cjkSubset(options: CjkSubsetOptions): AstroIntegration {
  const source = cjkSource();
  let root = process.cwd();

  return {
    name: 'cjk-subset',
    hooks: {
      'astro:config:setup': ({ config, logger }) => {
        root = fileURLToPath(config.root);
        if (!options.enabled) logger.info('fonts.cjkSubset: false，中文改用系統黑體');
        else if (!existsSync(resolve(root, source))) logger.warn(`找不到 ${source}，中文暫時用系統黑體（把昭源環方 Chiron GoRound TC 的可變字重 .ttf 放到這個路徑即可；授權 SIL OFL 1.1）`);
      },

      'astro:server:setup': ({ server }) => {
        if (!options.enabled || !existsSync(resolve(root, source))) return;
        server.middlewares.use(CJK_DEV.css, (_req, res) => {
          res.setHeader('content-type', 'text/css; charset=utf-8');
          res.end(`@font-face { font-family: "${CJK_FAMILY}"; src: url("${CJK_DEV.file}") format("truetype"); font-weight: ${CJK_WEIGHTS.min} ${CJK_WEIGHTS.max}; font-style: normal; font-display: swap; }\n`);
        });
        server.middlewares.use(CJK_DEV.file, (_req, res) => {
          res.setHeader('content-type', 'font/ttf');
          res.end(readFileSync(resolve(root, source)));
        });
      },

      'astro:build:done': async ({ dir, logger }) => {
        if (!options.enabled || !existsSync(resolve(root, source))) return;
        const out = fileURLToPath(dir);
        const t0 = Date.now();
        const cover = latinCoverage(root);
        const sourceBuf = readFileSync(resolve(root, source));
        const font = create(sourceBuf) as unknown as FontLike;

        // ① 收字：英文頁一份、中文頁一份
        const pages = htmlFiles(out);
        const need = { zh: new Set<number>(), en: new Set<number>() };
        for (const f of pages) {
          const html = readFileSync(f, 'utf8');
          const lang = pageLang(html);
          for (const cp of cjkCodepoints(pageText(html), (c) => cover[lang].has(c))) need[lang].add(cp);
        }
        // 404 頁兩種語言並列（lang 是 zh）：英文那一段的字已經在中文頁集合裡，不另外處理
        const wantedEn = [...need.en].sort((a, b) => a - b);
        const wantedZh = [...need.zh].filter((cp) => !need.en.has(cp)).sort((a, b) => a - b);
        const missing = [...new Set([...wantedEn, ...wantedZh])].filter((cp) => !font.hasGlyphForCodePoint(cp));
        if (missing.length) logger.warn(`頁面用到但 ${source} 也沒有的字（會落到系統字型，字形不一致）：${missing.map((cp) => String.fromCodePoint(cp)).join('')}（${missing.map((cp) => `U+${cp.toString(16).toUpperCase()}`).join(' ')}）`);
        const haveEn = wantedEn.filter((cp) => font.hasGlyphForCodePoint(cp));
        const haveZh = wantedZh.filter((cp) => font.hasGlyphForCodePoint(cp));

        // ② 子集化（保留全部 OpenType 功能；name 表保留版權、商標、授權欄位；字重軸限縮）
        const subset = async (cps: number[]) =>
          (await subsetFont(sourceBuf, String.fromCodePoint(...cps), { targetFormat: 'woff2', preserveNameIds: [0, 7, 13, 14], variationAxes: { wght: { min: CJK_WEIGHTS.min, max: CJK_WEIGHTS.max } } })) as Buffer;
        const woffEn = haveEn.length ? await subset(haveEn) : undefined;
        const woffZh = haveZh.length ? await subset(haveZh) : undefined;
        const sizeEn = woffEn ? kb(woffEn.length) : 0;
        const sizeZh = woffZh ? kb(woffZh.length) : 0;
        const summary = `中文字：en 檔 ${haveEn.length} 字 ${sizeEn} KB（預算 ${FONT_BUDGET_KB.cjkEn} KB）、zh 檔 ${haveZh.length} 字 ${sizeZh} KB（預算 ${FONT_BUDGET_KB.cjkZh} KB，${FONT_BUDGET_KB.cjkZhWarn} KB 起警告）（${pages.length} 頁）· ${Date.now() - t0} ms`;
        if (sizeZh > FONT_BUDGET_KB.cjkZh || sizeEn > FONT_BUDGET_KB.cjkEn) throw new Error(`E-FONT-01 ${summary}。超過預算：把太長的文字改短（log 裡有字數），或把 site.config.ts 的 fonts.cjkSubset 設成 false（中文改用系統黑體）`);
        if (sizeZh > FONT_BUDGET_KB.cjkZhWarn) logger.warn(`${summary}。接近預算`);
        else logger.info(summary);

        // ③ 輸出檔與 CSS
        const m = await fromBuffer(sourceBuf);
        const names = { en: woffEn && `ChironGoRoundTC-en.${sha8(woffEn)}.woff2`, zh: woffZh && `ChironGoRoundTC-zh.${sha8(woffZh)}.woff2` };
        const face = (file: string, cps: number[]) =>
          `@font-face {\n  font-family: "${CJK_FAMILY}";\n  src: url("/fonts/${file}") format("woff2");\n  font-weight: ${CJK_WEIGHTS.min} ${CJK_WEIGHTS.max};\n  font-style: normal;\n  font-display: swap;\n  unicode-range: ${unicodeRange(cps)};\n}`;
        // 漢字寬 1em、行高是不帶單位的數字，所以替換字型不改變行盒；備用面只對齊字形在行盒裡的上下位置。400–600 用一般字重的本機黑體，700–900 用粗體
        const localRegular = ['PingFang TC', 'PingFangTC-Regular', 'Microsoft JhengHei', 'MicrosoftJhengHei', 'Noto Sans CJK TC', 'NotoSansCJKtc-Regular', 'Noto Sans TC', 'NotoSansTC-Regular'].map((n) => `local("${n}")`).join(', ');
        const localBold = ['PingFang TC Semibold', 'PingFangTC-Semibold', 'Microsoft JhengHei Bold', 'MicrosoftJhengHei-Bold', 'Noto Sans CJK TC Bold', 'NotoSansCJKtc-Bold', 'Noto Sans TC Bold', 'NotoSansTC-Bold'].map((n) => `local("${n}")`).join(', ');
        const all = unicodeRange([...haveEn, ...haveZh]);
        const fallback = (local: string, weight: string) =>
          `@font-face {\n  font-family: "${CJK_FALLBACK_FAMILY}";\n  src: ${local};\n  font-weight: ${weight};\n  font-style: normal;\n  size-adjust: 100%;\n  ascent-override: ${pctOf(m.ascent / m.unitsPerEm)};\n  descent-override: ${pctOf(Math.abs(m.descent) / m.unitsPerEm)};\n  line-gap-override: ${pctOf(m.lineGap / m.unitsPerEm)};\n  unicode-range: ${all};\n}`;
        const css = [
          `/* 由 integrations/cjk-subset.ts 在 build 時產生：en 檔 ${haveEn.length} 字、zh 檔 ${haveZh.length} 字，來源 ${source} */`,
          ...(names.en ? [face(names.en, haveEn)] : []),
          ...(names.zh ? [face(names.zh, haveZh)] : []),
          fallback(localRegular, '400 600'),
          fallback(localBold, '700 900'),
        ].join('\n\n') + '\n';
        const cssName = `cjk-display.${sha8(css)}.css`;
        mkdirSync(join(out, 'fonts'), { recursive: true });
        if (woffEn) writeFileSync(join(out, 'fonts', names.en!), woffEn);
        if (woffZh) writeFileSync(join(out, 'fonts', names.zh!), woffZh);
        writeFileSync(join(out, 'fonts', cssName), css);

        // ④ 換掉 HTML 裡的佔位字串；沒有該檔（字集是空的）就拿掉對應的 preload 標籤
        let replaced = 0;
        const preload = (ph: string) => new RegExp(`<link rel="preload" href="${ph}"[^>]*>`, 'g');
        for (const f of pages) {
          let html = readFileSync(f, 'utf8');
          if (!html.includes('__ZH_FONT_') && !html.includes('__EN_FONT_')) continue;
          html = html.replaceAll(CJK_PLACEHOLDER.css, `/fonts/${cssName}`);
          html = names.zh ? html.replaceAll(CJK_PLACEHOLDER.woff2, `/fonts/${names.zh}`) : html.replace(preload(CJK_PLACEHOLDER.woff2), '');
          html = names.en ? html.replaceAll(CJK_PLACEHOLDER.woff2En, `/fonts/${names.en}`) : html.replace(preload(CJK_PLACEHOLDER.woff2En), '');
          writeFileSync(f, html);
          replaced++;
        }
        logger.info(`fonts/${[names.en, names.zh, cssName].filter(Boolean).join('、fonts/')}；${replaced} 頁換上檔名`);
      },
    },
  };
}
