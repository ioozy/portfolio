// 禁用 CSS 掃描（spec 2.6、§11、9.4；research RN3、RN4、RN6、RN8）。掃 src/ 的 .css 與 .astro 的 <style>、scripts。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
const src = files('src').filter((f) => /\.(css|astro|ts)$/.test(f));
const styleOf = (f: string) => {
  const s = readFileSync(f, 'utf8');
  if (f.endsWith('.css')) return s;
  if (f.endsWith('.astro')) return [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  return '';
};
// @font-face 是宣告「有這個字面」（例如真斜體的檔），不是套用；套用斜體的規則仍會被抓到
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '');

/*
 * 視覺方向定案（2026-10-19，D-C18–D-C23）推翻了舊規則「全站 0 圓角、無陰影、無漸層、無斜體、無動畫」：委託人選定 AD 的 Y2K 數位樣稿（ab2）。
 * 這個掃描因此分兩層，不是放寬：
 *   一、全站仍然禁止：模糊、全大寫、平滑捲動、名單內的字體、無限循環的動畫（不脈動、不閃爍）。
 *   二、圓角、陰影、漸層、斜體、動畫「只准出現在樣稿用到的地方」：每種形式有檔案白名單（視窗、資料夾、按鈕、雙色調照片位、英文大字、螢光筆），
 *      圓角的值只能是 --radius-s／m／l token（沒有藥丸形、沒有圓形按鈕；照片版型的膠囊標籤與手機框是 case-open 樣稿的值，另列）。
 *      白名單以外的檔案新增這些形式，測試就失敗，要先改決策紀錄與這份白名單。
 */
const RULES: [RegExp, string][] = [
  [/backdrop-filter|filter\s*:\s*blur/, '模糊（research C3、C5）'],
  [/text-transform\s*:\s*uppercase/, '全大寫（spec 2.3）'],
  [/scroll-behavior\s*:\s*smooth/, '平滑捲動（TS 5.4）'],
  [/\b(Inter|Instrument Serif|Geist|Space Grotesk)\b/, '名單內的字體（research RN4）'],
  [/animation[^;}]*\binfinite\b|animation-iteration-count\s*:\s*(infinite|[2-9])/, '循環動畫（不脈動、不閃爍；螢光筆只畫一次）'],
];

/** 只准出現在這些檔案裡的形式（D-C20、D-C22：窗、資料夾、按鈕、雙色調照片位、英文大字、螢光筆） */
const ONLY_IN: [RegExp, string, string[]][] = [
  [/border-radius\s*:(?!\s*0\s*[;}])/, '圓角', [
    'src/styles/y2k.css', 'src/styles/plot.css', 'src/components/Masthead.astro', 'src/components/WorkFolders.astro', 'src/components/ProjectFolders.astro', // 專案資料夾視窗（D-C107）同首頁作品區
    'src/components/PhotoSlot.astro', 'src/components/PhotoStory.astro', 'src/components/StoryShot.astro', 'src/layouts/Case.astro',
  ]],
  [/box-shadow\s*:(?!\s*none\s*[;}])/, '陰影', ['src/styles/base.css', 'src/styles/y2k.css', 'src/components/PhotoSlot.astro', 'src/components/PhotoStory.astro']],
  [/(linear|radial|conic)-gradient\(/, '漸層', ['src/styles/y2k.css', 'src/components/PhotoSlot.astro', 'src/components/StoryShot.astro']],
  [/font-style\s*:\s*italic/, '斜體（只用在英文主張句與案例頁英文副標；D-C19）', ['src/components/Cover.astro', 'src/layouts/Case.astro']],
  [/@keyframes|animation(-name)?\s*:/, '動畫（只有螢光筆的 swipe；spec §11）與換頁方向（vt-in／vt-out，D-C242）', ['src/styles/y2k.css', 'src/styles/motion.css']],
];
const posix = (f: string) => f.split('\\').join('/');

test('src 裡沒有禁用的 CSS', () => {
  const hits: string[] = [];
  for (const f of src) {
    const css = strip(styleOf(f));
    for (const [re, why] of RULES) if (re.test(css)) hits.push(`${f}：${why}`);
  }
  assert.deepEqual(hits, []);
});

test('圓角、陰影、漸層、斜體、動畫只出現在樣稿用到的檔案（Y2K 定案；白名單以外的檔案新增就失敗）', () => {
  const hits: string[] = [];
  for (const f of src) {
    const css = strip(styleOf(f));
    for (const [re, why, allowed] of ONLY_IN) if (re.test(css) && !allowed.includes(posix(f))) hits.push(`${f}：${why}`);
  }
  assert.deepEqual(hits, []);
});

test('圓角的值：--radius-s／m／l、0；沒有藥丸形與圓形按鈕。例外只有 case-open 樣稿的照片版型（膠囊標籤 999px、REC 點與圓點 50%、手機框 14px）與螢光筆的不規則圓角', () => {
  const hits: string[] = [];
  for (const f of src) {
    for (const m of strip(styleOf(f)).matchAll(/border-radius\s*:\s*([^;}]*)/g)) {
      const v = m[1].trim();
      const token = /^(0|var\(--radius-[sml]\))$/.test(v);
      const caseOpen = posix(f) === 'src/components/PhotoStory.astro' && ['999px', '50%', '14px'].includes(v);
      const highlighter = posix(f) === 'src/styles/y2k.css' && v === '.05em .22em .08em .26em';
      const glassTag = posix(f) === 'src/styles/y2k.css' && v === '12px'; // 懸浮選單的玻璃標籤（D-C160，委託人 2026-11-26 同意這個例外）
      if (!token && !caseOpen && !highlighter && !glassTag) hits.push(`${f}：border-radius: ${v}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('動畫：@keyframes 只有螢光筆的 swipe 與換頁方向的 vt-in／vt-out（D-C242）；swipe 只用 --dur-swipe（一次，不循環）；vt-* 只設 animation-name、套在換頁快照上；減少動態時不畫（motion.css 的 reduced-motion 與 y2k.css 的 no-preference）', () => {
  const css = strip(src.filter((f) => f.endsWith('.css')).map(styleOf).join('\n'));
  assert.deepEqual([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]).sort(), ['swipe', 'vt-in', 'vt-out']);
  const anims = [...css.matchAll(/animation(?:-name)?\s*:([^;}]*)/g)].map((m) => m[1].trim());
  assert.deepEqual(anims.sort(), ['swipe var(--dur-swipe) var(--ease-swipe) both', 'vt-in', 'vt-out']);
  for (const m of css.matchAll(/([^{}]*)\{[^{}]*animation-name\s*:\s*(vt-[\w-]+)/g)) assert.match(m[1], /::view-transition-(old|new)\(root\)\s*$/, `${m[2]} 只能套在換頁快照上`);
  const y2k = strip(readFileSync('src/styles/y2k.css', 'utf8'));
  assert.match(y2k, /@media \(prefers-reduced-motion: no-preference\)\s*\{[\s\S]*?\.hl\.play::before\s*\{\s*animation:\s*swipe/, '螢光筆的動畫只在沒有減少動態偏好時畫');
  assert.equal((y2k.match(/animation\s*:/g) ?? []).length, 1);
});

test('D-C128：transition 只用既有時長 token（互動 micro、開關 state、資料夾 fold、距離環 ring、區塊進場 rise D-C182、展開 open D-C241、按鈕回彈 spring D-C238、圖示變形 icon D-C240）', () => {
  const hits: string[] = [];
  for (const f of src) {
    for (const m of strip(styleOf(f)).matchAll(/transition\s*:([^;}]*)/g)) {
      if (!/var\(--dur-(micro|state|fuse|fold|ring|rise|open|spring|icon)\)/.test(m[1])) hits.push(`${f}：transition:${m[1]}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('D-C128：不使用 transition: all 或寫死毫秒數', () => {
  for (const f of src) {
    for (const m of strip(styleOf(f)).matchAll(/transition\s*:([^;}]*)/g)) {
      assert.doesNotMatch(m[1], /^\s*all\b/i, `${f}：transition: all`);
      assert.doesNotMatch(m[1], /\b\d+(?:\.\d+)?ms\b/, `${f}：寫死毫秒數`);
    }
  }
});

test('套用斜體的規則仍會被抓到；@font-face 裡宣告斜體字面不算', () => {
  const rule = ONLY_IN.find(([, why]) => why.startsWith('斜體'))![0];
  assert.ok(rule.test(strip('.a { font-style: italic; }')));
  assert.ok(!rule.test(strip('@font-face { font-family: "X"; font-style: italic; src: url(x.woff2); }')));
});

test('瀏覽器端沒有 .animate(', () => {
  const hits = src.filter((f) => f.endsWith('.ts') && /\.animate\(/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
