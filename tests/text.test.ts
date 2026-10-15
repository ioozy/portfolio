import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayWidth, charCount, lines, plain, PLUS, hasLatin } from '../src/lib/text.ts';

test('顯示寬度：全形 1、半形 0.5，斷行標記不計（spec §10）', () => {
  assert.equal(displayWidth('共同作者：實價登錄清理、地理編碼與距離計算、迴歸'), 24);
  assert.equal(displayWidth('KPMG 不動產顧問兼職實習'), 11.5);
  assert.equal(displayWidth('停工期成交價｜比復工後低約一成'), 14);
  assert.equal(displayWidth('2025.07–2026.06'), 7.5);
});

test('英文字元數不計斷行標記', () => {
  assert.equal(charCount('Halt-era sales｜below'), 19);
});

test('斷行標記：拆行與 <title> 用的純文字', () => {
  assert.deepEqual(lines('停工期成交價｜比復工後低約一成'), ['停工期成交價', '比復工後低約一成']);
  assert.equal(plain('停工期成交價｜比復工後低約一成'), '停工期成交價比復工後低約一成');
});

test('「+」掃描（spec 9.2）', () => {
  for (const s of ['1,500+', '349萬+', '9 + 21', '1,500＋']) assert.ok(PLUS.test(s), s);
  for (const s of ['組員 9、志工 21', 'C++ 課程']) assert.ok(!PLUS.test(s), s);
});

test('題詞的拉丁字母檢查', () => {
  assert.ok(hasLatin('誰在 GDSC'));
  assert.ok(!hasLatin('這個地方的邏輯是什麼'));
});
