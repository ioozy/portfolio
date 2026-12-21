// 視覺方向定案（2026-10-19，D-C18–D-C26）釘住的項目：委託人看過 AD 的 ab2 之後的三項修改、資料夾圖示（單一可替換的元件）、
// 螢光筆與 RGB 色偏的用法、距離環篩選（不用 JS、不露出距離）、像素點綴、大巨蛋大標＝論文題名。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BITMAPS, size, runs } from '../src/lib/pixels.ts';
import { citationTitles } from '../src/lib/integrity-patterns.ts';
import { RING_STEPS, ringOf } from '../src/lib/dome.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));
const tokens = read('src/styles/tokens.css');
const y2k = strip(read('src/styles/y2k.css'));

test('委託人的三項修改（D-C22）：RGB 色偏 1.5px、洋紅 32%、青 36%；dome 大標＝論文題名；導讀的小資料夾是圓角淺藍', () => {
  assert.match(tokens, /--rgb-shift:\s*1\.5px;/);
  assert.match(tokens, /--rgb-a:\s*rgb\(236 72 140 \/ \.32\);/);
  assert.match(tokens, /--rgb-b:\s*rgb\(40 176 240 \/ \.36\);/);
  assert.match(y2k, /\.rgb\s*\{\s*text-shadow:\s*calc\(-1 \* var\(--rgb-shift\)\) 0 0 var\(--rgb-a\),\s*var\(--rgb-shift\) 0 0 var\(--rgb-b\);/);
  // 圓角淺藍的資料夾：前片與後片的路徑是 4 單位的圓角弧；後片用 --fold-back、前片的漸層由 --fold-front 起（SvgDefs 的 .fg1／.fg2）
  const icon = read('src/components/FolderIcon.astro');
  assert.match(icon, /const FRONT = 'M2 19a4 4 0 0 1 4-4h52a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z';/);
  assert.match(icon, /\.fi-back \{ fill: var\(--fold-back\);/);
  assert.match(y2k, /\.svg-defs \.fg1 \{ stop-color: var\(--fold-front\); \}/);
  assert.match(read('src/components/Cover.astro'), /<FolderIcon size="sm" class="mini" \/>/);
  // 淺藍：兩個資料夾色都比 --ui 淺（亮度高）
  const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).reduce((a, v, i) => a + [0.2126, 0.7152, 0.0722][i] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), 0);
  const c = (n: string) => tokens.match(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`))![1];
  assert.ok(lum(c('fold-front')) > 0.7 && lum(c('fold-back')) > 0.4 && lum(c('fold-back')) < lum(c('fold-front')));
});

test('大巨蛋大標＝論文題名（D-C23）：中文大標與完整引用的〈題名〉相同；英文是團隊譯名，引用題名只中文原文＋英文方括號譯名；A1 放行只對這個字串', () => {
  const md = read('src/content/work/taipei-dome.md');
  const headline = md.match(/^headline: \{ zh: ([^,]+), en: ([^}]+?) \}/m)!;
  assert.equal(headline[1], '臺北大巨蛋對周邊房價的影響');
  assert.equal(headline[2], 'The Impact of the Taipei Dome on Surrounding Housing Prices');
  const text = md.match(/^\s+text: (.+)$/m)![1];
  const titleEn = md.match(/^\s+titleEn: ([^#\n]+?)\s*(?:#.*)?$/m)![1];
  assert.deepEqual(citationTitles({ text, titleEn }), [headline[1], headline[2]]);
  assert.ok(text.includes(`〈${headline[1]}〉`), '完整引用的題名＝大標');
  assert.doesNotMatch(text, /The Impact/, '完整引用只用中文原文；英文頁在引用後面另附方括號譯名');
  assert.match(read('src/layouts/Case.astro'), /\[\{[^}]*titleEn[^}]*\}\]|\[\{c\.citation\.titleEn\}\]|titleEn/, '英文頁的引用後面用方括號標示為譯名');
  // 作者順序只出現在完整引用；「共同作者」
  assert.doesNotMatch(read('src/content/work/taipei-dome.md'), /第一作者|首位作者/);
});

test('資料夾圖示是單一可替換的元件（FolderIcon.astro）：導讀、首頁作品區、案例視窗標題列都用它；size xs／sm／lg、state default／open；viewBox 64×48；沒有 style 屬性', () => {
  const icon = read('src/components/FolderIcon.astro');
  assert.match(icon, /size\?: 'xs' \| 'sm' \| 'lg';/);
  assert.match(icon, /state\?: 'default' \| 'open';/);
  assert.match(icon, /viewBox="0 0 64 48"/);
  assert.doesNotMatch(icon.split('---')[2].split('<style>')[0], /\sstyle=/, 'CSP 不允許 style 屬性');
  const users = files('src').filter((f) => /\.astro$/.test(f) && f !== 'src/components/FolderIcon.astro' && /<FolderIcon\b/.test(read(f))).sort();
  assert.deepEqual(users, ['src/components/Cover.astro', 'src/components/ProjectFolders.astro', 'src/components/WorkFolders.astro', 'src/layouts/Case.astro', 'src/pages/dev/[page].astro']); // ProjectFolders：作品頁的專案資料夾（D-C107）
  assert.match(read('src/components/Cover.astro'), /<FolderIcon size="sm"/);
  assert.match(read('src/components/WorkFolders.astro'), /<FolderIcon size="lg"/);
  assert.match(read('src/layouts/Case.astro'), /<FolderIcon size="xs" state="open" \/>/);
  // 別的地方沒有自己畫資料夾（共用 defs 以外的資料夾路徑只在這個元件裡）
  const own = files('src').filter((f) => /\.(astro|css)$/.test(f) && f !== 'src/components/FolderIcon.astro' && /M2 8a4 4 0 0 1 4-4h15\.5/.test(read(f)));
  assert.deepEqual(own, []);
  // hover、focus-visible、is-open、aria-current 四種狀態
  const css = icon.split('<style>')[1];
  assert.match(css, /\.folder-host:hover\) \.fi, :global\(\.folder-host:focus-visible\) \.fi \{ transform: translateY\(-2px\); \}/);
  assert.match(css, /\.is-open \.fi-front, :global\(\.folder-host\.is-open\) \.fi-front, :global\(\.folder-host\[aria-current\]\) \.fi-front/);
  // 共用的漸層與裁切在 SvgDefs
  const defs = read('src/components/SvgDefs.astro');
  for (const id of ['fi-grad', 'fi-gloss', 'holo', 'fi-clip']) assert.match(defs, new RegExp(`id="${id}"`), id);
});

test('資料夾打開成視窗：首頁的資料夾連結（folder-host）與案例視窗（data-case-win）是跨頁轉場的共享元素；導讀小資料夾與作品區資料夾的連結帶 folder-host', () => {
  assert.match(read('src/components/WorkFolders.astro'), /class="fold-link folder-host" href=\{href\(w\)\} data-folder=\{w\.id\}/);
  assert.match(read('src/components/Cover.astro'), /folder-host/);
  assert.match(read('src/layouts/Case.astro'), /data-case-win/);
});

test('像素點綴（pixels.ts）：點陣尺寸與 rect 合併；每種點陣只用已定義的顏色字母', () => {
  assert.deepEqual(size('star'), { w: 7, h: 7 });
  assert.deepEqual(size('folder'), { w: 16, h: 10 });
  assert.deepEqual(size('cursor'), { w: 11, h: 18 });
  assert.deepEqual(size('tri'), { w: 5, h: 7 });
  assert.deepEqual(size('heart'), { w: 8, h: 7 });
  assert.deepEqual(size('batt'), { w: 11, h: 4 });
  // 同一列相連的同色像素合成一個 rect：星星 7 列合成 7 個 run（每列一段）
  assert.equal(runs('star').length, 7);
  assert.deepEqual(runs('star', 'holo').map((r) => r.cls), Array(7).fill('g'));
  assert.deepEqual(runs('star', 'white')[3], { cls: 'w', x: 0, y: 3, w: 7 });
  assert.deepEqual(runs('tri', 'ui').map((r) => [r.y, r.w]), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 3], [5, 2], [6, 1]]);
  assert.ok(runs('batt').some((r) => r.cls === 'w2'), '半透明白 W → w2');
  const px = strip(read('src/styles/y2k.css'));
  for (const kind of Object.keys(BITMAPS) as (keyof typeof BITMAPS)[]) for (const r of runs(kind)) assert.match(r.cls, /^[a-z0-9]+$/, `${kind} 的顏色類別`);
  assert.match(px, /\.px \.b \{ fill: var\(--fold-front\); \}/);
});

test('螢光筆（黃色只用在這裡）：--hl 只在 .hl::before 用；進入畫面才畫（reveal.ts 加 .play），沒有 JS 或減少動態時直接是畫好的', () => {
  const uses = files('src').filter((f) => /\.(astro|css)$/.test(f) && !f.endsWith('tokens.css')).filter((f) => /var\(--hl\)/.test(strip(read(f))));
  assert.deepEqual(uses, ['src/styles/y2k.css']);
  assert.match(y2k, /\.hl::before \{[^}]*background: var\(--hl\)/);
  assert.match(y2k, /@media \(scripting: enabled\) \{ \.hl\[data-anim\]:not\(\.play\)::before \{ transform:[^}]*scaleX\(0\)/, '有 JS 時才預先收起');
  const js = read('src/scripts/reveal.ts');
  assert.match(js, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/);
  assert.match(js, /classList\.add\('play'\)/);
  assert.match(js, /io\.unobserve\(e\.target\)/, '只畫一次');
});

test('RGB 色偏只用在首頁的大字（主張句、區塊大標）：.rgb 沒有用在內文與小字；案例頁 H1 不用（D-C35）', () => {
  const uses = files('src').filter((f) => f.endsWith('.astro')).flatMap((f) => [...read(f).matchAll(/class(?::list)?=\{?["'\[]([^"'\]]*)\brgb\b/g)].map((m) => `${f}：${m[1]}`));
  assert.ok(uses.length >= 2 && uses.length <= 8, `用到 .rgb 的地方 ${uses.length} 處：${uses.join('；')}`);
  assert.ok(!uses.some((u) => u.startsWith('src/layouts/Case.astro')), '案例頁 H1 不用 RGB 色偏（D-C35）');
  for (const u of uses) assert.match(u, /headline|claim|sec-zh|case-h|ff-display|finding|sec|title/, u);
});

test('距離環篩選（不用 JS、不露出距離）：radio＋:has()；選項是 500／1000／1250 m；點只帶 ring class，不帶距離數字；ringOf 的邊界含下限、不含上限（和表 1 同一條規則，審查 HM#6）', () => {
  assert.deepEqual([...RING_STEPS], [500, 1000, 1250]);
  assert.equal(ringOf(499.9), 500);
  assert.equal(ringOf(500), 1000);
  assert.equal(ringOf(1000), 1250);
  assert.equal(ringOf(1249.9), 1250);
  assert.equal(ringOf(1250), 2500);
  const win = read('src/components/figures/PlotWindow.astro');
  assert.match(win, /name="dome-ring" value="all" checked/);
  assert.match(win, /RING_STEPS\.map\(\(m\) => <label><input class="vh" type="radio" name="dome-ring" value=\{m\} \/>/);
  const svg = read('src/components/figures/DomeSvg.astro');
  const dotLines = strip(svg).split('\n').filter((l) => /<circle class:list=\{\['dot'/.test(l));
  assert.ok(dotLines.length >= 4, '底層與上層、單點與疊點');
  for (const l of dotLines) assert.doesNotMatch(l, /data-|dist|\bid=/, `點只帶位置、期別與環的 class：${l.trim().slice(0, 80)}`);
  const page = read('src/components/figures/PlotWindow.astro') + read('src/components/figures/DomeDots.astro');
  assert.doesNotMatch(strip(page.split('<style')[0]), /addEventListener|<script/, '篩選全在 CSS');
});

test('動畫清單的值取自樣稿：螢光筆 0.7 秒、資料夾 0.18 秒、距離環 0.15 秒、打開成視窗 0.28 秒；沒有脈動、閃爍、數字跳動', () => {
  for (const [k, v] of [['swipe', 700], ['fold', 180], ['ring', 150], ['open', 280]] as const) assert.match(tokens, new RegExp(`--dur-${k}:\\s+${v}ms;`));
  const src = files('src').filter((f) => /\.(css|astro|ts)$/.test(f)).map((f) => strip(read(f))).join('\n');
  assert.doesNotMatch(src, /\binfinite\b|@keyframes (?!swipe|vt-in|vt-out)|requestAnimationFrame|setInterval/, '不脈動、不閃爍、不用計時器（vt-in／vt-out 是換頁方向的一次性位移，D-C242）');
  assert.doesNotMatch(src, /countUp|count-up|data-count/i, '不做數字跳動');
});

test('D-C237：首頁資料夾的照片位放作品頁的第一張照片（原色、裁成 38:16、176×74 webp）；沒有照片的作品照舊是藍色色塊', () => {
  const icon = read('src/components/FolderIcon.astro');
  assert.match(icon, /img \? <image class="fi-img" href=\{img\} x="12" y="9" width="38" height="16" preserveAspectRatio="xMidYMid slice" \/> : <rect class="fi-duo"/);
  assert.doesNotMatch(icon.split('<style>')[1], /\.fi-img/, '照片保留原色：不套雙色調、不加濾鏡');
  const wf = read('src/components/WorkFolders.astro');
  assert.match(wf, /const PEEK_IMG = \{ width: 176, height: 74 \} as const;/, '照片位約 88px 寬，2 倍螢幕（38:16）');
  assert.match(wf, /peekOf\(w\) === 'duo' \? w\.data\.photos\?\.\[0\]/, '只換照片位，大巨蛋點圖與 KPMG 文件不動');
  assert.match(wf, /format: PHOTO\.format/);
  assert.match(wf, /img=\{peekImg\.get\(w\.id\)\}/);
});
