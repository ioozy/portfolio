// 中文標題字的收字（src/lib/glyphs.ts；spec 3.2、TS 6.2）：從 build 出來的 HTML 取 .ff-display 的文字，找出西文字面接不住的字。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayText, pageText, pageLang, cjkCodepoints, decodeEntities } from '../src/lib/glyphs.ts';

const page = (body: string, lang = 'zh-Hant-TW') => `<!doctype html><html lang="${lang}"><head><title>不是標題字</title><style>.ff-display{}</style></head><body>${body}</body></html>`;

test('只取 class 含 ff-display 的元素（含子孫）的文字，其餘的漢字不收', () => {
  const html = page('<p>內文的字不收</p><h1 class="headline ff-display z-main">主張<span class="a">句</span>｜<wbr>第二行</h1><p class="ff-display-not">不是</p><span class="x ff-display">題詞</span>');
  const t = displayText(html);
  assert.ok(t.includes('主張句｜第二行'));
  assert.ok(t.includes('題詞'));
  for (const c of '內文的字不收是標') assert.ok(!t.includes(c), c);
});

test('<script>、<style> 裡的文字和註解不收；字元參照會還原；缺結尾標籤不會一路收到頁尾', () => {
  const html = page('<div class="ff-display"><script>var a="偽";</script><style>.x::before{content:"偽"}</style><!-- 註解 -->a &amp; b &#x4E00; &lt;&quot;<br/>換行<p>未關</div><p>頁尾的字</p>');
  const t = displayText(html);
  assert.ok(t.includes('a & b 一 <"'));
  assert.ok(t.includes('換行') && t.includes('未關'));
  assert.ok(!t.includes('偽') && !t.includes('註解') && !t.includes('頁尾的字'));
  assert.equal(decodeEntities('&#39;&nbsp;&unknown;'), "' &unknown;");
});

test('頁面語言：zh-Hant-TW → zh，其餘（en、沒有 lang）→ en', () => {
  assert.equal(pageLang(page('', 'zh-Hant-TW')), 'zh');
  assert.equal(pageLang(page('', 'en')), 'en');
  assert.equal(pageLang('<html><body></body></html>'), 'en');
});

test('哪些字要靠中文標題字：西文字面接不住的（漢字、全形標點、中文頁排除的標點、箭頭）', () => {
  // 假設西文字面有基本拉丁（U+0020–007E）、U+2013、U+2014、U+2026、U+00B7、U+2019；中文頁再去掉後四個（跟 R-02 一致）
  const latin = new Set([...Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => 0x20 + i), 0x2013, 0x2014, 0x2026, 0xb7, 0x2019]);
  const zhExcluded = [0x2014, 0x2026, 0xb7, 0x2019];
  const zhCovered = (cp: number) => latin.has(cp) && !zhExcluded.includes(cp);
  const text = '陳竹筠 KPMG, 2015\u20132020 \u2014 大巨蛋\u2026 \u2019 \u2192 （）\n\t\u3000';
  const chars = (cps: number[]) => cps.map((cp) => String.fromCodePoint(cp)).join('');
  const sorted = (s: string) => [...s].sort().join('');

  const zh = chars(cjkCodepoints(text, zhCovered));
  assert.equal(sorted(zh), sorted('陳竹筠大巨蛋（）\u2192\u2014\u2026\u2019\u3000')); // 空白、換行、Tab、西文與數字都不收；全形空白要收
  // 英文頁的西文字面完整：破折號、刪節號、彎引號不用靠中文標題字
  const en = chars(cjkCodepoints(text, (cp) => latin.has(cp)));
  assert.equal(sorted(en), sorted('陳竹筠大巨蛋（）\u2192\u3000'));
  // 零寬字元與變體選擇符不用字形
  assert.deepEqual(cjkCodepoints('\u200b\u200d\ufe0f\ufeff', () => false), []);
});

test('pageText：看得見的文字加上會被腳本寫進畫面的屬性（data-*、title、placeholder）；表單的 radio value（送出的選項文字，不顯示）不收，英文頁不必為它多載中文字', () => {
  const html = page('<form data-err-text="請填寫「{label}」"><label><input type="radio" value="人資／招募 HR"><span>HR / recruiting</span></label><input placeholder="稱呼" title="標題屬性"></form><p>內文</p>', 'en');
  const t = pageText(html);
  for (const c of '請填寫稱呼標題屬性內文') assert.ok(t.includes(c), c);
  for (const c of '人資招募') assert.ok(!t.includes(c), `value 裡的「${c}」不該收`);
  assert.ok(!t.includes('不是標題字'), '<head> 不收');
});
