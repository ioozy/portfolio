// 閱讀模式（D-C160 作品頁、D-C161 專案頁、關於我、「這個網站怎麼做的」）的結構檢查：規則還在、只在 html.read 下生效。
// 畫面要在瀏覽器看（375、768、1280；localStorage 的 read-mode 設成 1），這裡只擋「規則被拿掉」或「誤傷原版」。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const css = strip(read('styles/read.css'));
/** 某條選擇器的宣告（第一個符合的） */
const rule = (selector: RegExp, from = css) => from.match(new RegExp(`${selector.source} \\{([^}]*)\\}`))?.[1] ?? '';
/** 最後一段 @media (max-width: 767px) { … }（第二步的手機規則在檔尾） */
const lastMobile = () => {
  const at = css.lastIndexOf('@media (max-width: 767px)');
  const open = css.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return '';
};

test('D-C161：作品頁、專案頁、關於我、「這個網站怎麼做的」都有閱讀模式（Base 的 readable＋載入 read.css）；首頁沒有', () => {
  const caseLayout = read('layouts/Case.astro');
  assert.match(caseLayout, /<Base [^>]*\breadable>/, '作品頁與專案頁都傳 readable（不再是 readable={!project}）');
  assert.match(caseLayout, /import '~\/styles\/read\.css';/);
  for (const f of ['pages/[...locale]/about.astro', 'pages/[...locale]/build-log.astro']) {
    const s = read(f);
    assert.match(s, /import '~\/styles\/read\.css';/, `${f} 載入閱讀模式的樣式`);
    assert.match(s, /<Base [^>]*\breadable>/, `${f} 傳 readable`);
  }
  assert.doesNotMatch(read('pages/[...locale]/index.astro'), /readable|read\.css/, '首頁不做閱讀模式');
});

test('D-C161：新規則都只在 html.read 下生效（原版不受影響）', () => {
  const selectors = [...css.replace(/@media[^{]*\{/g, '').matchAll(/(^|\})\s*([^{}@]+?)\s*\{/g)].map((m) => m[2].trim()).filter(Boolean);
  const loose = selectors.flatMap((s) => s.split(/,(?![^(]*\))/).map((x) => x.trim())).filter((s) => !s.startsWith('html.read'));
  assert.deepEqual(loose, []);
  const y2k = read('styles/y2k.css');
  assert.match(y2k, /^html\.read :is\([^)]*\.p-note[^)]*\.about-note[^)]*\.build-log \.note[^)]*\) \{ border: 0; border-radius: 0; outline: 0; box-shadow: none; background: transparent; \}/m, '便條、貼紙的外框在 y2k.css 拿掉（陰影與圓角只寫在 y2k.css）');
});

test('D-C161：文字放進置中的 --rc 一欄；手機左右留白同作品頁（全站外邊距＋視窗內距）；字級用 --rf', () => {
  assert.match(rule(/html\.read \.is-project > \.p-note-wrap/), /width: min\(100%, var\(--rc\)\)/, '專案頁的便條放進文字欄');
  assert.match(rule(/html\.read \.about > :is\(\.intro, \.about-sheet\), html\.read \.build-log > :is\(\.intro, \.notes\)/), /justify-self: center !important; width: min\(100%, var\(--rc\)\)/);
  assert.match(rule(/html\.read \.p-body/), /font-size: var\(--rf\)/);
  assert.match(rule(/html\.read \.about-note p/), /font-size: var\(--rf\)/);
  const mobile = lastMobile();
  assert.match(rule(/html\.read \.project-sheet/, mobile), /width: calc\(100% - 2 \* var\(--margin\)\)/);
  assert.match(rule(/html\.read \.about > :is\(\.intro, \.about-sheet\), html\.read \.build-log > :is\(\.intro, \.notes\)/, mobile), /width: calc\(100% - 2 \* var\(--win-pad\)\)/);
});

test('D-C161：專案頁的角色排在大標後面（DOM 與畫面同順序）；她做決定那一步的螢光筆在閱讀模式保留（D-C157）', () => {
  const caseLayout = read('layouts/Case.astro');
  assert.ok(caseLayout.indexOf('class="headline project-title"') < caseLayout.indexOf('class="tape project-role"'), '角色在大標後面');
  assert.doesNotMatch(css, /order: -1/);
  assert.doesNotMatch(css, /\.hl-wrap/, '閱讀模式不拿掉 .hl-wrap');
});

test('D-C161：關於我在閱讀模式拿掉照片；「看作品」畫成標籤紙（同專案頁連結的 .p-tag），焦點框補回（委託人 2026-11-27）', () => {
  assert.match(rule(/html\.read :is\(\.about-star, \.about-photo-wrap\)/), /display: none/);
  const y2k = strip(read('styles/y2k.css'));
  assert.match(y2k, /\.sticker, html\.read \.about-link \{/, '貼紙的底與外框');
  assert.match(y2k, /\.p-tag, html\.read \.about-link \{/, '標籤的版面');
  assert.match(y2k, /\.p-tag::before, html\.read \.about-link::before \{/, '標籤的小方孔');
  assert.match(y2k, /html\.read \.about-link:focus-visible \{ outline: var\(--focus-w\) solid var\(--focus\);/, '貼紙的外框蓋過全站焦點框，要補回');
});
