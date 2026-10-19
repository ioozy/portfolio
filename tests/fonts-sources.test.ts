// 西文字型的出處、產生方式與 @font-face（scripts/make-latin-fonts.ts、fonts-src/sources.json、src/styles/fonts.css）。
// 這些檔進 repo 之後，不能默默漂掉：輸入檔的雜湊、輸出能不能重現、@font-face 和 tokens 的字族堆疊對不對、spec 要的 OpenType 功能還在不在。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { create } from 'fontkitten';
import * as fontverter from 'fontverter';
import { buildLatin } from '../scripts/make-latin-fonts.ts';
import { checkFileBudgets, checkPageTotals, ZH_EXCLUDED_RANGES, inRanges } from '../src/lib/fonts.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url));
const text = (f: string) => read(f).toString('utf8');

/** fontkitten 的型別只宣告 Font | FontCollection；測試用到的欄位 */
interface TestFont {
  variationAxes?: Record<string, { min: number; max: number; default: number; name: string }>;
  glyphForCodePoint(cp: number): { advanceWidth: number; bbox: { maxY: number } };
  name?: { records?: Record<string, { en?: string } | undefined> };
}
const open = (f: string) => create(read(`src/fonts/${f}`)) as unknown as TestFont;

interface Source { file: string; sha256: string; license: string; copyright: string; url: string; upstream: string }
const manifest = JSON.parse(text('fonts-src/sources.json')) as { latin: Source[] };
const OUT = readdirSync(new URL('../src/fonts/', import.meta.url)).filter((f) => f.endsWith('.woff2')).sort();

test('輸入檔的 sha256＝fonts-src/sources.json；每個都有出處網址與 SIL OFL 1.1 的標示', () => {
  assert.equal(manifest.latin.length, 3);
  for (const s of manifest.latin) {
    assert.equal(createHash('sha256').update(read(`fonts-src/latin/${s.file}`)).digest('hex'), s.sha256, s.file);
    assert.match(s.license, /OFL 1\.1/);
    assert.match(s.url, /^https:\/\/fonts\.gstatic\.com\//);
    assert.match(s.upstream, /^https:\/\/github\.com\/(adobe-fonts|googlefonts)\//); // Source Serif 4：Adobe；Libre Franklin（2026-10-19 取代 Source Sans 3）：googlefonts
  }
});

test('輸出檔和 @font-face 能由輸入檔重現（npm run fonts:latin -- --check 的同一件事）', async () => {
  const built = await buildLatin();
  assert.deepEqual([...built.files.keys()].sort(), OUT);
  for (const [name, buf] of built.files) assert.ok(read(`src/fonts/${name}`).equals(buf), `${name} 和輸入檔產生的不同；跑 npm run fonts:latin`);
  assert.equal(text('src/styles/fonts.css'), built.css);
});

test('輸出檔仍帶版權聲明與授權網址（OFL 要求隨檔保留）', () => {
  for (const f of OUT) {
    const rec = open(f).name?.records ?? {};
    const en = (r: { en?: string } | undefined) => String(r?.en ?? '');
    if (f.startsWith('LibreFranklin')) {
      assert.match(en(rec.copyright), /Libre Franklin Project Authors/, `${f} 的版權欄位`);
      assert.match(en(rec.licenseURL), /openfontlicense\.org/, `${f} 的授權網址`);
      continue;
    }
    assert.match(en(rec.copyright), /Adobe/, `${f} 的版權欄位`);
    assert.match(en(rec.copyright), /Reserved Font Name/, `${f} 的版權欄位要保留 Reserved Font Name 聲明`);
    assert.match(en(rec.licenseURL), /scripts\.sil\.org\/OFL/, `${f} 的授權網址`);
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

test('網站 CSS 依賴的數字功能：預設數字等寬等高（tabular-nums、lining-nums 不靠功能標籤）、有 pnum（比例數字）、有 kern', async () => {
  const sfnt = async (f: string) => (await fontverter.convert(read(`src/fonts/${f}`), 'sfnt')) as Buffer;
  for (const f of OUT) {
    const b = await sfnt(f);
    const franklin = f.startsWith('LibreFranklin'); // Google Fonts 版沒有 tnum／lnum／pnum：預設數字是比例、等高（見下面的已知缺口）
    if (!franklin) assert.ok(featureTags(b, 'GSUB').includes('pnum'), `${f} 缺 pnum（base.css 的 proportional-nums）`);
    assert.ok(featureTags(b, 'GPOS').includes('kern'), `${f} 缺 kern`);
    // 預設數字：十個數字同寬（＝tabular）、「1」的高度和大寫 H 差不到 4%（＝lining）
    const font = open(f);
    const glyph = (c: string) => font.glyphForCodePoint(c.codePointAt(0)!);
    const widths = new Set([...'0123456789'].map((c) => glyph(c).advanceWidth));
    if (!franklin) assert.equal(widths.size, 1, `${f} 的預設數字不等寬`);
    const one = glyph('1').bbox.maxY;
    const cap = glyph('H').bbox.maxY;
    assert.ok(Math.abs(one - cap) / cap < 0.04, `${f} 的預設數字不是等高（1 高 ${one}，H 高 ${cap}）`);
  }
});

// 已知缺口：Google Fonts 的 latin 切片把 Source Serif 4 的 onum（舊式數字）、Source Sans 3 的 tnum／lnum／onum 刪掉了（輸入檔本來就沒有，不是子集化弄丟的）。
// Sans 的 tnum／lnum 是預設，所以沒有影響；Serif 的 onum 沒有預設可用：英文內文要的「舊式數字」（AD 2.6 第 5 點、base.css）會變成等高比例數字。
// 補法：換成 Adobe 官方 release 的原檔（github.com/adobe-fonts/source-serif）當 fonts-src/latin 的輸入，重跑 npm run fonts:latin。
test('英文內文的舊式數字（Source Serif 4 的 onum）', { todo: 'Google Fonts 的切片沒有 onum；需要 Adobe release 的原檔' }, async () => {
  const b = (await fontverter.convert(read('src/fonts/SourceSerif4-en-400-600.woff2'), 'sfnt')) as Buffer;
  assert.ok(featureTags(b, 'GSUB').includes('onum'));
});

// 已知缺口（2026-10-19，Sans 換成 Libre Franklin）：Google Fonts 供應的 Libre Franklin 沒有 tnum／lnum／pnum（latin 切片與靜態 TTF 都沒有），
// 預設數字是比例（不等寬）、等高。CSS 的 tabular-nums 對它沒有作用：表 1、讀數、卡片數據的數字欄不會逐位對齊（Source Sans 3 的預設數字是等寬）。
// 補法：換成含 tnum 的 Libre Franklin 原檔（github.com/googlefonts/Libre-Franklin 的 release）當輸入，重跑 npm run fonts:latin；G3 要看表 1 與讀數。
test('Libre Franklin 的等寬數字（tnum）', { todo: 'Google Fonts 的 Libre Franklin 沒有 tnum；需要上游 release 的原檔' }, async () => {
  const b = (await fontverter.convert(read('src/fonts/LibreFranklin-400-600.woff2'), 'sfnt')) as Buffer;
  assert.ok(featureTags(b, 'GSUB').includes('tnum'));
});

test('可變軸：中文頁 Serif 是靜態（600，opsz 已鎖），英文頁 Serif 是 wght 400–600，Sans 是 wght 400–600；中文頁沒有大於預算的 opsz 檔', () => {
  const axes = (f: string) => open(f).variationAxes;
  assert.deepEqual(Object.keys(axes('SourceSerif4-zh-600.woff2') ?? {}), []);
  assert.deepEqual(axes('SourceSerif4-en-400-600.woff2'), { wght: { name: 'Weight', min: 400, default: 400, max: 600 } });
  assert.deepEqual(axes('LibreFranklin-400-600.woff2'), { wght: { name: 'Weight', min: 400, default: 400, max: 600 } });
  assert.deepEqual(Object.keys(axes('SourceSerif4-Italic-400.woff2') ?? {}), []);
});

test('預算：目前的檔案都在預算內；各頁合計（不含 build 才產生的中文標題字）', () => {
  const files = OUT.map((f) => ({ file: f, kb: Math.round((read(`src/fonts/${f}`).length / 1024) * 10) / 10 }));
  assert.deepEqual(checkFileBudgets(files), []);
  const { totals, problems } = checkPageTotals(files);
  assert.deepEqual(problems, []);
  assert.ok(totals.homeZh < 140 && totals.homeEn < 140);
});

/* ───────── fonts.css 與 tokens.css 的對應 ───────── */
const css = text('src/styles/fonts.css');
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => {
  const get = (k: string) => m[1].match(new RegExp(`${k}:\\s*([^;]+);`))?.[1].trim();
  return { family: get('font-family')!.replace(/"/g, ''), src: get('src')!, weight: get('font-weight')!, style: get('font-style')!, range: get('unicode-range')!, display: get('font-display'), sizeAdjust: get('size-adjust') };
});

const cps = (range: string): number[] => range.split(',').flatMap((p) => {
  const [a, b] = p.trim().replace('U+', '').split('-').map((h) => Number.parseInt(h, 16));
  return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i);
});

test('fonts.css：每個網頁字面都是 swap、指向 src/fonts 裡存在的檔；備用字面有度量覆寫、unicode-range 和對應的網頁字面一樣', () => {
  const web = faces.filter((f) => f.src.startsWith('url('));
  const fallback = faces.filter((f) => f.src.startsWith('local('));
  assert.equal(web.length, 5, '網頁字面：Sans、Sans ZH、Serif（Roman）、Serif（Italic）、Serif ZH');
  for (const f of web) {
    assert.equal(f.display, 'swap', `${f.family} 要 font-display: swap`);
    const file = f.src.match(/url\("\.\.\/fonts\/([^"]+)"\)/)?.[1];
    assert.ok(file && OUT.includes(file), `${f.family} 指向不存在的檔 ${file}`);
  }
  for (const f of fallback) {
    assert.match(f.family, / fallback$/);
    assert.ok(f.sizeAdjust, `${f.family} 要有 size-adjust`);
    const owner = web.find((w) => w.family === f.family.replace(/ fallback$/, '') && w.style === f.style);
    assert.ok(owner, `${f.family} 找不到對應的網頁字面`);
    assert.equal(f.range, owner.range, `${f.family} 的 unicode-range 要和 ${owner.family} 相同（不然備用字會搶走網頁字沒有的字）`);
  }
});

test('中文頁字面（… ZH）排除 U+00B7、U+2014、U+2018–201D、U+2026；完整字面保留它們；U+2013、U+2212 兩邊都有', () => {
  for (const fam of ['Libre Franklin', 'Source Serif 4']) {
    const full = new Set(cps(faces.find((f) => f.family === fam && f.style === 'normal')!.range));
    const zh = new Set(cps(faces.find((f) => f.family === `${fam} ZH`)!.range));
    for (const cp of [0xb7, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026]) {
      assert.ok(full.has(cp), `${fam} 完整字面應有 U+${cp.toString(16)}`);
      assert.ok(!zh.has(cp), `${fam} ZH 不該有 U+${cp.toString(16)}`);
    }
    for (const cp of [0x2013, 0x2212, 0x41, 0x30]) assert.ok(full.has(cp) && zh.has(cp), `${fam} 兩邊都該有 U+${cp.toString(16)}`);
    assert.ok([...zh].every((cp) => full.has(cp) && !inRanges(cp, ZH_EXCLUDED_RANGES)));
  }
});

test('tokens.css 的西文字族堆疊：每個字族名都在 fonts.css 宣告過，網頁字面後面接同名的 fallback；中文頁的 --font-latin-* 指向中文頁字面，英文頁用完整字面', () => {
  const tokens = text('src/styles/tokens.css');
  const split = tokens.indexOf(':root:lang(en)');
  const zhBlock = tokens.slice(0, split);
  const enBlock = tokens.slice(split);
  const declared = new Set(faces.map((f) => f.family));
  const stack = (block: string, name: string) => block.match(new RegExp(`--font-${name}:\\s*([^;]+);`))?.[1] ?? '';
  const families = (value: string) => [...value.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const check = (block: string, name: string, web: string) => {
    const fams = families(stack(block, name));
    assert.deepEqual(fams, [web, `${web} fallback`], `--font-${name}`);
    for (const fam of fams) assert.ok(declared.has(fam), `--font-${name} 的 "${fam}" 沒有 @font-face`);
  };
  check(zhBlock, 'latin-serif-zh', 'Source Serif 4 ZH');
  check(zhBlock, 'latin-sans-zh', 'Libre Franklin ZH');
  // 元件直接用 --font-latin-serif／sans（署名英文、封面數字、email…）：中文頁也要走中文頁字面，否則中文頁多載一份英文頁的 Serif
  assert.equal(stack(zhBlock, 'latin-serif').trim(), 'var(--font-latin-serif-zh)');
  assert.equal(stack(zhBlock, 'latin-sans').trim(), 'var(--font-latin-sans-zh)');
  check(enBlock, 'latin-serif', 'Source Serif 4');
  check(enBlock, 'latin-sans', 'Libre Franklin');
  // 中文標題字的 @font-face 不在這裡（build 時才產生），但堆疊要以它開頭，後面接 fallback 面
  assert.match(tokens, /--font-zh-display:\s*"GenRyuMin2 TW",\s*"GenRyuMin2 TW fallback",/);
});

test('preload 只給首屏用得到的檔：中文頁＝中文標題字＋Libre Franklin；英文頁＝Source Serif 4（en）＋Libre Franklin；中文頁 Serif 與斜體不 preload', () => {
  const src = text('src/components/FontLinks.astro');
  const preloads = [...src.matchAll(/rel="preload" href=\{([^}]+)\}/g)].map((m) => m[1]);
  assert.deepEqual(preloads, ['CJK_PLACEHOLDER.woff2', 'serifEnUrl', 'sansUrl']);
  assert.ok(!/SourceSerif4-zh|SourceSerif4-Italic/.test(src), '中文頁 Serif 與斜體不 preload');
});
