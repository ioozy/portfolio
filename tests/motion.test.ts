// 互動與動態（spec 2.7、§11；N18）：只有清單裡的動態，時長與曲線一律用 tokens，減少動態時瞬間切換。
// 瀏覽器裡的實測（換頁形變 320ms、文氏圖／卡片／點的過渡、減少動態）見 build 後用 Playwright 量的紀錄（100-CDev-facts.md）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const read = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));
const tokens = read('src/styles/tokens.css');
const motion = strip(read('src/styles/motion.css'));
const head = read('src/components/Head.astro');
const script = head.match(/<script is:inline>([\s\S]*?)<\/script>/)![1];

test('動態 tokens：四個時長與一條 ease-out（spec 2.7）；減少動態時四個時長全是 0ms', () => {
  assert.match(tokens, /--dur-micro: 120ms;/);
  assert.match(tokens, /--dur-state: 200ms;/);
  assert.match(tokens, /--dur-morph: 320ms;/);
  assert.match(tokens, /--dur-fuse:\s+600ms;/);
  assert.equal((tokens.match(/--ease-out:/g) ?? []).length, 1, 'ease-out 全站唯一一條');
  const reduced = tokens.match(/@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/)![1];
  for (const k of ['micro', 'state', 'morph', 'fuse']) assert.match(reduced, new RegExp(`--dur-${k}: 0ms`), `--dur-${k}`);
});

test('清單裡的 transition 只出現在四個地方，時長與曲線都是 tokens：連結底線 micro、卡片淡化 state、點圖 state、文氏圖 fuse', () => {
  const found: Record<string, string[]> = {};
  for (const f of files('src').filter((x) => /\.(css|astro)$/.test(x))) {
    const css = f.endsWith('.css') ? read(f) : [...read(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const hits = [...strip(css).matchAll(/transition\s*:([^;}]*)/g)].map((m) => m[1].trim());
    if (hits.length) found[f] = hits;
  }
  assert.deepEqual(Object.keys(found).sort(), ['src/components/Venn.astro', 'src/components/WorkCard.astro', 'src/components/figures/DomeSvg.astro', 'src/styles/base.css']);
  for (const [f, hits] of Object.entries(found)) for (const h of hits) assert.match(h, /^[\w-]+ var\(--dur-(micro|state|fuse)\) var\(--ease-out\)(, [\w-]+ var\(--dur-(micro|state|fuse)\) var\(--ease-out\))*$/, `${f}：${h}`);
  assert.match(found['src/components/Venn.astro'][0], /fill-opacity var\(--dur-fuse\)/, '文氏圖深淺 600ms');
  assert.match(found['src/components/WorkCard.astro'][0], /opacity var\(--dur-state\)/, '卡片淡化 200ms');
  assert.match(found['src/components/figures/DomeSvg.astro'][0], /opacity var\(--dur-state\)/, '點圖換期 200ms');
});

test('換頁：原生跨文件 View Transitions；root 沒有淡入淡出（時長 0）；版畫形變用 --dur-morph 與 --ease-out；減少動態 navigation: none；沒有 @keyframes 與 animation 簡寫', () => {
  assert.match(motion, /@view-transition \{ navigation: auto; \}/);
  assert.match(motion, /::view-transition-group\(root\) \{ animation-duration: 0s; \}/);
  assert.match(motion, /::view-transition-group\(plate\) \{ animation-duration: var\(--dur-morph\); animation-timing-function: var\(--ease-out\); \}/);
  assert.match(motion, /@media \(prefers-reduced-motion: reduce\) \{ @view-transition \{ navigation: none; \} \}/);
  assert.doesNotMatch(motion, /@keyframes|animation\s*:|animation-name\s*:/);
  assert.match(read('src/layouts/Base.astro'), /import '~\/styles\/motion\.css';/);
  assert.doesNotMatch(files('src').filter((f) => /\.(css|astro)$/.test(f)).map((f) => strip(read(f).replace(/<script[\s\S]*?<\/script>/g, ''))).join('\n'), /view-transition-name/, 'view-transition-name 只由 script 在換頁當下指定，不常駐');
  assert.doesNotMatch(read('src/layouts/Base.astro') + read('astro.config.ts'), /ClientRouter/);
});

test('換頁 script：唯一的共享元素是大巨蛋版畫（卡片點圖 ↔ 案例圖 1）；中英切換、別的作品、減少動態、找不到對應的圖或卡片不在畫面內＝skipTransition（一般換頁）', () => {
  assert.match(script, /addEventListener\('pageswap'/);
  assert.match(script, /addEventListener\('pagereveal'/);
  assert.match(script, /\[data-morph="' \+ s \+ '"\] \.plot-w/);
  assert.match(script, /\[data-morph-hero\] \.plot-w/);
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /replace\(\/\^\\\/en\\\/\/, '\/'\)/, '中英是同一頁：比對時拿掉 /en/');
  assert.equal((script.match(/skipTransition\(\)/g) ?? []).length, 2, '兩個事件各一處 skip');
  assert.match(script, /r\.bottom < 0 \|\| r\.top > innerHeight/, '卡片不在畫面內就不形變');
  assert.match(script, /viewTransitionName = 'plate'/);
  assert.ok(gzipSync(script).length <= 720, `inline script ${gzipSync(script).length} B gzip，上限約 0.7 KB（tech-spec 4.5）`);
  // 只有大巨蛋的版畫帶名稱標記：卡片依資料（點圖）、案例頁只有圖 1
  assert.match(read('src/components/WorkCard.astro'), /data-morph=\{d\.plate\.type === 'dome-dots' \? work\.id : undefined\}/);
  assert.match(read('src/components/figures/DomeDots.astro'), /<figure class="dome dome-interactive" data-morph-hero>/);
  assert.match(read('src/components/figures/DomePlate.astro'), /<div class="plot-w">/);
  assert.match(read('src/components/figures/DomeDots.astro'), /<div class="plot plot-w">/);
});

test('地層尺規維持 spec §11 的「無（瞬間）」：沒有 transition、animation（要加動態必須先改 spec §11 與決策紀錄）', () => {
  const strata = read('src/components/Strata.astro') + read('src/scripts/strata.ts');
  assert.doesNotMatch(strata.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /transition\s*:|animation|requestAnimationFrame/);
});
