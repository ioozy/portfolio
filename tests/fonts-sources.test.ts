// 字型的出處、產生方式與 @font-face（scripts/make-latin-fonts.ts、fonts-src/sources.json、src/styles/fonts.css）。D-C19：組 2。
// 這些檔進 repo 之後，不能默默漂掉：輸入檔的雜湊、輸出能不能重現、@font-face 和 tokens 的字族堆疊對不對、授權隨檔保留、spec 要的 OpenType 功能還在不在。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { create } from 'fontkitten';
import * as fontverter from 'fontverter';
import { buildLatin } from '../scripts/make-latin-fonts.ts';
import { checkFileBudgets, checkPageTotals, ZH_EXCLUDED_RANGES, inRanges, DEFAULT_FEATURES } from '../src/lib/fonts.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url));
/** src 底下所有會寫 CSS 的檔（.css、.astro） */
const walkCss = (d = 'src'): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? walkCss(`${d}/${f}`) : /\.(css|astro)$/.test(f) ? [`${d}/${f}`] : []));
const text = (f: string) => read(f).toString('utf8');

/** fontkitten 的型別只宣告 Font | FontCollection；測試用到的欄位 */
interface TestFont {
  variationAxes?: Record<string, { min: number; max: number; default: number; name: string }>;
  glyphForCodePoint(cp: number): { advanceWidth: number; bbox: { maxY: number } };
  name?: { records?: Record<string, { en?: string } | undefined> };
}
const open = (f: string) => create(read(`src/fonts/${f}`)) as unknown as TestFont;

interface Source { file: string; sha256: string; license: string; copyright: string; url: string | null; upstream: string; family: string }
const manifest = JSON.parse(text('fonts-src/sources.json')) as { cjk: Source; latin: Source[] };
const OUT = readdirSync(new URL('../src/fonts/', import.meta.url)).filter((f) => f.endsWith('.woff2')).sort();

test('輸入檔的 sha256＝fonts-src/sources.json；每個都有上游、授權標示（Chiron、Instrument Sans、Allura：SIL OFL 1.1；Departure Mono：MIT）與隨附的授權全文', () => {
  assert.equal(manifest.latin.length, 4);
  for (const s of [manifest.cjk, ...manifest.latin]) {
    const path = s === manifest.cjk ? `fonts-src/${s.file}` : `fonts-src/latin/${s.file}`;
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), s.sha256, s.file);
    assert.match(s.license, /OFL 1\.1|MIT/);
    assert.match(s.upstream, /^https:\/\/github\.com\//);
    assert.ok(s.copyright.length > 20, `${s.file} 的版權聲明`);
    // 授權全文在 fonts-src/licenses（字型檔進 repo、也隨 OFL 的要求保留聲明）
    const licenseFile = s.license.match(/fonts-src\/licenses\/([\w.-]+\.txt)/)?.[1];
    assert.ok(licenseFile && existsSync(new URL(`../fonts-src/licenses/${licenseFile}`, import.meta.url)), `${s.file} 的授權全文檔`);
  }
  // 取得網址只能是 raw.githubusercontent.com（其餘來源被擋，沒有繞過）；Departure Mono 的原檔取得不到，url 是 null 並在 retrievedFrom 說明
  for (const s of [manifest.cjk, ...manifest.latin].filter((x) => x.url)) assert.match(s.url!, /^https:\/\/raw\.githubusercontent\.com\//);
  const dm = manifest.latin.find((s) => s.family === 'Departure Mono')!;
  assert.equal(dm.url, null);
  assert.match(dm.license, /MIT/);
});

test('舊字型（Source Serif 4、Libre Franklin、GenRyuMin）已移除：repo 裡沒有檔、字族名沒有出現在 src', () => {
  const all = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? all(p) : [p]; });
  const names = all('fonts-src').concat(all('src/fonts'));
  assert.deepEqual(names.filter((f) => /GenRyuMin|SourceSerif|LibreFranklin|SourceSans/i.test(f)), []);
  const srcText = all('src').filter((f) => /\.(css|astro|ts)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  // 字族名只會以引號出現在 font-family／@font-face（說明文字裡提到舊字型的歷史不算）
  assert.doesNotMatch(srcText, /["'](GenRyuMin2? ?TW|Source Serif 4|Libre Franklin|Source Sans 3)/);
});

test('輸出檔和 @font-face 能由輸入檔重現（npm run fonts:latin -- --check 的同一件事）', async () => {
  const built = await buildLatin();
  assert.deepEqual([...built.files.keys()].sort(), OUT);
  for (const [name, buf] of built.files) assert.ok(read(`src/fonts/${name}`).equals(buf), `${name} 和輸入檔產生的不同；跑 npm run fonts:latin`);
  assert.equal(text('src/styles/fonts.css'), built.css);
});

test('輸出檔仍帶版權聲明（OFL 要求隨檔保留；Instrument Sans、Allura 另帶授權網址）', () => {
  for (const f of OUT) {
    const rec = open(f).name?.records ?? {};
    const en = (r: { en?: string } | undefined) => String(r?.en ?? '');
    if (f.startsWith('Departure')) {
      assert.match(en(rec.copyright), /Helena Zhang/, `${f} 的版權欄位`);
      continue;
    }
    assert.match(en(rec.copyright), f.startsWith('Allura') ? /Allura Project Authors/ : /Instrument Sans Project Authors/, `${f} 的版權欄位`);
    assert.match(en(rec.licenseURL), /scripts\.sil\.org\/OFL|openfontlicense\.org/, `${f} 的授權網址`);
  }
});

/** 從 sfnt 讀 GSUB／GPOS 的功能標籤（fontkitten 沒有排版功能，所以直接讀表頭） */
function featureTags(sfnt: Buffer, table: 'GSUB' | 'GPOS'): string[] {
  const n = sfnt.readUInt16BE(4);
  for (let i = 0; i < n; i++) {
    const rec = 12 + i * 16;
    if (sfnt.toString('ascii', rec, rec + 4) !== table) continue;
    const base = sfnt.readUInt32BE(rec + 8);
    const list = base + sfnt.readUInt16BE(base + 6);
    const count = sfnt.readUInt16BE(list);
    return Array.from({ length: count }, (_, k) => sfnt.toString('ascii', list + 2 + k * 6, list + 6 + k * 6));
  }
  return [];
}

test('網站 CSS 依賴的數字功能：Instrument Sans（正體、斜體）有 tnum（等寬數字）、pnum、kern，預設數字等高；Departure Mono 是等寬', async () => {
  const sfnt = async (f: string) => (await fontverter.convert(read(`src/fonts/${f}`), 'sfnt')) as Buffer;
  for (const f of ['InstrumentSans.woff2', 'InstrumentSans-Italic.woff2']) {
    const b = await sfnt(f);
    assert.ok(featureTags(b, 'GSUB').includes('tnum'), `${f} 缺 tnum（base.css 的 .ff-ui tabular-nums：表 1、讀數、卡片數據的數字欄逐位對齊）`);
    assert.ok(featureTags(b, 'GSUB').includes('pnum'), `${f} 缺 pnum（base.css 的 proportional-nums）`);
    assert.ok(featureTags(b, 'GPOS').includes('kern'), `${f} 缺 kern`);
    const font = open(f);
    const glyph = (c: string) => font.glyphForCodePoint(c.codePointAt(0)!);
    const one = glyph('1').bbox.maxY;
    const cap = glyph('H').bbox.maxY;
    assert.ok(Math.abs(one - cap) / cap < 0.04, `${f} 的預設數字不是等高（1 高 ${one}，H 高 ${cap}）`);
  }
  const dm = open('DepartureMono.woff2');
  assert.equal(new Set([...'0123456789'].map((c) => dm.glyphForCodePoint(c.codePointAt(0)!).advanceWidth)).size, 1, 'Departure Mono 的數字要等寬');
});

test('可變軸：Instrument Sans 正體與斜體是 wdth 75–100＋wght 400–700；Allura、Departure Mono 是靜態', () => {
  const axes = (f: string) => open(f).variationAxes;
  const sans = { wdth: { name: 'Width', min: 75, default: 100, max: 100 }, wght: { name: 'Weight', min: 400, default: 400, max: 700 } };
  assert.deepEqual(axes('InstrumentSans.woff2'), sans);
  assert.deepEqual(axes('InstrumentSans-Italic.woff2'), sans);
  assert.deepEqual(Object.keys(axes('Allura.woff2') ?? {}), []);
  assert.deepEqual(Object.keys(axes('DepartureMono.woff2') ?? {}), []);
});

test('預算：目前的檔案都在預算內；各頁合計（不含 build 才產生的中文字）', () => {
  const files = OUT.map((f) => ({ file: f, kb: Math.round((read(`src/fonts/${f}`).length / 1024) * 10) / 10 }));
  assert.deepEqual(checkFileBudgets(files), []);
  const { problems } = checkPageTotals(files);
  assert.deepEqual(problems, []);
});

/* ───────── fonts.css 與 tokens.css 的對應 ───────── */
const css = text('src/styles/fonts.css');
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => {
  const get = (k: string) => m[1].match(new RegExp(`${k}:\\s*([^;]+);`))?.[1].trim();
  return { family: get('font-family')!.replace(/"/g, ''), src: get('src')!, weight: get('font-weight')!, style: get('font-style')!, stretch: get('font-stretch'), range: get('unicode-range'), display: get('font-display'), sizeAdjust: get('size-adjust') };
});

const cps = (range: string): number[] => range.split(',').flatMap((p) => {
  const [a, b] = p.trim().replace('U+', '').split('-').map((h) => Number.parseInt(h, 16));
  return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i);
});

test('fonts.css：每個網頁字面都是 swap、指向 src/fonts 裡存在的檔；備用字面有度量覆寫、unicode-range 和對應的網頁字面一樣', () => {
  const web = faces.filter((f) => f.src.startsWith('url('));
  const fallback = faces.filter((f) => f.src.startsWith('local('));
  assert.equal(web.length, 6, '網頁字面：Instrument Sans（正體、斜體）、Instrument Sans ZH（正體、斜體）、Allura、Departure Mono');
  for (const f of web) {
    assert.equal(f.display, 'swap', `${f.family} 要 font-display: swap`);
    const file = f.src.match(/url\("\.\.\/fonts\/([^"]+)"\)/)?.[1];
    assert.ok(file && OUT.includes(file), `${f.family} 指向不存在的檔 ${file}`);
  }
  assert.deepEqual([...new Set(fallback.map((f) => f.family))].sort(), ['Instrument Sans ZH fallback', 'Instrument Sans fallback']); // Allura、Departure Mono 只用在裝飾與註記，沒有備用面
  for (const f of fallback) {
    assert.ok(f.sizeAdjust, `${f.family} 要有 size-adjust`);
    const owner = web.find((w) => w.family === f.family.replace(/ fallback$/, '') && w.style === f.style);
    assert.ok(owner, `${f.family} 找不到對應的網頁字面`);
    assert.equal(f.range, owner.range, `${f.family} 的 unicode-range 要和 ${owner.family} 相同（不然備用字會搶走網頁字沒有的字）`);
    assert.ok(f.stretch === '100%' || f.stretch === '75%', `${f.family} 必須明確標示寬度面`);
  }
  const narrowBold = fallback.filter((f) => f.family === 'Instrument Sans fallback' && f.weight === '700' && f.stretch === '75%');
  assert.deepEqual(narrowBold.map((f) => f.style).sort(), ['italic', 'normal'], 'D-C130：窄體粗體正體與斜體都要有 fallback');
});

test('中文頁字面（Instrument Sans ZH）排除 U+00B7、U+2014、U+2018–201D、U+2026；完整字面保留它們；U+2013、U+2212 不在排除範圍', () => {
  const rangeOf = (family: string) => faces.find((f) => f.family === family && f.style === 'normal')!.range!;
  const full = new Set(cps(rangeOf('Instrument Sans')));
  const zh = new Set(cps(rangeOf('Instrument Sans ZH')));
  for (const cp of [0xb7, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026]) {
    assert.ok(full.has(cp), `完整字面應有 U+${cp.toString(16)}`);
    assert.ok(!zh.has(cp), `ZH 字面不該有 U+${cp.toString(16)}`);
  }
  for (const cp of [0x2013, 0x41, 0x30, 0xe9]) assert.ok(full.has(cp) && zh.has(cp), `兩邊都該有 U+${cp.toString(16)}`);
  assert.ok([...zh].every((cp) => full.has(cp) && !inRanges(cp, ZH_EXCLUDED_RANGES)));
});

test('tokens.css 的字族堆疊：每個字族名都在 fonts.css 或中文字 CSS 宣告過，網頁字面後面接同名的 fallback；中文頁用 ZH 字面，英文頁用完整字面', () => {
  const tokens = text('src/styles/tokens.css');
  const split = tokens.indexOf(':root:lang(en)');
  const zhBlock = tokens.slice(0, split);
  const enBlock = tokens.slice(split);
  const declared = new Set(faces.map((f) => f.family));
  const stack = (block: string, name: string) => block.match(new RegExp(`--font-${name}:\\s*([^;]+);`))?.[1] ?? '';
  const families = (value: string) => [...value.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(families(stack(zhBlock, 'latin')), ['Instrument Sans ZH', 'Instrument Sans ZH fallback']);
  assert.deepEqual(families(stack(enBlock, 'latin')), ['Instrument Sans', 'Instrument Sans fallback']);
  for (const fam of [...families(stack(zhBlock, 'latin')), ...families(stack(enBlock, 'latin')), ...families(stack(zhBlock, 'accent')).slice(0, 1), ...families(stack(zhBlock, 'tech')).slice(0, 1)]) {
    assert.ok(declared.has(fam), `"${fam}" 沒有 @font-face`);
  }
  // 中文字的 @font-face 不在這裡（build 時才產生），但堆疊要有它與它的備用面，後面接系統黑體
  assert.match(stack(zhBlock, 'cjk'), /^"Chiron GoRound TC",\s*"Chiron GoRound TC fallback",\s*"PingFang TC"/);
  assert.match(stack(zhBlock, 'accent'), /^"Allura"/);
  assert.match(stack(zhBlock, 'tech'), /^"Departure Mono"/);
  // 元件不直接寫字族名（要用 token）：除了 fonts.css 與 tokens.css，src 裡沒有 font-family: "…"
  const all = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? all(p) : [p]; });
  const direct = all('src').filter((f) => /\.(css|astro)$/.test(f) && !/(fonts|tokens)\.css$/.test(f)).filter((f) => /font-family:\s*["']/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(direct, []);
});

test('D-C130：英文首頁手機版 CLS；英文首頁額外 preload 斜體，其他頁不載入', () => {
  const src = text('src/components/FontLinks.astro');
  const head = text('src/components/Head.astro');
  const preloads = [...src.matchAll(/rel="preload" href=\{([^}]+)\}/g)].map((m) => m[1]);
  assert.deepEqual(preloads, ['CJK_PLACEHOLDER.woff2', 'CJK_PLACEHOLDER.woff2En', 'sansUrl', 'sansItalicUrl']);
  assert.match(src, /locale === 'en' && home[\s\S]*sansItalicUrl/);
  assert.match(head, /home=\{path === '\/'\}/);
  assert.ok(!/Allura|Departure/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'Allura、Departure Mono 不 preload');
});

test('Allura 只保留瀏覽器預設開啟的 OpenType 功能（D-C36：花飾、替代字佔七成檔案）；網站沒有 CSS 叫出替代字，所以畫面和完整字型一樣', async () => {
  const b = (await fontverter.convert(read('src/fonts/Allura.woff2'), 'sfnt')) as Buffer;
  const tags = [...new Set([...featureTags(b, 'GSUB'), ...featureTags(b, 'GPOS')])];
  for (const t of tags) assert.ok((DEFAULT_FEATURES as readonly string[]).includes(t), `Allura 多了非預設的功能 ${t}`);
  for (const f of walkCss()) assert.doesNotMatch(readFileSync(f, 'utf8'), /font-feature-settings|font-variant-alternates/, `${f}：叫出替代字之前，先把 make-latin-fonts.ts 的 DEFAULT_FEATURES 加上那個功能`);
});
