// 手機頂列（F-1，AD 60 第 1 點）與選單（F-7、UX 複審條件）的結構檢查。
// 實際的高度與溢出要在瀏覽器量（scripts/stress-check.mjs：320／339／359／360／375／767，中英，高 48、不溢出），這裡只檢查「規則還在」：
// 規則被拿掉（例如又加回 flex-wrap、語言切換又放回頂列）時，不用開瀏覽器也會失敗。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ui } from '../src/i18n/ui.ts';
import { MASTHEAD_WIDTHS } from '../src/lib/limits.ts';

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/** 取出 @media (...) { ... } 的內容（大括號配對） */
function mediaBlock(css: string, query: string): string {
  const at = css.indexOf(`@media (${query})`);
  if (at < 0) return '';
  const open = css.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return '';
}

/** 回傳違反的規則（空陣列＝都在） */
export function mastheadProblems(masthead: string, footer: string): string[] {
  const out: string[] = [];
  const css = stripComments(masthead.slice(masthead.indexOf('<style>')));
  const mobile = mediaBlock(css, 'max-width: 767px');
  if (!/\.masthead-row\s*\{[^}]*flex-wrap:\s*nowrap/.test(mobile)) out.push('<768 頂列沒有 flex-wrap: nowrap（會折成兩行，錨點標題被蓋住）');
  if (!/\.tools-lang[^{]*\{[^}]*display:\s*none/.test(mobile)) out.push('<768 頂列的語言切換沒有收起（語言切換移進選單）');
  if (!/\.menu-toggle\s*\{[^}]*padding-inline:\s*0[^}]*\}/.test(css) || !/\.menu-toggle\s*\{[^}]*min-width:\s*var\(--target\)/.test(css)) out.push('選單鈕要 padding-inline: 0 與 min-width: var(--target)');
  if (!/@media \(max-width: 359px\)\s*\{[^}]*:lang\(en\)[^}]*\.pdf/.test(css)) out.push('英文 ≤359px 沒有收起「 request」');
  if (!/:lang\(en\)\) \.masthead-name \.name-short \{ display: inline; \}/.test(mobile) || !/\.name-short ~ \.name-full \{ display: none; \}/.test(mobile)) out.push('<768 英文頁頂列沒有改用短名（D-C13：Chu-Yun (Rita) Chen 放不下 320 寬）');
  if (!/\.site-menu\s*\{[^}]*padding:\s*0 var\(--gutter\)/.test(css)) out.push('選單內容左右沒有留 --gutter（F-7）');
  const html = masthead.slice(0, masthead.indexOf('<style>'));
  const close = html.indexOf('{u.menuClose}');
  const lang = html.indexOf('class="menu-lang');
  const sections = html.indexOf('class="menu-sections"');
  if (!(close >= 0 && lang > close && sections > lang)) out.push('選單裡的語言切換要在關閉鈕之後、導覽連結之前（最上面）');
  if (!/<span class="tools-lang">/.test(html)) out.push('頂列右側的語言切換要包在 .tools-lang 裡（<768 收起）');
  if (!/<LangSwitch/.test(footer)) out.push('頁尾沒有語言切換連結（手機頂列沒有語言切換）');
  return out;
}

test('手機頂列：<768 不折行、語言切換在選單最上面、英文 ≤359px 只顯示 Résumé、選單左右留 --gutter、頁尾有語言切換', () => {
  assert.deepEqual(mastheadProblems(read('components/Masthead.astro'), read('components/Footer.astro')), []);
});

test('這個檢查擋得住：拿掉 nowrap、把語言切換放回頂列、拿掉選單內距或頁尾連結都會被抓到', () => {
  const m = read('components/Masthead.astro');
  const f = read('components/Footer.astro');
  assert.ok(mastheadProblems(m.replace('.masthead-row { flex-wrap: nowrap; }', ''), f).some((p) => p.includes('nowrap')));
  assert.ok(mastheadProblems(m.replace('.tools-lang, .nav-links { display: none; }', '.nav-links { display: none; }'), f).some((p) => p.includes('語言切換')));
  assert.ok(mastheadProblems(m.replace('padding: 0 var(--gutter);', ''), f).some((p) => p.includes('--gutter')));
  assert.ok(mastheadProblems(m, f.replace('<LangSwitch', '<span')).some((p) => p.includes('頁尾')));
  assert.ok(mastheadProblems(m.replace('min-width: var(--target);', ''), f).some((p) => p.includes('選單鈕')));
  // 語言切換放到導覽連結之後
  const moved = m.replace('          <p class="menu-lang ff-ui"><LangSwitch {locale} {path} /></p>\n', '').replace('<ul class="menu-sections">', '<ul class="menu-sections"><p class="menu-lang ff-ui"></p>'); // D-C140：語言切換在選單頂端那一列
  assert.ok(mastheadProblems(moved, f).some((p) => p.includes('最上面')));
});

test('下載履歷鈕：中英標籤與窄螢幕尾段拆分；頂列開啟原生 popover chooser', () => {
  assert.equal(ui.zh.resume, '下載履歷');
  assert.equal(ui.zh.resumeTail, '');
  assert.equal(ui.en.resume, 'Download résumé');
  assert.equal(ui.en.resumeTail, ' résumé');
  assert.equal(ui.en.resume.slice(0, ui.en.resume.length - ui.en.resumeTail.length), 'Download');
  for (const l of ['zh', 'en'] as const) assert.doesNotMatch(ui[l].resume, /PDF/);
  const m = read('components/Masthead.astro');
  assert.match(m, /<button class="button"[^>]*popovertarget="resume-chooser"/);
  assert.match(m, /id="resume-chooser" class="resume-chooser resume-card-shadow" popover/);
  assert.match(m, /href=\{`\$\{home\}#resume-request`\}/);
});

test('頂列驗收寬度：320、339、359、360、375、767（AD 60 第 1 點），壓力檢查用同一份清單', () => {
  assert.deepEqual([...MASTHEAD_WIDTHS], [320, 339, 359, 360, 375, 767]);
});

test('D-C145：桌面下拉選單點一下定住（滑鼠、觸控都一樣）、再點一次才前往；鍵盤 Enter 照舊直接前往；定住時淡墨色接住點擊，點它只收起', () => {
  const m = read('components/Masthead.astro');
  assert.match(m, /if \(e\.detail === 0\) return;/, '鍵盤觸發的 click（detail 0）不攔');
  assert.match(m, /if \(!it\.classList\.contains\('is-open'\)\) \{ e\.preventDefault\(\);/, '第一次點只定住，不前往');
  assert.doesNotMatch(m, /touch &&/, '定住不只限觸控');
  assert.match(stripComments(m), /\.nav-item\.is-open > \.mega::after \{ pointer-events: auto; \}/);
  // 工程審查：收起（is-shut）後鍵盤 Tab 回來要能展開；Esc 先移焦點再收起，不被 focusin 解除
  assert.match(m, /addEventListener\('focusin', \(e\) => \{ if \(!it\.contains\(e\.relatedTarget as Node \| null\)\) it\.classList\.remove\('is-shut'\); sync\(\); \}\);/);
  assert.match(m, /top\(it\)\.focus\(\);[^\n]*\n\s*it\.classList\.remove\('is-open'\); it\.classList\.add\('is-shut'\);/);
});

test('D-C154：語言懸浮球每一頁都有（Base），右下角固定；平常 75% 不透明、碰到或鍵盤移到才完全不透明；沒有 JS 時是連到另一種語言的一般連結；按下去打開中英並列的語言視窗；頂列的語言切換保留', () => {
  const base = read('layouts/Base.astro');
  assert.match(base, /<LangBall \{locale\} \{path\} \/>/);
  const b = read('components/LangBall.astro');
  assert.match(b, /\.lang-ball \{ position: fixed; right: var\(--gutter\); bottom: var\(--gutter\);[^}]*opacity: \.75; transition: opacity var\(--dur-micro\)/);
  assert.match(b, /\.lang-ball:hover, \.lang-ball:focus-visible \{ opacity: 1; \}/);
  assert.match(b, /<a class="lang-ball" href=\{localePath\(to, path\)\} hreflang=\{hreflang\[to\]\} aria-haspopup="dialog" data-lang-switch data-lang-ball>/);
  assert.match(b, /<h2 id="lang-h"><span lang=\{inlineLang\.zh\}>語言<\/span> <span lang=\{inlineLang\.en\}>Language<\/span><\/h2>/);
  assert.doesNotMatch(stripComments(b.match(/<style>([\s\S]*?)<\/style>/)![1]), /border-radius|box-shadow/, '球是 SVG 像素畫，不用圓角與陰影');
  assert.match(read('scripts/lang-ball.ts'), /e\.preventDefault\(\);\s*if \(!dlg\.open/);
  assert.match(read('components/Masthead.astro'), /<span class="tools-lang"><LangSwitch \{locale\} \{path\} \/><\/span>/, '頂列的語言切換保留（委託人 2026-11-25）');
});
