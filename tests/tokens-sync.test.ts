// tokens.css 是尺寸、字級的唯一來源（D2）。需要數字的程式（dome.ts、sizes.ts）由這個檔核對和 tokens.css 一致；
// 元件的 <style> 不得再寫死 token 管的數字（R-08、R-09）；錨點偏移全站只有一個機制（R-06）；
// 每個 token 都要有出處（N11），也都要真的被用到（沒用到的 token 刪掉）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GEOMETRY as G, LABEL_BOX, plotWidth } from '../src/lib/dome.ts';
import { KEY_D, SWATCH } from '../src/lib/sizes.ts';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
const raw = (name: string, from = root) => from.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
const px = (name: string) => {
  const v = raw(name);
  assert.ok(v && /^[\d.]+px$/.test(v), `tokens.css 的 --${name} 不是 px 值：${v}`);
  return Number(v.replace('px', ''));
};

test('點圖：dome.ts 的點徑、描邊、外框、字級、圖寬＝tokens.css', () => {
  assert.equal(G.dotPx.desktop, px('dot-d'));
  assert.equal(G.dotPx.mobile, px('dot-d-m'));
  // 錯開間隙 G.gapPx（AD 5.9：1px）只有 dome.ts 的錯開間距用到，沒有對應的 token（沒有使用者的 token 不留）
  assert.equal(G.gapPx, 1);
  assert.equal(G.haloPx, px('dot-halo'));
  assert.equal(G.strokePx, px('rule'));
  assert.equal(`${G.radius2500}%`, raw('plot-frame'));
  assert.equal(G.labelPx, px('fs-label'));
  assert.equal(G.plot.mobileMax, px('plot-w-m'));
  assert.equal(G.plot.tablet, px('plot-w-t'));
  assert.equal(G.plot.cols, Number(raw('plot-cols')));
});

test('標籤的紙色描邊（F-2）：--label-halo 全寬的一半（外露的部分）＝字框的 padPx，所以蓋不到已過 0 點檢查的點', () => {
  assert.equal(px('label-halo') / 2, LABEL_BOX.padPx);
});

test('點圖的圖寬算式：tokens 的邊界值（--margin、--measure、--gutter）和 plotWidth 一致', () => {
  assert.equal(px('measure'), 1300);
  // 桌面 ≥1200：外邊距 clamp(24px, 4vw, 72px)、欄間 25.5px、12 欄
  assert.match(css, /--margin:\s*clamp\(24px,\s*4vw,\s*72px\)/);
  assert.match(css, /--gutter:\s*25\.5px/);
  assert.match(css, /--cols:\s*12/);
  assert.equal(Math.round(plotWidth(G, 1200)), 445); // AD：1200 時 445px
  assert.equal(Math.round(plotWidth(G, 1440)), 527); // AD：1440 以上 527px
});

test('JS 畫的 SVG 尺寸（sizes.ts）＝tokens.css', () => {
  assert.equal(KEY_D, px('key-d'));
  assert.equal(SWATCH, px('swatch'));
});

/* ───────── 元件的 <style> 不得寫死 token 管的數字 ───────── */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const styles = files('src')
  .filter((f) => /\.(css|astro)$/.test(f) && !f.endsWith('tokens.css'))
  .map((f) => {
    const s = readFileSync(f, 'utf8');
    return [f, strip(f.endsWith('.css') ? s : [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n'))] as const;
  });

const LITERALS: [RegExp, string][] = [
  [/font-size:\s*[\d.]+px/, '字級寫死（R-09）：用 --fs-*'],
  [/\bfont:\s*[^;]*\b\d+(\.\d+)?px/, 'font 簡寫裡寫死字級（R-09）'],
  [/min-height:\s*44px/, '觸控目標 44px：用 --target'],
  [/underline\s+[12]px/, '連結底線粗細：用 --underline、--underline-hover'],
  [/outline(-offset)?:\s*[^;]*\b[23]px/, '焦點框：用 --focus-w、--focus-offset'],
  [/border-bottom:\s*2px/, '選取狀態的底線：用 --sel-rule'],
  [/width:\s*8px;\s*height:\s*8px/, '控制項色點：用 --key-d'],
];

test('元件的 <style> 沒有寫死 token 管的字級、觸控目標、底線、焦點框、色點尺寸（D2、R-08、R-09）', () => {
  const hits: string[] = [];
  for (const [f, body] of styles) for (const [re, why] of LITERALS) if (re.test(body)) hits.push(`${f}：${why}`);
  assert.deepEqual(hits, []);
});

test('這個掃描擋得住：寫死 15px 字級的樣式會被抓到', () => {
  assert.ok(LITERALS[0][0].test('.a { font-size: 15px; }'));
  assert.ok(LITERALS[2][0].test('.a { min-height: 44px; }'));
  assert.ok(!LITERALS[0][0].test('.a { font-size: var(--fs-ui); }'));
});

/* ───────── 錨點偏移只有一個機制（R-06） ───────── */
test('錨點偏移：全站只有 base.css 的 html { scroll-padding-top }，沒有 scroll-margin-top', () => {
  const all = files('src').filter((f) => /\.(css|astro)$/.test(f));
  const withProp = (prop: string) => all.filter((f) => new RegExp(`${prop}\\s*:`).test(strip(readFileSync(f, 'utf8'))));
  assert.deepEqual(withProp('scroll-margin(-top|-block-start)?'), [], 'scroll-margin 會和 scroll-padding 相加（手機約 110px）');
  assert.deepEqual(withProp('scroll-padding(-top|-block-start)?'), [join('src', 'styles', 'base.css')]);
  const base = strip(readFileSync('src/styles/base.css', 'utf8'));
  // 頂列高＋半行（AD Q-02）；頂列在所有寬度都固定（D-C69），偏移不再只限手機
  assert.match(base, /(^|\n)html \{ scroll-padding-top: calc\(var\(--header-h\) \+ var\(--gap-tight\)\); \}/);
  assert.doesNotMatch(base, /@media[^{]*\{\s*html\s*\{\s*scroll-padding-top/, '不再只包在手機的 media query 裡');
  assert.match(readFileSync('src/components/Masthead.astro', 'utf8'), /\.masthead \{ position: sticky; top: 0; z-index: 10;/, '頂列固定在所有寬度');
  assert.equal(raw('header-h'), '48px');
});

/* ───────── token 的出處（N11）與用途 ───────── */
const MARK = /〔(資料|參考案例[^〕]*|功能|無障礙|她的素材|定案樣稿)〕/;

test('每個 token 在同一行註明出處類別（N11）；同名覆寫也要寫', () => {
  const missing: string[] = [];
  css.split('\n').forEach((line, i) => {
    const decl = line.match(/^\s*(--[\w-]+):\s*[^;]+;/);
    if (decl && !MARK.test(line)) missing.push(`第 ${i + 1} 行 ${decl[1]}`);
  });
  assert.deepEqual(missing, []);
});

test('N11 的檢查擋得住：少了出處類別的 token 行會被抓到', () => {
  assert.ok(!MARK.test('  --x: 3px; /* 這個值很好看 */'));
  assert.ok(MARK.test('  --x: 3px; /* 〔功能〕由版面算式得出 */'));
});

/** 所有被 var() 引用的名字：src 的 .astro／.css／.ts */
const srcText = files('src').filter((f) => /\.(css|astro|ts)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
const used = (name: string) => new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(srcText);
const declared = [...new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]))];

test('沒有被任何 var() 用到的 token 要刪掉（tokens.css 裡不放備用值）', () => {
  assert.deepEqual(declared.filter((n) => !used(n)), []);
});

test('src 裡 var() 引用的 token 都在 tokens.css 宣告過', () => {
  const refs = [...srcText.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  const local = new Set([...srcText.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])); // 元件自己宣告的區域變數
  assert.deepEqual([...new Set(refs)].filter((n) => !declared.includes(n) && !local.has(n)), []);
});

test('刪除的 token（--sp-*、--lh-num、--ls-num、--ls-ui）沒有被引用，也沒有留在 tokens.css', () => {
  assert.doesNotMatch(srcText, /var\(--(sp-\d+|lh-num|ls-num|ls-ui)\)/);
  assert.doesNotMatch(css, /--(sp-\d+|lh-num|ls-num|ls-ui):/);
});
