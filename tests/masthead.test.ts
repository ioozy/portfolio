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
  assert.match(m, /top\(here\)\.focus\(\);[^\n]*\n\s*for \(const it of open\) \{ it\.classList\.remove\('is-open'\); it\.classList\.add\('is-shut'\); \}/);
  // 外部檢查 2026-12-21：Esc 收起所有展開中的下拉層（不只第一個）；捲動時收起點住或游標停著的那一層（鍵盤 Tab 進去的不收）
  assert.match(m, /const open = megas\.filter\(isOpen\);/);
  assert.match(m, /addEventListener\('scroll', \(\) => \{\s*if \(Math\.abs\(scrollY - sy\) < 8\) return;/);
  assert.match(m, /isOpen\(it\) && it\.matches\('\.is-open, :hover'\)/);
});

test('D-C160：右下角的懸浮選單每一頁都有（Base），取代 D-C154 的語言球；沒有 JS 時主球是連到另一種語言的一般連結；選項收起時 inert；閱讀模式只在有這個功能的頁面、換頁前就套用；頂列的語言切換保留', () => {
  const base = read('layouts/Base.astro');
  assert.match(base, /<FloatMenu \{locale\} \{path\} \{readable\} \/>/);
  assert.match(base, /<html lang=\{htmlLang\[locale\]\} data-readable=\{readable \|\| undefined\}>/);
  assert.doesNotMatch(base, /LangBall/);
  const f = read('components/FloatMenu.astro');
  assert.match(f, /\.fm \{ position: fixed; right: var\(--gutter\); bottom: var\(--gutter\);/);
  assert.match(f, /<a class="fm-main" href=\{localePath\(to, path\)\} hreflang=\{hreflang\[to\]\} data-lang-switch data-fm-main aria-label=\{u\.langSwitch\} data-label=\{u\.floatMenu\.label\}>/, '沒有 JS：主球是換語言的連結，報讀名稱也是換語言');
  assert.match(f, /<ul class="fm-list" id="fm-list" role="list" inert>/, '收起時選項不能被 Tab 走到');
  assert.match(f, /\{readable && \(\s*<li>\s*<button class="fm-item" type="button" data-read-toggle>/, '閱讀模式只在有這個功能的頁面');
  assert.match(f, /\.fm\.open \.fm-x \{ opacity: 1; transform: rotate\(45deg\); \}/, '打開時星星轉 45 度成「×」');
  const js = read('scripts/float-menu.ts');
  assert.match(js, /e\.preventDefault\(\);\s*setOpen\(!fm\.classList\.contains\('open'\)\);/);
  assert.match(js, /fmList\.inert = !open;/);
  assert.match(js, /if \(e\.key === 'Escape' && fm\.classList\.contains\('open'\)\) setOpen\(false, true\);/);
  assert.match(read('components/Head.astro'), /<script is:inline>try\{var d=document\.documentElement;if\(d\.hasAttribute\('data-readable'\)&&localStorage\.getItem\('read-mode'\)==='1'\)d\.classList\.add\('read'\)\}catch\(e\)\{\}<\/script>/, '換頁前就套用閱讀模式');
  assert.match(read('components/Masthead.astro'), /<span class="tools-lang"><LangSwitch \{locale\} \{path\} \/><\/span>/, '頂列的語言切換保留（委託人 2026-11-25）');
});

test('D-C162：選項是滾輪（圓心在畫面外的圓）；選項沿圓弧移動（rotate→translateX→轉回來，CSS 轉場）；收起時整個輪子轉回球後面；畫面太矮才能轉（拖曳、滾輪、Tab），放得下時不攔頁面捲動', () => {
  const f = read('components/FloatMenu.astro');
  assert.match(f, /transform: rotate\(var\(--a\)\) translateX\(var\(--r\)\) rotate\(calc\(var\(--a\) \* -1\)\) scale\(var\(--sc\)\);/, '沿圓弧移動、字保持正的');
  assert.match(f, /--a: calc\(150\.255deg \+ \(var\(--k\) \+ 1\) \* 16\.668deg - var\(--off, 0deg\) - var\(--spin\)\);/);
  assert.match(f, /\.fm\.open \.fm-list > li \{ --spin: 0deg; opacity: 1; pointer-events: auto; \}/, '打開時輪子從球後面轉出來');
  assert.match(f, /\.fm\.open \.fm-list > li\[data-at='out'\] \{ opacity: 0; pointer-events: none; \}/, '轉到頂列底下的選項看不到也點不到');
  assert.match(f, /\.fm\.dragging \.fm-list > li, \.fm\.dragging \.a-line \{ transition-duration: 0s; \}/, '拖曳時跟著手指走');
  assert.match(f, /\.fm\.open\.turnable \.fm-scrim, \.fm\.open\.turnable \.fm-list \{ touch-action: none; \}/, '只有能轉的時候才攔觸控捲動');
  assert.match(f, /\.fm-main \{ position: absolute; inset: 0; z-index: 3;/, '主球蓋在選項上面（選項從球後面轉出來）');
  const js = read('scripts/float-menu.ts');
  assert.match(js, /fm\.addEventListener\('wheel', \(e\) => \{\s*if \(!fm\.classList\.contains\('open'\) \|\| max <= 0\) return;\s*e\.preventDefault\(\);/, '放得下時滾輪照常捲動頁面');
  assert.match(js, /\}, \{ passive: false \}\);/);
  assert.match(js, /if \(moved && e\.detail > 0\) \{ e\.stopPropagation\(\); e\.preventDefault\(\); moved = false; return; \}/, '拖完不算點，鍵盤的 click 不攔');
  assert.match(js, /addEventListener\('pointercancel', \(e\) => \{ endDrag\(e\); moved = false; \}\);/, '取消的拖曳不吞掉下一次點擊');
  assert.match(js, /if \(i >= 0 && max > 0 && \(e\.target as Element\)\.matches\(':focus-visible'\)\) reveal\(i\);/, 'Tab 到看不到的選項會轉過來');
  assert.match(js, /if \(open\) \{ geo\(\); setOff\(start\); \}/, '每次打開從同一個位置開始');
  assert.match(js, /start = Math\.min\(max, Math\.max\(0, TB \+ items\.length \* STEP - peek\)\);/, '放不下時先轉到最上面的選項在頂列下緣露出一半（委託人 2026-11-30）');
  assert.match(js, /if \(li\?\.dataset\.at === 'near' \|\| li\?\.dataset\.at === 'peek'\)/, '點露出一半的選項會轉出來');
});

test('D-C228：手機閱讀時懸浮選單收起（往下捲收、往上捲／頁首／頁尾回來）；打開或鍵盤焦點在裡面時一定看得到；平板以上不收', () => {
  const f = read('components/FloatMenu.astro');
  assert.match(f, /@media \(max-width: 767px\) \{ \.fm\.tucked:not\(\.open\):not\(:focus-within\) \{ translate: 0 calc\(100% \+ var\(--gutter\)\); opacity: 0; pointer-events: none; \} \}/);
  assert.match(f, /@media \(prefers-reduced-motion: reduce\) \{ \.fm, /, '減少動態：直接出現、消失');
  const js = read('scripts/float-menu.ts');
  assert.match(js, /const phone = matchMedia\('\(max-width: 767px\)'\);/);
  assert.match(js, /if \(!phone\.matches \|\| fm\.classList\.contains\('open'\) \|\| y < 80 \|\| atEnd\) \{ tuck\(false\);/, '打開時、頁首、頁尾一定看得到');
  assert.match(js, /fm\.addEventListener\('focusin', \(\) => tuck\(false\)\);/, '鍵盤 Tab 到選單時回來');
  assert.match(js, /addEventListener\('scroll', \(\) => \{[\s\S]*?\}, \{ passive: true \}\);/, '捲動監聽不擋捲動');
});

test('D-C230：首頁封面主張句下方有一行 email（mailto），履歷不在封面重複（D-C48）', () => {
  const c = read('components/Cover.astro');
  assert.match(c, /\{email && <p class="mail"[^>]*><span class="tape mail-l">Email<\/span><a href=\{`mailto:\$\{email\}`\}>\{email\}<\/a><\/p>\}/);
  assert.match(c, /'en en' 'mail mail' 'rule rule'/, '手機：英文主張句之後、墨線之前');
  assert.doesNotMatch(c, /resume/i, '封面沒有履歷入口');
  assert.match(read('pages/[...locale]/index.astro'), /email=\{p\.email\}/);
});
