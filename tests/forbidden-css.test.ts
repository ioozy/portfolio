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

const RULES: [RegExp, string][] = [
  [/border-radius\s*:(?!\s*0\s*[;}])/, '圓角（spec 2.6：全站 0）'],
  [/box-shadow\s*:\s*(?!none)/, '陰影（spec 2.6）'],
  [/(linear|radial|conic)-gradient\(/, '漸層（spec 2.6）'],
  [/backdrop-filter|filter\s*:\s*blur/, '模糊（research C3、C5）'],
  [/@keyframes|animation(-name)?\s*:/, '動畫（spec §11：清單外不得有 @keyframes、animation）'],
  [/text-transform\s*:\s*uppercase/, '全大寫（spec 2.3）'],
  [/font-style\s*:\s*italic/, '斜體（spec 3.1：只用在西文刊名、展名，要另外審）'],
  [/scroll-behavior\s*:\s*smooth/, '平滑捲動（TS 5.4）'],
  [/\b(Inter|Instrument Serif|Geist|Space Grotesk)\b/, '名單內的字體（research RN4）'],
];

test('src 裡沒有禁用的 CSS', () => {
  const hits: string[] = [];
  for (const f of src) {
    const css = strip(styleOf(f));
    for (const [re, why] of RULES) if (re.test(css)) hits.push(`${f}：${why}`);
  }
  assert.deepEqual(hits, []);
});

test('transition 只用 spec §11 的時長 token', () => {
  const hits: string[] = [];
  for (const f of src) {
    for (const m of strip(styleOf(f)).matchAll(/transition\s*:([^;}]*)/g)) {
      if (!/var\(--dur-(micro|state|morph|fuse)\)/.test(m[1])) hits.push(`${f}：transition:${m[1]}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('套用斜體的規則仍會被抓到；@font-face 裡宣告斜體字面不算', () => {
  const rule = RULES.find(([, why]) => why.startsWith('斜體'))![0];
  assert.ok(rule.test(strip('.a { font-style: italic; }')));
  assert.ok(!rule.test(strip('@font-face { font-family: "X"; font-style: italic; src: url(x.woff2); }')));
});

test('瀏覽器端沒有 .animate(', () => {
  const hits = src.filter((f) => f.endsWith('.ts') && /\.animate\(/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
