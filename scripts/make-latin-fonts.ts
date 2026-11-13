/**
 * 西文字型：fonts-src/latin 的上游檔 → src/fonts 的 woff2，並產生 src/styles/fonts.css（@font-face 與備用字型的度量）。
 * 用法：npm run fonts:latin   （換字型檔或改字集時才跑；輸出檔進 repo，build 不重做）
 *       npm run fonts:latin -- --check   （不寫檔；輸出和 repo 裡的不同就 exit 1，tests/fonts-sources.test.ts 也跑這個）
 *
 * 做的事（視覺方向定案 D-C19、D-C22；R-02、R-03；spec 3.2）：
 *   1. 核對輸入檔的 sha256（fonts-src/sources.json）。
 *   2. 子集化到 LATIN_RANGES（subset-font，harfbuzz）；保留全部 OpenType 功能與 name 表的版權、授權欄位。
 *      Instrument Sans（正體、斜體）：保留 wdth 75–100、wght 400–700 兩軸（正文 100／400–700，英文大字與標籤用 75 的窄體）。
 *      Allura：靜態字型，只取裝飾字集（只用在 ≥26px 的草寫；D-C36 取代 Ballet）。只保留瀏覽器預設開啟的 OpenType 功能（DEFAULT_FEATURES）：
 *        Allura 的花飾、替代字（salt、swsh、ss01…）佔了檔案的七成（48 KB → 14 KB），網站沒有任何 CSS 會叫出它們（tests/fonts-sources.test.ts 守住）。
 *      Departure Mono：輸入檔已經是子集（ab2 樣稿的檔，上游原檔沒抓到），原樣複製。
 *   3. 量備用字型（Arial）的度量覆寫，寫進 fonts.css；中文頁字面（"… ZH"）的 unicode-range 排除 ZH_EXCLUDED_RANGES。
 *   中文字（Chiron GoRound TC）不在這裡：build 時依全站實際用字子集化（integrations/cjk-subset.ts）。
 * 讀字型用 fontkitten 與 @capsizecss/unpack（都是 Astro 的相依套件；Astro 換掉它們時 tests/fonts.test.ts 會報錯）。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { create } from 'fontkitten';
import { fromBuffer } from '@capsizecss/unpack';
import subsetFont from 'subset-font';
import { LATIN_RANGES, DECOR_RANGES, DEFAULT_FEATURES, ZH_EXCLUDED_RANGES, SYSTEM_METRICS, expandRanges, inRanges, unicodeRange, fallbackOverrides, type FaceMetrics } from '../src/lib/fonts.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const IN_DIR = join(ROOT, 'fonts-src/latin');
const OUT_DIR = join(ROOT, 'src/fonts');
const CSS_FILE = join(ROOT, 'src/styles/fonts.css');

interface FontLike {
  characterSet: number[];
  variationAxes?: Record<string, { min: number; max: number; default: number }>;
}
const open = (buf: Buffer): FontLike => create(buf) as unknown as FontLike;
const kb = (n: number) => Math.round((n / 1024) * 10) / 10;
const KEEP_NAMES = [0, 7, 13, 14]; // 版權、商標、授權說明、授權網址（OFL 要求隨檔保留版權與授權聲明）

export interface Built {
  files: Map<string, Buffer>;
  css: string;
  log: string[];
}

interface Source {
  file: string;
  sha256: string;
}

function loadSources(): Map<string, Buffer> {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'fonts-src/sources.json'), 'utf8')) as { latin: Source[] };
  const out = new Map<string, Buffer>();
  for (const s of manifest.latin) {
    const buf = readFileSync(join(IN_DIR, s.file));
    const got = createHash('sha256').update(buf).digest('hex');
    if (got !== s.sha256) throw new Error(`${s.file} 的 sha256 ${got} 和 fonts-src/sources.json 不同；換了輸入檔的話先更新 sources.json（出處、授權）`);
    out.set(s.file, buf);
  }
  return out;
}

export async function buildLatin(): Promise<Built> {
  const src = loadSources();
  const need = (name: string) => src.get(name) ?? (() => { throw new Error(`fonts-src/sources.json 沒有 ${name}`); })();
  const text = String.fromCodePoint(...expandRanges(LATIN_RANGES));
  const decor = String.fromCodePoint(...expandRanges(DECOR_RANGES));
  const log: string[] = [];
  const files = new Map<string, Buffer>();

  /** 子集化並輸出 woff2；axes 是 subset-font 的 variationAxes（{min,max}＝限縮）；features 有給就只保留這些 OpenType 功能 */
  const make = async (input: Buffer, axes?: Record<string, number | { min: number; max: number }>, format: 'woff2' | 'sfnt' = 'woff2', chars = text, features?: readonly string[]) =>
    subsetFont(input, chars, { targetFormat: format, preserveNameIds: KEEP_NAMES, ...(axes ? { variationAxes: axes } : {}), ...(features ? { keepFeatures: [...features] } : {}) }) as Promise<Buffer>;

  const sansRoman = need('InstrumentSans-wdth-wght.ttf');
  const sansItalic = need('InstrumentSans-Italic-wdth-wght.ttf');
  const allura = need('Allura-Regular.ttf');
  const departure = need('DepartureMono-subset.woff2');
  const SANS_AXES = { wght: { min: 400, max: 700 }, wdth: { min: 75, max: 100 } };

  files.set('InstrumentSans.woff2', await make(sansRoman, SANS_AXES));
  files.set('InstrumentSans-Italic.woff2', await make(sansItalic, SANS_AXES, 'woff2', decor));
  files.set('Allura.woff2', await make(allura, undefined, 'woff2', decor, DEFAULT_FEATURES));
  files.set('DepartureMono.woff2', departure);
  for (const [name, buf] of files) log.push(`${name}：${kb(buf.length)} KB`);

  // 備用字型的度量：在靜態實例上量（可變軸取預設會量到最細的字重，不是實際用到的 400 與 700）
  const measure = async (input: Buffer, axes: Record<string, number>): Promise<FaceMetrics> => {
    const m = await fromBuffer(await make(input, axes, 'sfnt'));
    return { ascent: m.ascent, descent: m.descent, lineGap: m.lineGap, unitsPerEm: m.unitsPerEm, xWidthAvg: m.xWidthAvg };
  };
  const m = {
    reg: await measure(sansRoman, { wght: 400, wdth: 100 }),
    bold: await measure(sansRoman, { wght: 700, wdth: 100 }),
    italic: await measure(sansItalic, { wght: 400, wdth: 100 }),
    italicBold: await measure(sansItalic, { wght: 700, wdth: 100 }),
    bold75: await measure(sansRoman, { wght: 700, wdth: 75 }),
    italicBold75: await measure(sansItalic, { wght: 700, wdth: 75 }),
  };

  // 各檔實際有字形的碼位（unicode-range 用實際的，不用申請的）
  const cmap = (name: string) => new Set(open(files.get(name)!).characterSet.filter((cp) => cp !== 0xffff)); // U+FFFF 是 cmap format 4 的結尾標記，不是字形
  const asked = new Set(expandRanges(LATIN_RANGES));
  const askedDecor = new Set(expandRanges(DECOR_RANGES));
  const romanCp = cmap('InstrumentSans.woff2');
  const italicCp = cmap('InstrumentSans-Italic.woff2');
  const alluraCp = cmap('Allura.woff2');
  const monoCp = cmap('DepartureMono.woff2');
  for (const [name, set, ask] of [['InstrumentSans', romanCp, asked], ['InstrumentSans-Italic', italicCp, askedDecor], ['Allura', alluraCp, askedDecor]] as const) {
    for (const cp of set) if (!ask.has(cp)) throw new Error(`${name} 有申請範圍外的碼位 U+${cp.toString(16)}`);
    if (![...'AZaz09'].every((c) => set.has(c.codePointAt(0)!))) throw new Error(`${name} 缺基本拉丁字母或數字`);
  }
  const zh = (set: Set<number>) => [...set].filter((cp) => !inRanges(cp, ZH_EXCLUDED_RANGES));

  /* ───────── fonts.css ───────── */
  const rows = (o: Record<string, string | undefined>) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  const face = (family: string, o: Record<string, string | undefined>) => `@font-face {\n  font-family: "${family}";\n${rows(o)}\n}`;
  const web = (family: string, file: string, range: string, o: { weight: string; stretch?: string; style?: string }) =>
    face(family, { src: `url("../fonts/${file}") format("woff2")`, 'font-weight': o.weight, 'font-stretch': o.stretch, 'font-style': o.style ?? 'normal', 'font-display': 'swap', 'unicode-range': range });
  const fb = (family: string, local: string, weight: string, metrics: FaceMetrics, system: FaceMetrics, range: string, style = 'normal', stretch = '100%') => {
    const o = fallbackOverrides(metrics, system);
    return face(family, { src: local, 'font-weight': weight, 'font-stretch': stretch, 'font-style': style, 'size-adjust': o.sizeAdjust, 'ascent-override': o.ascent, 'descent-override': o.descent, 'line-gap-override': o.lineGap, 'unicode-range': range });
  };
  const LOCAL = {
    reg: 'local("Arial"), local("Roboto")',
    bold: 'local("Arial Bold"), local("Arial-BoldMT"), local("Roboto Bold")',
    italic: 'local("Arial Italic"), local("Arial-ItalicMT"), local("Roboto Italic")',
    italicBold: 'local("Arial Bold Italic"), local("Arial-BoldItalicMT"), local("Roboto Bold Italic")',
  };
  const S = SYSTEM_METRICS;
  const rRoman = unicodeRange(romanCp), rRomanZh = unicodeRange(zh(romanCp));
  const rItalic = unicodeRange(italicCp), rItalicZh = unicodeRange(zh(italicCp));
  const W = { weight: '400 700', stretch: '75% 100%' };

  const header = [
    '/*',
    ' * 西文字型的 @font-face 與備用字型的度量。由 scripts/make-latin-fonts.ts 產生，不要手改（改 src/lib/fonts.ts 的字集或換字型檔後重跑 npm run fonts:latin）。',
    ' * 字族名與堆疊的用法見 tokens.css 的 --font-*；字型的取得、授權見 fonts-src/sources.json。',
    ' *   "Instrument Sans"：完整字面（英文頁）。"Instrument Sans ZH"：中文頁字面，unicode-range 排除 U+00B7、U+2014、U+2018–201D、U+2026（AD R-02），這些標點落到中文字（Chiron），維持全形、置中。',
    ' *   "… fallback"：本機 Arial，用 size-adjust 與 ascent／descent／line-gap-override 對齊網頁字型的度量（capsize 算式；100% 面量 wdth 100，75% 粗體面量 wdth 75），',
    ' *   字型載入前後的版面不跳動；unicode-range 與對應的網頁字面相同。Allura、Departure Mono 只用在裝飾與註記，沒有備用面。',
    ' *   中文字（Chiron GoRound TC）的 @font-face 在 build 時由 integrations/cjk-subset.ts 產生，不在這裡。',
    ' */',
  ].join('\n');
  const groups = [
    ['/* Instrument Sans：wdth 75–100、wght 400–700，正體與斜體各一檔 */', [
      web('Instrument Sans', 'InstrumentSans.woff2', rRoman, W),
      web('Instrument Sans', 'InstrumentSans-Italic.woff2', rItalic, { ...W, style: 'italic' }),
      web('Instrument Sans ZH', 'InstrumentSans.woff2', rRomanZh, W),
      web('Instrument Sans ZH', 'InstrumentSans-Italic.woff2', rItalicZh, { ...W, style: 'italic' }),
      fb('Instrument Sans fallback', LOCAL.reg, '400', m.reg, S.Arial, rRoman),
      fb('Instrument Sans fallback', LOCAL.bold, '700', m.bold, S['Arial Bold'], rRoman),
      fb('Instrument Sans fallback', LOCAL.bold, '700', m.bold75, S['Arial Bold'], rRoman, 'normal', '75%'),
      fb('Instrument Sans fallback', LOCAL.italic, '400', m.italic, S.Arial, rItalic, 'italic'),
      fb('Instrument Sans fallback', LOCAL.italicBold, '700', m.italicBold, S['Arial Bold'], rItalic, 'italic'),
      fb('Instrument Sans fallback', LOCAL.italicBold, '700', m.italicBold75, S['Arial Bold'], rItalic, 'italic', '75%'),
      fb('Instrument Sans ZH fallback', LOCAL.reg, '400', m.reg, S.Arial, rRomanZh),
      fb('Instrument Sans ZH fallback', LOCAL.bold, '700', m.bold, S['Arial Bold'], rRomanZh),
      fb('Instrument Sans ZH fallback', LOCAL.italic, '400', m.italic, S.Arial, rItalicZh, 'italic'),
      fb('Instrument Sans ZH fallback', LOCAL.italicBold, '700', m.italicBold, S['Arial Bold'], rItalicZh, 'italic'),
    ]],
    ['/* Allura：草寫，只用在 ≥26px 的字（D-C36：取代 Ballet，字形較清楚） */', [
      web('Allura', 'Allura.woff2', unicodeRange(alluraCp), { weight: '400' }),
    ]],
    ['/* Departure Mono：技術註記、視窗標題列、按鈕上的數字 */', [
      web('Departure Mono', 'DepartureMono.woff2', unicodeRange(monoCp), { weight: '400' }),
    ]],
  ] as const;
  const css = `${header}\n\n${groups.map(([title, faces]) => `${title}\n${faces.join('\n\n')}`).join('\n\n')}\n`;

  for (const [name, buf] of files) log.push(`  ${name}：${open(buf).characterSet.length} 個碼位`);
  log.push(`  備用字型度量（量在靜態實例上）：${Object.entries(m).map(([k, v]) => `${k} 字寬 ${v.xWidthAvg}/${v.unitsPerEm}、上 ${v.ascent}、下 ${v.descent}、行距 ${v.lineGap}`).join('；')}`);
  return { files, css, log };
}

async function main() {
  const check = process.argv.includes('--check');
  const built = await buildLatin();
  for (const line of built.log) console.log(`[make-latin-fonts] ${line}`);
  const diffs: string[] = [];
  if (!check) mkdirSync(OUT_DIR, { recursive: true });
  for (const [name, buf] of built.files) {
    const p = join(OUT_DIR, name);
    if (check) {
      if (!existsSync(p) || !readFileSync(p).equals(buf)) diffs.push(`src/fonts/${name}`);
    } else writeFileSync(p, buf);
  }
  if (check) {
    if (!existsSync(CSS_FILE) || readFileSync(CSS_FILE, 'utf8') !== built.css) diffs.push('src/styles/fonts.css');
    if (diffs.length) {
      console.error(`[make-latin-fonts] 和 repo 裡的不同：${diffs.join('、')}。跑 npm run fonts:latin 重新產生`);
      process.exit(1);
    }
    console.log('[make-latin-fonts] 輸出和 repo 裡的一致');
  } else {
    writeFileSync(CSS_FILE, built.css);
    console.log(`[make-latin-fonts] 已寫入 src/fonts（${built.files.size} 檔）與 src/styles/fonts.css`);
  }
}

if (process.argv[1] && new URL(`file://${process.argv[1]}`).pathname === new URL(import.meta.url).pathname) await main();
