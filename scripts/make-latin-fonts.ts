/**
 * 西文字型：fonts-src/latin 的 Latin 切片 → src/fonts 的 woff2，並產生 src/styles/fonts.css（@font-face 與備用字型的度量）。
 * 用法：npm run fonts:latin   （換字型檔或改字集時才跑；輸出檔進 repo，build 不重做）
 *       npm run fonts:latin -- --check   （不寫檔；輸出和 repo 裡的不同就 exit 1，tests/fonts-sources.test.ts 也跑這個）
 *
 * 做的事（Q-07 附、R-02、R-03；spec 3.2、AD 2.8）：
 *   1. 核對輸入檔的 sha256（fonts-src/sources.json）。
 *   2. 子集化到 LATIN_RANGES（subset-font，harfbuzz）；保留全部 OpenType 功能（tnum、lnum、onum、pnum、kern、liga…）與 name 表的版權、授權欄位。
 *   3. Source Serif 4 中文頁檔：字重軸鎖 600、保留 opsz；超過 FONT_BUDGET_KB.sourceSerifZh 就改用 opsz 最接近 20 的具名實例（靜態檔）。
 *      英文頁檔：字重軸 400–600、保留 opsz。真斜體：Text Italic 400，opsz 鎖在最接近 20 的具名實例。
 *      Libre Franklin（無襯線，2026-10-19 取代 Source Sans 3：字體樣張量測，委託人 Mac／iPhone）：字重軸 400–600 一檔（輸入是 Google Fonts 的 latin 切片，wght 100–900）。
 *      注意：Google Fonts 的 Libre Franklin 沒有 tnum／lnum／pnum 功能，預設數字是比例（不等寬）、等高；見 tests/fonts-sources.test.ts 的「已知缺口」。
 *   4. 量備用字型（Arial、Times New Roman）的度量覆寫，寫進 fonts.css；中文頁字面（"… ZH"）的 unicode-range 排除 ZH_EXCLUDED_RANGES。
 * 讀字型用 fontkitten 與 @capsizecss/unpack（都是 Astro 的相依套件；Astro 換掉它們時 tests/fonts.test.ts 會報錯）。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { create } from 'fontkitten';
import { fromBuffer } from '@capsizecss/unpack';
import subsetFont from 'subset-font';
import {
  FONT_BUDGET_KB, LATIN_RANGES, ZH_EXCLUDED_RANGES, SYSTEM_METRICS, closestInstance, expandRanges, inRanges, unicodeRange, fallbackOverrides,
  type FaceMetrics, type NamedInstances,
} from '../src/lib/fonts.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const IN_DIR = join(ROOT, 'fonts-src/latin');
const OUT_DIR = join(ROOT, 'src/fonts');
const CSS_FILE = join(ROOT, 'src/styles/fonts.css');

interface FontLike {
  characterSet: number[];
  namedVariations?: NamedInstances;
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
  const log: string[] = [];
  const files = new Map<string, Buffer>();

  /** 子集化並輸出 woff2；axes 是 subset-font 的 variationAxes（數字＝鎖定，{min,max}＝限縮） */
  const make = async (input: Buffer, axes?: Record<string, number | { min: number; max: number }>, format: 'woff2' | 'sfnt' = 'woff2') =>
    subsetFont(input, text, { targetFormat: format, preserveNameIds: KEEP_NAMES, ...(axes ? { variationAxes: axes } : {}) }) as Promise<Buffer>;

  const serifRoman = need('SourceSerif4-Roman-latin.woff2');
  const serifItalic = need('SourceSerif4-Italic-400-latin.woff2');
  const sansRoman = need('LibreFranklin-Roman-latin.woff2');

  // ① Source Serif 4 中文頁：wght 鎖 600
  {
    const kept = await make(serifRoman, { wght: 600 });
    let out = kept;
    let how = `保留 opsz 軸 ${kb(kept.length)} KB`;
    if (kb(kept.length) > FONT_BUDGET_KB.sourceSerifZh) {
      const named = open(serifRoman).namedVariations ?? {};
      const at600 = Object.fromEntries(Object.entries(named).filter(([, c]) => c.wght === 600));
      const pick = closestInstance(at600, 'opsz', 20);
      if (!pick) throw new Error('Source Serif 4 沒有 wght 600 的具名實例可選（fvar）');
      out = await make(serifRoman, { wght: 600, opsz: pick.value });
      how += ` > 預算 ${FONT_BUDGET_KB.sourceSerifZh} KB → 退路：具名實例 ${pick.name}（opsz ${pick.value}，靜態）${kb(out.length)} KB`;
    }
    files.set('SourceSerif4-zh-600.woff2', out);
    log.push(`SourceSerif4-zh-600.woff2：${how}`);
  }
  // ② Source Serif 4 英文頁：wght 400–600；opsz 保留，超過英文頁的上限就和中文頁同一條退路（opsz 鎖在最接近 20 的具名實例，字重軸仍是 400–600）
  {
    const kept = await make(serifRoman, { wght: { min: 400, max: 600 } });
    let out = kept;
    let how = `wght 400–600、保留 opsz 軸 ${kb(kept.length)} KB`;
    if (kb(kept.length) > FONT_BUDGET_KB.sourceSerifEn) {
      const named = open(serifRoman).namedVariations ?? {};
      const pick = closestInstance(Object.fromEntries(Object.entries(named).filter(([, c]) => c.wght === 400)), 'opsz', 20);
      if (!pick) throw new Error('Source Serif 4 沒有 wght 400 的具名實例可選（fvar）');
      out = await make(serifRoman, { wght: { min: 400, max: 600 }, opsz: pick.value });
      how += ` > 上限 ${FONT_BUDGET_KB.sourceSerifEn} KB → 退路：opsz 鎖在 ${pick.name}（opsz ${pick.value}），wght 400–600 保留 ${kb(out.length)} KB`;
    }
    files.set('SourceSerif4-en-400-600.woff2', out);
    log.push(`SourceSerif4-en-400-600.woff2：${how}`);
  }
  // ③ 真斜體（Text Italic 400）：opsz 鎖在最接近 20 的具名實例
  {
    const named = open(serifItalic).namedVariations ?? {};
    const pick = closestInstance(named, 'opsz', 20);
    if (!pick) throw new Error('Source Serif 4 Italic 沒有 opsz 的具名實例（fvar）');
    files.set('SourceSerif4-Italic-400.woff2', await make(serifItalic, { opsz: pick.value }));
    log.push(`SourceSerif4-Italic-400.woff2：具名實例 ${pick.name}（opsz ${pick.value}，靜態）${kb(files.get('SourceSerif4-Italic-400.woff2')!.length)} KB`);
  }
  // ④ Libre Franklin：wght 400–600
  files.set('LibreFranklin-400-600.woff2', await make(sansRoman, { wght: { min: 400, max: 600 } }));
  log.push(`LibreFranklin-400-600.woff2：wght 400–600 ${kb(files.get('LibreFranklin-400-600.woff2')!.length)} KB`);

  // 備用字型的度量：在靜態實例上量（可變軸取預設會量到 wght 200 之類，不是實際用到的字重）
  const measure = async (input: Buffer, axes: Record<string, number>): Promise<FaceMetrics> => {
    const m = await fromBuffer(await make(input, axes, 'sfnt'));
    return { ascent: m.ascent, descent: m.descent, lineGap: m.lineGap, unitsPerEm: m.unitsPerEm, xWidthAvg: m.xWidthAvg };
  };
  const serifOpsz = closestInstance(open(serifRoman).namedVariations ?? {}, 'opsz', 20)!.value;
  const italicOpsz = closestInstance(open(serifItalic).namedVariations ?? {}, 'opsz', 20)!.value;
  const m = {
    sans400: await measure(sansRoman, { wght: 400 }),
    sans600: await measure(sansRoman, { wght: 600 }),
    serif400: await measure(serifRoman, { wght: 400, opsz: serifOpsz }),
    serif600: await measure(serifRoman, { wght: 600, opsz: serifOpsz }),
    italic: await measure(serifItalic, { opsz: italicOpsz }),
  };

  // 各檔實際有字形的碼位（unicode-range 用實際的，不用申請的）
  const cmap = (name: string) => new Set(open(files.get(name)!).characterSet.filter((cp) => cp !== 0xffff)); // U+FFFF 是 cmap format 4 的結尾標記，不是字形
  const asked = new Set(expandRanges(LATIN_RANGES));
  const sansCp = cmap('LibreFranklin-400-600.woff2');
  const serifZhCp = cmap('SourceSerif4-zh-600.woff2');
  const serifEnCp = cmap('SourceSerif4-en-400-600.woff2');
  const italicCp = cmap('SourceSerif4-Italic-400.woff2');
  for (const [name, set] of [['LibreFranklin-400-600', sansCp], ['SourceSerif4-zh-600', serifZhCp], ['SourceSerif4-en-400-600', serifEnCp], ['SourceSerif4-Italic-400', italicCp]] as const) {
    for (const cp of set) if (!asked.has(cp)) throw new Error(`${name} 有申請範圍外的碼位 U+${cp.toString(16)}`);
    if (![...'AZaz09'].every((c) => set.has(c.codePointAt(0)!))) throw new Error(`${name} 缺基本拉丁字母或數字`);
  }
  const zh = (set: Set<number>) => [...set].filter((cp) => !inRanges(cp, ZH_EXCLUDED_RANGES));

  /* ───────── fonts.css ───────── */
  const FALLBACK_LOCAL = {
    sans: { normal: 'local("Arial"), local("Roboto")', bold: 'local("Arial Bold"), local("Arial-BoldMT"), local("Roboto Bold")' },
    serif: { normal: 'local("Times New Roman"), local("TimesNewRomanPSMT")', bold: 'local("Times New Roman Bold"), local("TimesNewRomanPS-BoldMT")', italic: 'local("Times New Roman Italic"), local("TimesNewRomanPS-ItalicMT")' },
  };
  const rows = (o: Record<string, string | undefined>) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  const face = (family: string, o: Record<string, string | undefined>) => `@font-face {\n  font-family: "${family}";\n${rows(o)}\n}`;
  const web = (family: string, file: string, weight: string, range: string, style = 'normal') =>
    face(family, { src: `url("../fonts/${file}") format("woff2")`, 'font-weight': weight, 'font-style': style, 'font-display': 'swap', 'unicode-range': range });
  const fb = (family: string, local: string, weight: string, metrics: FaceMetrics, system: FaceMetrics, range: string, style = 'normal') => {
    const o = fallbackOverrides(metrics, system);
    return face(family, { src: local, 'font-weight': weight, 'font-style': style, 'size-adjust': o.sizeAdjust, 'ascent-override': o.ascent, 'descent-override': o.descent, 'line-gap-override': o.lineGap, 'unicode-range': range });
  };

  const rSans = unicodeRange(sansCp), rSansZh = unicodeRange(zh(sansCp));
  const rSerifEn = unicodeRange(serifEnCp), rSerifZh = unicodeRange(zh(serifZhCp)), rItalic = unicodeRange(italicCp);
  const S = SYSTEM_METRICS;
  const header = [
    '/*',
    ' * 西文字型的 @font-face 與備用字型的度量。由 scripts/make-latin-fonts.ts 產生，不要手改（改 src/lib/fonts.ts 的字集或換字型檔後重跑 npm run fonts:latin）。',
    ' * 字族名與堆疊的用法見 tokens.css 的 --font-latin-*；字型的取得、授權見 fonts-src/sources.json。',
    ' *   "Source Serif 4"／"Libre Franklin"：完整字面（英文頁）。"… ZH"：中文頁字面，unicode-range 排除 U+00B7、U+2014、U+2018–201D、U+2026（AD R-02），這些標點落到中文字型。',
    ' *   "… fallback"：本機 Arial／Times New Roman，用 size-adjust 與 ascent／descent／line-gap-override 對齊網頁字型的度量（capsize 算式），',
    ' *   字型載入前後的版面不跳動；unicode-range 與對應的網頁字面相同。',
    ' */',
  ].join('\n');
  const groups = [
    ['/* Libre Franklin：wght 400–600 一檔 */', [
      web('Libre Franklin', 'LibreFranklin-400-600.woff2', '400 600', rSans),
      web('Libre Franklin ZH', 'LibreFranklin-400-600.woff2', '400 600', rSansZh),
      fb('Libre Franklin fallback', FALLBACK_LOCAL.sans.normal, '400', m.sans400, S.Arial, rSans),
      fb('Libre Franklin fallback', FALLBACK_LOCAL.sans.bold, '600', m.sans600, S['Arial Bold'], rSans),
      fb('Libre Franklin ZH fallback', FALLBACK_LOCAL.sans.normal, '400', m.sans400, S.Arial, rSansZh),
      fb('Libre Franklin ZH fallback', FALLBACK_LOCAL.sans.bold, '600', m.sans600, S['Arial Bold'], rSansZh),
    ]],
    ['/* Source Serif 4：英文頁 wght 400–600＋opsz；中文頁只有 600（opsz 鎖定，見 make-latin-fonts.ts 的預算退路）；真斜體另一檔 */', [
      web('Source Serif 4', 'SourceSerif4-en-400-600.woff2', '400 600', rSerifEn),
      web('Source Serif 4', 'SourceSerif4-Italic-400.woff2', '400', rItalic, 'italic'),
      web('Source Serif 4 ZH', 'SourceSerif4-zh-600.woff2', '600', rSerifZh),
      fb('Source Serif 4 fallback', FALLBACK_LOCAL.serif.normal, '400', m.serif400, S['Times New Roman'], rSerifEn),
      fb('Source Serif 4 fallback', FALLBACK_LOCAL.serif.bold, '600', m.serif600, S['Times New Roman Bold'], rSerifEn),
      fb('Source Serif 4 fallback', FALLBACK_LOCAL.serif.italic, '400', m.italic, S['Times New Roman'], rItalic, 'italic'),
      fb('Source Serif 4 ZH fallback', FALLBACK_LOCAL.serif.bold, '600', m.serif600, S['Times New Roman Bold'], rSerifZh),
    ]],
  ] as const;
  const css = `${header}\n\n${groups.map(([title, faces]) => `${title}\n${faces.join('\n\n')}`).join('\n\n')}\n`;

  for (const [name, buf] of files) log.push(`  ${name}：${kb(buf.length)} KB，${open(buf).characterSet.length} 個碼位`);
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
