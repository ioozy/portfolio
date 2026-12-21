// 互動與動態（spec 2.7、§11；N18）：只有清單裡的動態，時長與曲線一律用 tokens，減少動態時瞬間切換。
// 瀏覽器裡的實測（資料夾→視窗 280ms、文氏圖／卡片／點的過渡、距離環、減少動態）見 build 後用 Playwright 量的紀錄。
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

test('動態 tokens：六個時長與兩條曲線（spec 2.7＋Y2K 定案的動畫清單）；減少動態時六個時長全是 0ms；舊的 --dur-morph（大巨蛋版畫形變）與 --dur-fuse（文氏圖，D-C29）已刪', () => {
  assert.match(tokens, /--dur-micro: 120ms;/);
  assert.match(tokens, /--dur-state: 200ms;/);
  assert.doesNotMatch(tokens, /--dur-fuse\s*:/);
  assert.match(tokens, /--dur-open:\s+280ms;/, '資料夾打開成案例視窗 0.28 秒（case-open ②）');
  assert.match(tokens, /--dur-swipe:\s+700ms;/, '螢光筆 0.7 秒（ab2）');
  assert.match(tokens, /--dur-fold:\s+180ms;/, '資料夾掀開 0.18 秒（ab2）');
  assert.match(tokens, /--dur-ring:\s+150ms;/, '距離環 0.15 秒（ab2）');
  assert.doesNotMatch(tokens, /--dur-morph\s*:/);
  assert.equal((tokens.match(/--ease-out:/g) ?? []).length, 1, 'ease-out 全站唯一一條（螢光筆另有 --ease-swipe）');
  assert.equal((tokens.match(/--ease-swipe:/g) ?? []).length, 1);
  assert.match(tokens, /--dur-spring:\s+450ms;/, '按鈕回彈 0.45 秒（D-C238）');
  assert.match(tokens, /--dur-icon:\s+300ms;/, '圖示變形 0.3 秒（D-C240，委託人給的值）');
  assert.match(tokens, /--ease-spring: var\(--ease-out\);/, '不支援 linear() 時退回 --ease-out');
  assert.match(tokens, /@supports \(transition-timing-function: linear\(0, 1\)\) \{\s*:root \{ --ease-spring: linear\(0, [^)]*, 1\); \}/, '彈簧曲線只在支援 linear() 時套用');
  const reduced = tokens.match(/@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/)![1];
  for (const k of ['micro', 'state', 'open', 'swipe', 'fold', 'ring', 'rise', 'spring', 'icon']) assert.match(reduced, new RegExp(`--dur-${k}: 0ms`), `--dur-${k}`);
});

test('D-C128：互動回饋與視窗開關的過渡只出現在清單檔案，時長與曲線都是 tokens', () => {
  const found: Record<string, string[]> = {};
  for (const f of files('src').filter((x) => /\.(css|astro)$/.test(x))) {
    const css = f.endsWith('.css') ? read(f) : [...read(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const hits = [...strip(css).matchAll(/transition\s*:([^;}]*)/g)].map((m) => m[1].trim());
    if (hits.length) found[f.split('\\').join('/')] = hits;
  }
  assert.deepEqual(Object.keys(found).sort(), ['src/components/Cover.astro', 'src/components/FloatMenu.astro', 'src/components/FolderIcon.astro', 'src/components/Footer.astro', 'src/components/IndexTable.astro', 'src/components/Masthead.astro', 'src/components/WeekNotes.astro', 'src/components/WorkFolders.astro', 'src/components/figures/DomeSvg.astro', 'src/layouts/Case.astro', 'src/styles/base.css', 'src/styles/motion.css', 'src/styles/y2k.css']); // motion.css：區塊進場（D-C182）
  for (const [f, hits] of Object.entries(found)) for (const h of hits) {
    assert.match(h, /var\(--dur-(micro|state|fuse|fold|ring|rise|open|spring|icon)\)/, `${f}：${h}`);
    assert.match(h, /var\(--ease-(out|spring)\)/, `${f}：${h}`);
    assert.doesNotMatch(h, /\b\d+(?:\.\d+)?ms\b/, `${f}：不得寫死毫秒數`);
  }
  assert.ok(found['src/components/FolderIcon.astro'].every((h) => /var\(--dur-fold\)/.test(h)), '資料夾掀開 180ms');
  assert.ok(found['src/components/figures/DomeSvg.astro'].some((h) => /opacity var\(--dur-state\)/.test(h)), '點圖換期 200ms');
  assert.ok(found['src/components/figures/DomeSvg.astro'].some((h) => /stroke-width var\(--dur-ring\)/.test(h)), '距離環 150ms');
  assert.ok(found['src/styles/base.css'].every((h) => /var\(--dur-micro\)/.test(h)), '連結底線 120ms');
});

test('D-C128 換頁：所有站內頁面淡入淡出 200ms；資料夾→視窗用 --dur-open；頂列固定命名；減少動態 navigation: none；沒有 @keyframes 與 animation 簡寫', () => {
  assert.match(motion, /@view-transition \{ navigation: auto; \}/);
  assert.match(motion, /::view-transition-group\(root\) \{ animation-duration: var\(--dur-state\); animation-timing-function: var\(--ease-out\); \}/);
  assert.match(motion, /::view-transition-group\(casewin\) \{ animation-duration: var\(--dur-open\); animation-timing-function: var\(--ease-out\); \}/);
  assert.match(motion, /\.masthead \{ view-transition-name: masthead; \}/);
  assert.match(motion, /::view-transition-group\(masthead\) \{ animation-duration: var\(--dur-state\); animation-timing-function: var\(--ease-out\); \}/);
  assert.match(motion, /@media \(prefers-reduced-motion: reduce\) \{ @view-transition \{ navigation: none; \} \}/);
  // D-C242：換頁方向只有 vt-in／vt-out 兩個 @keyframes，只用 animation-name 套在 root 快照上（時長、曲線沿用 group），不用 animation 簡寫
  assert.deepEqual([...motion.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]), ['vt-in', 'vt-out']);
  assert.doesNotMatch(motion, /animation\s*:/);
  assert.match(motion, /:root:active-view-transition-type\(fwd\) \{ --vt-x: 12px; \}/, '前進：新頁從右邊 12px 淡入（不整頁滑）');
  assert.match(motion, /:root:active-view-transition-type\(back\) \{ --vt-x: -12px; \}/, '返回：新頁從左邊滑入');
  assert.match(motion, /:root:active-view-transition-type\(fwd, back\)::view-transition-group\(root\) \{ animation-duration: var\(--dur-open\); \}/);
  assert.match(motion, /::view-transition-old\(root\) \{ animation-name: vt-out; \}/);
  assert.match(motion, /::view-transition-new\(root\) \{ animation-name: vt-in; \}/);
  assert.doesNotMatch(motion, /plate/, '大巨蛋版畫形變（plate）被資料夾→視窗取代（D-C26）');
  assert.match(read('src/layouts/Base.astro'), /import '~\/styles\/motion\.css';/);
  assert.equal((files('src').filter((f) => /\.(css|astro)$/.test(f)).map((f) => strip(read(f).replace(/<script[\s\S]*?<\/script>/g, ''))).join('\n').match(/view-transition-name\s*:/g) ?? []).length, 1, 'masthead 固定命名且全站只有一處');
  assert.doesNotMatch(read('src/layouts/Base.astro') + read('astro.config.ts'), /ClientRouter/);
});

test('D-C128、D-C241、D-C242 換頁 script：只有「資料夾 ↔ 視窗」共享元素（首頁 → 案例頁、案例頁 → 專案頁）；其他站內換頁依前進／返回加 type', () => {
  assert.match(script, /addEventListener\('pageswap'/);
  assert.match(script, /addEventListener\('pagereveal'/);
  assert.match(script, /\[data-folder="' \+ b \+ '"\] \.fi/);
  assert.match(script, /\[data-case-win\]/);
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /replace\(\/\^\\\/en\\\/\/, '\/'\)/, '中英是同一頁：比對時拿掉 /en/');
  assert.equal((script.match(/skipTransition\(\)/g) ?? []).length, 0, '站內換頁不取消原生 root 淡入淡出');
  assert.match(script, /r && r\.bottom > 0 && r\.top < innerHeight/, '資料夾不在畫面內就不形變（改用方向滑動）');
  assert.match(script, /navigationType === 'traverse' \? n\.entry\.index < n\.from\.index/, '瀏覽器上一頁＝返回');
  assert.match(script, /a\[rel=prev\],a\[rel=next\]/, '上一件／下一件照連結方向');
  assert.match(script, /depth\(location\.href\) < depth\(from\)/, '往上一層＝返回');
  assert.match(script, /if \(vt\.types\) vt\.types\.add\(back \? 'back' : 'fwd'\)/, '不支援 type 的瀏覽器照舊淡入淡出');
  assert.match(script, /bare\(from\) === bare\(location\.href\)\) return/, '中英切換（同一頁）不滑');
  assert.match(script, /viewTransitionName = 'casewin'/);
  assert.ok(gzipSync(script).length <= 900, `inline script ${gzipSync(script).length} B gzip，上限約 0.9 KB（tech-spec 4.5 的 0.7 KB，D-C242 加了換頁方向後放寬）`);
  // 只有首頁的作品資料夾（WorkFolders）、案例頁的專案資料夾（ProjectFolders）與案例頁／專案頁的視窗（Case）帶標記
  assert.match(read('src/components/ProjectFolders.astro'), /data-folder=\{`\$\{work\.id\}\/\$\{x\.id\}`\}/);
  assert.match(read('src/components/WorkFolders.astro'), /class="fold-link folder-host" href=\{href\(w\)\} data-folder=\{w\.id\}/);
  assert.match(read('src/layouts/Case.astro'), /<section class:list=\{\[project \? 'project-content' : 'win cwin'\]\} aria-label=\{title\} data-case-win>/);
  assert.match(read('src/components/FolderIcon.astro'), /<svg class:list=\{\['fi'/);
});

test('Speculation Rules：站內文件使用 moderate 預取，排除 PDF、OG 與下載連結', () => {
  assert.match(head, /<script type="speculationrules" is:inline>/);
  assert.match(head, /"prefetch"/);
  assert.match(head, /"eagerness":"moderate"/);
  assert.match(head, /\/resume\/\*/);
  assert.match(head, /\/og\/\*/);
  assert.match(head, /a\[download\]/);
  assert.doesNotMatch(head, /"prerender"/);
  assert.match(read('astro.config.ts'), /'inline-speculation-rules'/);
  assert.doesNotMatch(read('vercel.json'), /script-src/, 'HTTP 標頭不列 script-src：script 的放行只在 Astro 產生的 meta CSP（雜湊自動更新）');
});
