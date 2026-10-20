// build 後檢查（scripts/check-head.ts）的新增項目：用假的 dist 試，確認放過對的、擋下錯的。
// 假的 dist 只有一頁最小的 HTML；<head> 的 SEO 項目在預覽模式只警告，所以只看 always 的項目（E-VENN-05、E-STRATA-01、E-FIG2-01、E-CSS-01、E-JS-01、E-IMG-01、E-DEV-01、E-INT-23）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { jpeg, png, webp } from './helpers/fake-images.ts';

const N = 60;
const VALUE = 45; // 2025.08
const x = `${(((VALUE + 0.5) / N) * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
const data = { n: N, m: Array.from({ length: N }, (_, i) => `m${i}`), t: ['2025.08　進行中：KPMG'], i: Array(N).fill(0) };

const good = {
  venn: '<svg class="venn venn-wide" width="160" height="126" aria-hidden="true" focusable="false"><g><circle class="set place"></circle></g><text>3</text></svg>',
  strata: `<section id="experience"><p class="readout ff-ui" data-readout>2025.08　進行中：KPMG</p>
<div class="plot" data-strata="${JSON.stringify(data).replace(/"/g, '&quot;')}"><svg class="strata-svg" aria-hidden="true"><svg class="ground" x="0" y="0"><path d="M0 52H44V42H56V52H60" vector-effect="non-scaling-stroke"></path></svg><g class="cursor"><line x1="${x}" x2="${x}" y1="16" y2="348"></line><text x="${x}">2025.08</text></g></svg>
<input class="slider" type="range" min="0" max="59" step="1" value="${VALUE}" aria-label="選擇月份" aria-valuetext="2025.08　進行中：KPMG" hidden data-js-only></div></section>`,
  fig2: '<figure class="effects" data-fig="period-effects"><svg><g class="segs"><line class="seg effect" x1="4%" x2="19%" y1="130" y2="130"></line><line class="seg ref" x1="61%" x2="95%" y1="28" y2="28"></line></g></svg></figure>',
};

function run(parts: Partial<typeof good>, css = '', extra = '', files: Record<string, Buffer | string> = {}, env: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'check-head-'));
  try {
    const p = { ...good, ...parts };
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html><head></head><body>${p.venn}${p.strata}${p.fig2}${extra}</body></html>`);
    if (css) { mkdirSync(join(dir, '_astro')); writeFileSync(join(dir, '_astro', 'a.css'), css); }
    for (const [name, content] of Object.entries(files)) { mkdirSync(join(dir, name, '..'), { recursive: true }); writeFileSync(join(dir, name), content); }
    const r = spawnSync(process.execPath, ['scripts/check-head.ts'], { env: { ...process.env, CHECK_DIST: dir, STRICT: '', VERCEL_ENV: '', SHOW_DEV_PAGES: '', ...env }, encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}\n${r.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const codesIn = (out: string) => new Set([...out.matchAll(/\b(E-(?:VENN|STRATA|FIG2|CSS|JS|IMG|DEV|INT|CASE)-\d+)\b/g)].map((m) => m[1]));

test('正確的文氏圖、地層、圖 2 與乾淨的 CSS：新增項目一個都不報', () => {
  const r = run({}, '.a{transition:fill-opacity .6s}');
  assert.deepEqual([...codesIn(r.out)], []);
  assert.equal(r.code, 0, r.out);
});

test('E-VENN-05：文氏圖裡有連結／tabindex／role，或不是 aria-hidden → 擋下（文氏圖不可點）', () => {
  for (const bad of [
    good.venn.replace('aria-hidden="true"', ''),
    good.venn.replace('<text>', '<a href="#x"><text>').replace('</text>', '</text></a>'),
    good.venn.replace('<svg ', '<svg tabindex="0" '),
    good.venn.replace('<svg ', '<svg role="button" '),
  ]) {
    const r = run({ venn: bad });
    assert.ok(codesIn(r.out).has('E-VENN-05'), bad);
    assert.equal(r.code, 1);
  }
});

test('E-STRATA-01：尺規範圍不對、讀數與 valuetext 對不上、游標不在預設月份、地表線有斜線、讀數裡有連結 → 擋下', () => {
  const cases: [string, string][] = [
    ['max 不是 59', good.strata.replace('max="59"', 'max="48"')],
    ['step 不是 1', good.strata.replace('step="1"', 'step="3"')],
    ['valuetext 對不上讀數', good.strata.replace('aria-valuetext="2025.08　進行中：KPMG"', 'aria-valuetext="2025.08　同時進行 2 項"')],
    ['游標不在預設月份', good.strata.replace(`<line x1="${x}" x2="${x}"`, '<line x1="10%" x2="10%"')],
    ['地表線有斜線', good.strata.replace('M0 52H44V42H56V52H60', 'M0 52L44 42L60 52')],
    ['讀數有連結', good.strata.replace('data-readout>2025.08　進行中：KPMG', 'data-readout><a href="/x">2025.08　進行中：KPMG</a>')],
    ['有 live region', good.strata.replace('<p class="readout', '<p aria-live="polite" class="readout')],
    ['沒有 aria-label', good.strata.replace('aria-label="選擇月份" ', '')],
  ];
  for (const [name, bad] of cases) {
    const r = run({ strata: bad });
    assert.ok(codesIn(r.out).has('E-STRATA-01'), name);
    assert.equal(r.code, 1, name);
  }
});

test('E-FIG2-01：圖 2 有垂直的時期線段 → 擋下；沒有標準誤卻畫信賴區間 → 擋下', () => {
  const vertical = good.fig2.replace('x1="4%" x2="19%" y1="130" y2="130"', 'x1="19%" x2="19%" y1="130" y2="28"');
  assert.ok(codesIn(run({ fig2: vertical }).out).has('E-FIG2-01'));
  const ci = good.fig2.replace('</svg>', '<line class="ci" x1="10%" x2="10%" y1="100" y2="160"></line></svg>');
  const r = run({ fig2: ci });
  assert.ok(codesIn(r.out).has('E-FIG2-01'), 'study.yaml 沒有 se，不能有 .ci');
  assert.equal(r.code, 1);
});

test('E-CSS-01：build 出來的 CSS 只准螢光筆的 swipe（不循環）；其他 @keyframes 或 animation、循環的動畫 → 擋下（Y2K 定案：不脈動、不閃爍）', () => {
  for (const css of ['@keyframes pulse{from{opacity:0}to{opacity:1}}', '.dot{animation:pulse 1s infinite}', '.dot{animation-name:pulse}', '@keyframes swipe{from{opacity:0}}@keyframes blink{50%{opacity:0}}', '.hl.play::before{animation:swipe .7s ease infinite}', '.hl.play::before{animation:swipe .7s ease 3}', '.a{animation:spin .7s ease both}']) {
    const r = run({}, css);
    assert.ok(codesIn(r.out).has('E-CSS-01'), css);
    assert.equal(r.code, 1);
  }
  // 螢光筆的 swipe（y2k.css 的寫法，壓縮後）放行；換頁轉場只設 animation-duration，不算動畫宣告
  const ok = run({}, '@keyframes swipe{0%{transform:skewX(-12deg) rotate(-1deg) scaleX(0)}}.hl.play:before{animation:swipe var(--dur-swipe) var(--ease-swipe) both}::view-transition-group(casewin){animation-duration:var(--dur-open)}');
  assert.deepEqual([...codesIn(ok.out)], []);
  assert.equal(ok.code, 0, ok.out);
});

test('E-IMG-01：dist 裡的照片帶 EXIF／GPS／XMP、寬度超過 2000px、_astro 裡的照片不是 webp → 擋下；乾淨的 webp 與 og 的 png 放行', () => {
  const ok = run({}, '', '', { '_astro/photo.abc.webp': webp({ width: 1600 }), 'og/zh/home.png': png({ width: 1200, height: 630 }) });
  assert.deepEqual([...codesIn(ok.out)], []);
  assert.equal(ok.code, 0, ok.out);
  const cases: [string, Record<string, Buffer>][] = [
    ['webp 帶 GPS', { '_astro/a.webp': webp({ gps: true }) }],
    ['webp 帶 EXIF', { '_astro/a.webp': webp({ exif: true }) }],
    ['webp 帶 XMP', { '_astro/a.webp': webp({ xmp: true }) }],
    ['webp 寬度 2400', { '_astro/a.webp': webp({ width: 2400 }) }],
    ['_astro 裡的照片是 jpeg（不是 webp）', { '_astro/a.jpg': jpeg() }],
    ['public 的 jpeg 帶 GPS', { 'photos/a.jpg': jpeg({ gps: true }) }],
    ['og 的 png 帶 EXIF', { 'og/zh/home.png': png({ exif: true }) }],
  ];
  for (const [name, files] of cases) {
    const r = run({}, '', '', files);
    assert.ok(codesIn(r.out).has('E-IMG-01'), name);
    assert.equal(r.code, 1, name);
  }
  // public 的 jpeg 不要求 webp（不是 Astro 管線的輸出），只要求乾淨與寬度
  assert.deepEqual([...codesIn(run({}, '', '', { 'photos/a.jpg': jpeg() }).out)], []);
});

test('E-DEV-01：dist 裡有開發用頁面（/dev/…）→ 擋下；只有預覽版設了 SHOW_DEV_PAGES=1 才放行，正式版（STRICT）仍然擋下；dev 頁不做 SEO 與內容檢查', () => {
  const dev = { 'dev/photo-layouts/index.html': '<!doctype html><html><head></head><body>第一作者 +</body></html>' };
  const blocked = run({}, '', '', dev);
  assert.ok(codesIn(blocked.out).has('E-DEV-01'));
  assert.equal(blocked.code, 1);
  const allowed = run({}, '', '', dev, { SHOW_DEV_PAGES: '1' });
  assert.equal(allowed.code, 0, allowed.out);
  assert.ok(codesIn(allowed.out).has('E-DEV-01'), '仍然警告');
  assert.ok(!/E-INT-11|E-INT-10/.test(allowed.out), 'dev 頁不掃內容');
  const strict = run({}, '', '', dev, { SHOW_DEV_PAGES: '1', STRICT: '1' });
  assert.equal(strict.code, 1, '正式版一律擋下');
});

/* ───────── A1：因果用語；放行只有「與完整引用裡的論文題名完全相同的字串」（D-C23） ───────── */
const TITLE_EN = 'The Impact of the Taipei Dome on Surrounding Housing Prices';
const TITLE_ZH = '臺北大巨蛋對周邊房價的影響';
const domePage = (headline: string, citation = `陳竹筠，〈${TITLE_ZH}〉，《土地問題研究季刊》。　[${TITLE_EN}]`, head = '') =>
  `<!doctype html><html><head><title>${headline}</title>${head}</head><body><article class="case"><h1>${headline}</h1><div class="dome-interactive"></div><p class="citation">${citation}</p></article></body></html>`;

test('A1 放行：英文頁的大標、meta 與引用的方括號譯名完全相同 → 不報（含詞表的 “Impact of”）；中文頁沒事', () => {
  const r = run({}, '', '', { 'en/work/taipei-dome/index.html': domePage(TITLE_EN, undefined, `<meta name="description" content="${TITLE_EN}">`), 'work/taipei-dome/index.html': domePage(TITLE_ZH) });
  assert.ok(!codesIn(r.out).has('E-INT-23'), r.out);
  // 重點詞的 <span> 兩側的空白不影響比對
  const marked = domePage(TITLE_EN).replace('Surrounding Housing Prices</h1>', '<span class="acc">Surrounding Housing Prices</span></h1>');
  assert.ok(!codesIn(run({}, '', '', { 'en/work/taipei-dome/index.html': marked }).out).has('E-INT-23'));
});

test('A1 仍然擋：題名之外的因果用語、和題名差一個字的大標、引用裡沒有這個題名的頁面', () => {
  const cases: [string, string][] = [
    ['差一個字', domePage(`${TITLE_EN}s`)],
    ['大標加上因果句', domePage(`${TITLE_EN} and caused prices to fall`)],
    ['引用裡沒有這個譯名', domePage(TITLE_EN, `陳竹筠，〈${TITLE_ZH}〉，《土地問題研究季刊》。`)],
    ['meta 的 description 另寫了因果句', domePage(TITLE_EN, undefined, '<meta name="description" content="The halt caused a fall in prices">')],
    ['中文大標含詞表的詞', domePage('停工造成房價下跌', `〈${TITLE_ZH}〉`)],
  ];
  for (const [name, html] of cases) {
    const r = run({}, '', '', { 'en/work/taipei-dome/index.html': html });
    assert.ok(codesIn(r.out).has('E-INT-23'), name);
    assert.equal(r.code, 1, name);
  }
});

test('E-JS-01：每頁瀏覽器端 JS 超過 8 KB gzip → 擋下（spec 12）', () => {
  // 不可壓縮的亂數字串（base64 12 KB 的隨機位元組），gzip 後仍 > 8 KB
  const noise = randomBytes(12000).toString('base64');
  const r = run({}, '', `<script type="module">var a="${noise}";</script>`);
  assert.ok(codesIn(r.out).has('E-JS-01'));
  assert.equal(r.code, 1);
});

test('E-STRATA-02：地層分段（data-segments）的段數或色帶對不上、同一列的兩段色帶重疊 → 擋下；對的放行（D-A55）', () => {
  // 第 4 層（row 3）分兩段：色帶的 y＝STRATA.top 56＋3×44＋9.5＝197.5
  const li = (n: number, spans: number, minis: number) =>
    `<ol class="layers"><li><span class="period"><span class="span">x</span></span></li><li></li><li></li><li data-segments="${n}"><span class="period">${'<span class="span">組</span>'.repeat(spans)}</span><svg class="mini">${'<rect class="mini-seg" />'.repeat(minis)}</svg></li></ol>`;
  const bars = (list: [number, number][]) => `<g class="bars">${list.map(([x, w]) => `<rect class="bar" x="${x}%" width="${w}%" y="197.5" height="25"></rect>`).join('')}</g>`;
  const withSeg = (items: string, barsHtml: string) => ({ strata: items + good.strata.replace('<g class="cursor"', `${barsHtml}<g class="cursor"`) });
  const ok = run(withSeg(li(2, 2, 2), bars([[40, 13], [65, 22]])));
  assert.deepEqual([...codesIn(ok.out)], []);
  assert.equal(ok.code, 0, ok.out);
  const cases: [string, ReturnType<typeof withSeg>][] = [
    ['手機清單少一段', withSeg(li(2, 1, 2), bars([[40, 13], [65, 22]]))],
    ['迷你時間條少一段', withSeg(li(2, 2, 1), bars([[40, 13], [65, 22]]))],
    ['桌面色帶比段數多', withSeg(li(2, 2, 3), bars([[40, 13], [55, 5], [65, 22]]))],
    ['兩段色帶重疊', withSeg(li(2, 2, 2), bars([[40, 30], [65, 22]]))],
  ];
  for (const [name, c] of cases) {
    const r = run(c);
    assert.ok(codesIn(r.out).has('E-STRATA-02'), name);
    assert.equal(r.code, 1, name);
  }
});

/* ───────── E-INT-36：內部字樣不出現在 HTML（任何模式；審查 HR#3） ───────── */
test('E-INT-36：畫面文字、屬性、註解、meta、地層的 data 裡出現待補／〔未查證〕／委託人／spec／EN pending → 擋下（任何模式）；class="spec" 之類的樣式名稱放行', () => {
  const clean = run({}, '', '<main><dl class="spec ff-ui"><dt>角色</dt><dd>協助複核與資料整理</dd></dl><p>photo pending · to be added</p><svg preserveAspectRatio="none"></svg></main>');
  assert.ok(!codesIn(clean.out).has('E-INT-36'), clean.out);
  assert.equal(clean.code, 0, clean.out);
  const cases: [string, string][] = [
    ['畫面文字：待補', '<p>待補：說明</p>'],
    ['畫面文字：〔未查證〕', '<p>2024〔未查證〕</p>'],
    ['畫面文字：委託人', '<p>寫法待委託人確認</p>'],
    ['畫面文字：spec', '<p>spec 8.3</p>'],
    ['畫面文字：EN pending', '<p>〔EN pending〕</p>'],
    ['屬性：aria-label', '<button aria-label="待補：關閉選單">x</button>'],
    ['屬性：alt', '<img alt="EN pending" src="/a.webp">'],
    ['HTML 註解', '<!-- 規格列：委託人確認 -->'],
    ['地層讀數的 data 屬性', '<div data-strata="{&quot;t&quot;:[&quot;2025.08 〔EN pending〕&quot;]}"></div>'],
  ];
  for (const [name, extra] of cases) {
    const r = run({}, '', extra);
    assert.ok(codesIn(r.out).has('E-INT-36'), name);
    assert.equal(r.code, 1, name);
  }
  // script 與 style 裡的程式碼不掃
  assert.ok(!codesIn(run({}, '', '<script>const a = "待補"; // spec</script><style>.spec{color:red}</style>').out).has('E-INT-36'));
  // dev 頁（/dev/pending）本來就列出待補：不掃（只由 E-DEV-01 管）
  const dev = run({}, '', '', { 'dev/pending/index.html': '<!doctype html><html><head></head><body>待補 委託人 spec</body></html>' }, { SHOW_DEV_PAGES: '1' });
  assert.ok(!codesIn(dev.out).has('E-INT-36'), dev.out);
});

test('E-INT-37：英文頁第一次出現 actual-price registration 一定寫成 “Taiwan\'s actual-price registration (實價登錄)”；之後可以用短寫；沒有這個詞的頁不管', () => {
  const FULL = "Taiwan's actual-price registration (實價登錄)";
  const en = (body: string) => ({ 'en/index.html': `<!doctype html><html><head></head><body>${body}</body></html>` });
  assert.ok(!codesIn(run({}, '', '', en(`<p>Sales records = closed sales in ${FULL}</p><p>Source: actual-price registration</p>`)).out).has('E-INT-37'));
  assert.ok(!codesIn(run({}, '', '', en('<p>No registry here</p>')).out).has('E-INT-37'));
  for (const body of ['<p>Source: actual-price registration</p>', "<p>Taiwan's actual-price registration only</p>", `<p>Data cleaning of actual-price registration</p><p>${FULL}</p>`]) {
    const r = run({}, '', '', en(body));
    assert.ok(codesIn(r.out).has('E-INT-37'), body);
    assert.equal(r.code, 1, body);
  }
  // 中文頁不管
  assert.ok(!codesIn(run({}, '', 'actual-price registration').out).has('E-INT-37'));
});

test('E-FIG2-02：圖 2 有百分比刻度數字或格線 → 擋下；只有 0 基準線與「約一成」標籤放行（審查 HM#6）', () => {
  const ok = '<figure class="effects" data-fig="period-effects"><svg><g class="yaxis"><text>0</text></g><line class="zero" x1="0" x2="100%" y1="28" y2="28"></line><g class="segs"><line class="seg effect" x1="4%" x2="19%" y1="130" y2="130"></line></g><g class="labels"><text>about a tenth lower</text><text>n = 45</text></g></svg></figure>';
  const r = run({ fig2: ok });
  assert.ok(!codesIn(r.out).has('E-FIG2-02'), r.out);
  for (const bad of [ok.replace('<text>0</text>', '<text>0</text><text>−5%</text><text>−10%</text>'), ok.replace('<g class="yaxis">', '<g class="grid"><line x1="0" x2="100%" y1="80" y2="80"></line></g><g class="yaxis">')]) {
    const b = run({ fig2: bad });
    assert.ok(codesIn(b.out).has('E-FIG2-02'));
    assert.equal(b.code, 1);
  }
});

test('E-CASE-01：案例頁規格列有「同時進行／同時期／Concurrent」→ 擋下（D-C27：案例頁不顯示同時進行的作品）；首頁經歷區的「同時進行」放行', () => {
  const page = (dt: string) => `<!doctype html><html><head></head><body><dl class="spec"><div><dt>參與期間</dt><dd>2025.04</dd></div><div><dt>${dt}</dt><dd>x</dd></div></dl></body></html>`;
  for (const dt of ['同時進行', '同時期', 'Concurrent']) {
    const r = run({}, '', '', { 'work/taipei-dome/index.html': page(dt), 'en/work/kpmg-advisory/index.html': page(dt) });
    assert.ok(codesIn(r.out).has('E-CASE-01'), dt);
    assert.equal(r.code, 1, dt);
  }
  assert.ok(!codesIn(run({}, '', '', { 'work/taipei-dome/index.html': page('團隊') }).out).has('E-CASE-01'));
  // 首頁：經歷讀數寫「同時進行 3 項」不算
  assert.ok(!codesIn(run({}, '', '<p>2025.08　同時進行 3 項：KPMG</p>').out).has('E-CASE-01'));
});
