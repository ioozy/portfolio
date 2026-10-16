/**
 * 中文標題字（源流明體 2 TW B）：build 完成後依「實際渲染出來的標題文字」子集化（spec 3.2；TS 6.2；D-T07）。
 *
 * 流程（`astro:build:done`）：
 *   1. 掃 dist 裡每一頁 HTML，收 .ff-display 元素的文字（src/lib/glyphs.ts）；中文頁、英文頁各自判斷哪些字西文字面接不住。
 *   2. 用 subset-font（harfbuzz WASM，不需要 Python）把 fonts-src/GenRyuMin2TW-B.otf 子集化成一檔 woff2，保留全部 OpenType 功能（直排的 vert 等）。
 *   3. 寫出 dist/fonts/GenRyuMin2TW-B.[hash].woff2 與 cjk-display.[hash].css（@font-face，font-display: swap；unicode-range 只列實際用到的碼位；
 *      另有 "GenRyuMin2 TW fallback"：本機明體套上這個字型的上下度量，載入前後行內位置不跳），
 *      再把所有 HTML 裡的佔位字串換成有雜湊的檔名。CSS 另成一檔而不是 inline：Astro 的 CSP 依 inline <style> 的內容算雜湊，build 後再改內容會被擋。
 *   4. 印出字數、大小與預算（超過 budgetKB 就 build 失敗，E-FONT-01）；Display 裡有字連中文標題字也沒有時印警告。
 * 開發模式（`astro dev`）：middleware 直接提供完整原始檔，不做子集化。
 * 沒有原始檔，或 site.config.ts 的 fonts.cjkSubset 是 false：什麼都不做，<head> 也不輸出這些標籤（src/components/Head.astro），標題用系統明體，版面不變（spec 3.2 的退路）。
 */
import type { AstroIntegration } from 'astro';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkitten';
import { fromBuffer } from '@capsizecss/unpack';
import subsetFont from 'subset-font';
import { cjkSource, CJK_FAMILY, CJK_FALLBACK_FAMILY, CJK_PLACEHOLDER, CJK_DEV, FONT_BUDGET_KB, ZH_EXCLUDED_RANGES, inRanges, unicodeRange } from '../src/lib/fonts.ts';
import { displayText, pageLang, cjkCodepoints } from '../src/lib/glyphs.ts';

export interface CjkSubsetOptions {
  /** site.config.ts 的 fonts.cjkSubset */
  enabled: boolean;
  /** 中文標題字的字重（B＝700，spec 3.1） */
  weight?: number;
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

/** 西文字面（Source Serif 4）實際有字形的碼位：中文頁還要去掉排除的標點（那些字落到中文標題字） */
function latinCoverage(root: string): { zh: Set<number>; en: Set<number> } {
  const cmap = (f: string) => new Set((create(readFileSync(join(root, 'src/fonts', f))) as unknown as FontLike).characterSet);
  const en = cmap('SourceSerif4-en-400-600.woff2');
  const zh = new Set([...cmap('SourceSerif4-zh-600.woff2')].filter((cp) => !inRanges(cp, ZH_EXCLUDED_RANGES)));
  return { zh, en };
}

export default function cjkSubset(options: CjkSubsetOptions): AstroIntegration {
  const source = cjkSource();
  const weight = options.weight ?? 700;
  let root = process.cwd();

  return {
    name: 'cjk-subset',
    hooks: {
      'astro:config:setup': ({ config, logger }) => {
        root = fileURLToPath(config.root);
        if (!options.enabled) logger.info('fonts.cjkSubset: false，中文標題改用系統明體');
        else if (!existsSync(resolve(root, source))) logger.warn(`找不到 ${source}，中文標題暫時用系統明體（把源流明體 2 TW B 的 .otf 放到這個路徑即可；授權 SIL OFL 1.1）`);
      },

      'astro:server:setup': ({ server }) => {
        if (!options.enabled || !existsSync(resolve(root, source))) return;
        server.middlewares.use(CJK_DEV.css, (_req, res) => {
          res.setHeader('content-type', 'text/css; charset=utf-8');
          res.end(`@font-face { font-family: "${CJK_FAMILY}"; src: url("${CJK_DEV.file}") format("opentype"); font-weight: ${weight}; font-style: normal; font-display: swap; }\n`);
        });
        server.middlewares.use(CJK_DEV.file, (_req, res) => {
          res.setHeader('content-type', 'font/otf');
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

        // ① 收字
        const pages = htmlFiles(out);
        const need = new Set<number>();
        for (const f of pages) {
          const html = readFileSync(f, 'utf8');
          const covered = pageLang(html) === 'zh' ? cover.zh : cover.en;
          for (const cp of cjkCodepoints(displayText(html), (c) => covered.has(c))) need.add(cp);
        }
        const wanted = [...need].sort((a, b) => a - b);
        const have = wanted.filter((cp) => font.hasGlyphForCodePoint(cp));
        const missing = wanted.filter((cp) => !font.hasGlyphForCodePoint(cp));
        if (missing.length) logger.warn(`標題用到但 ${source} 也沒有的字（會落到系統字型，字形不一致）：${missing.map((cp) => String.fromCodePoint(cp)).join('')}（${missing.map((cp) => `U+${cp.toString(16).toUpperCase()}`).join(' ')}）`);

        // ② 子集化（保留全部 OpenType 功能；name 表保留版權、商標、授權欄位）
        const woff2 = (await subsetFont(sourceBuf, String.fromCodePoint(...have), { targetFormat: 'woff2', preserveNameIds: [0, 7, 13, 14] })) as Buffer;
        const size = kb(woff2.length);
        const summary = `中文標題字 ${have.length} 字（${pages.length} 頁）· ${size} KB（預算 ${FONT_BUDGET_KB.cjk} KB，${FONT_BUDGET_KB.cjkWarn} KB 起警告）· ${Date.now() - t0} ms`;
        if (size > FONT_BUDGET_KB.cjk) throw new Error(`E-FONT-01 ${summary}。超過預算：把太長的標題改短（log 裡有字數），或把 site.config.ts 的 fonts.cjkSubset 設成 false（標題改用系統明體）`);
        if (size > FONT_BUDGET_KB.cjkWarn) logger.warn(`${summary}。接近預算`);
        else logger.info(summary);

        // ③ 輸出檔與 CSS
        const m = await fromBuffer(sourceBuf);
        const range = unicodeRange(have);
        const woffName = `GenRyuMin2TW-B.${sha8(woff2)}.woff2`;
        const fallbackLocal = [
          'Source Han Serif TC Bold', 'SourceHanSerifTC-Bold', 'Noto Serif CJK TC Bold', 'NotoSerifCJKtc-Bold', 'Noto Serif TC Bold', 'NotoSerifTC-Bold', 'Songti TC Bold', 'STSongti-TC-Bold', 'PMingLiU',
        ].map((n) => `local("${n}")`).join(', ');
        const css = [
          `/* 由 integrations/cjk-subset.ts 在 build 時產生：${have.length} 字，來源 ${source} */`,
          `@font-face {\n  font-family: "${CJK_FAMILY}";\n  src: url("/fonts/${woffName}") format("woff2");\n  font-weight: ${weight};\n  font-style: normal;\n  font-display: swap;\n  unicode-range: ${range};\n}`,
          // 漢字寬 1em、行高是不帶單位的數字，所以替換字型不改變行盒；備用面只對齊字形在行盒裡的上下位置
          `@font-face {\n  font-family: "${CJK_FALLBACK_FAMILY}";\n  src: ${fallbackLocal};\n  font-weight: ${weight};\n  font-style: normal;\n  size-adjust: 100%;\n  ascent-override: ${pctOf(m.ascent / m.unitsPerEm)};\n  descent-override: ${pctOf(Math.abs(m.descent) / m.unitsPerEm)};\n  line-gap-override: ${pctOf(m.lineGap / m.unitsPerEm)};\n  unicode-range: ${range};\n}`,
        ].join('\n\n') + '\n';
        const cssName = `cjk-display.${sha8(css)}.css`;
        mkdirSync(join(out, 'fonts'), { recursive: true });
        writeFileSync(join(out, 'fonts', woffName), woff2);
        writeFileSync(join(out, 'fonts', cssName), css);

        // ④ 換掉 HTML 裡的佔位字串
        let replaced = 0;
        for (const f of pages) {
          const html = readFileSync(f, 'utf8');
          if (!html.includes(CJK_PLACEHOLDER.css) && !html.includes(CJK_PLACEHOLDER.woff2)) continue;
          writeFileSync(f, html.replaceAll(CJK_PLACEHOLDER.css, `/fonts/${cssName}`).replaceAll(CJK_PLACEHOLDER.woff2, `/fonts/${woffName}`));
          replaced++;
        }
        logger.info(`fonts/${woffName}、fonts/${cssName}；${replaced} 頁換上檔名`);
      },
    },
  };
}
