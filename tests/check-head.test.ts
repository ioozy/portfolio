// build 後檢查（scripts/check-head.ts）的新增項目：用假的 dist 試，確認放過對的、擋下錯的。
// 假的 dist 只有一頁最小的 HTML；<head> 的 SEO 項目在預覽模式只警告，所以只看 always 的項目（E-VENN-05、E-STRATA-01、E-FIG2-01、E-CSS-01、E-JS-01）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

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

function run(parts: Partial<typeof good>, css = '', extra = '') {
  const dir = mkdtempSync(join(tmpdir(), 'check-head-'));
  try {
    const p = { ...good, ...parts };
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html><head></head><body>${p.venn}${p.strata}${p.fig2}${extra}</body></html>`);
    if (css) { mkdirSync(join(dir, '_astro')); writeFileSync(join(dir, '_astro', 'a.css'), css); }
    const r = spawnSync(process.execPath, ['scripts/check-head.ts'], { env: { ...process.env, CHECK_DIST: dir, STRICT: '', VERCEL_ENV: '' }, encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}\n${r.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const codesIn = (out: string) => new Set([...out.matchAll(/\b(E-(?:VENN|STRATA|FIG2|CSS|JS)-\d+)\b/g)].map((m) => m[1]));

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

test('E-CSS-01：build 出來的 CSS 有 @keyframes 或 animation → 擋下（N18）', () => {
  for (const css of ['@keyframes pulse{from{opacity:0}to{opacity:1}}', '.dot{animation:pulse 1s infinite}', '.dot{animation-name:pulse}']) {
    const r = run({}, css);
    assert.ok(codesIn(r.out).has('E-CSS-01'), css);
    assert.equal(r.code, 1);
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
