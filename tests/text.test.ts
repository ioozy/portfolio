import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayWidth, charCount, lines, plain, breakJoiner, joinSentences, normalizeLead, isLeadOf, hyphenated, PLUS, hasLatin } from '../src/lib/text.ts';

test('顯示寬度：全形 1、半形 0.5，斷行標記不計（spec §10）', () => {
  assert.equal(displayWidth('共同作者：實價登錄清理、地理編碼與距離計算、迴歸'), 24);
  assert.equal(displayWidth('KPMG 不動產顧問兼職實習'), 11.5);
  assert.equal(displayWidth('停工期成交價｜比復工後低約一成'), 14);
  assert.equal(displayWidth('2025.07–2026.06'), 7.5);
});

test('英文字元數：畫面上斷行標記代替一個空格，算 1 個字元；上限 64 放得下新的發現句', () => {
  assert.equal(charCount('Halt-era sales｜below'), 20);
  assert.equal(charCount('Construction-halt prices ran about 10% below post-restart levels'), 64);
});

test('斷行標記換成逗號，不黏字、不直接刪掉（Q-20）', () => {
  assert.equal(plain('停工期成交價｜比復工後低約一成', 'zh'), '停工期成交價，比復工後低約一成');
  assert.equal(plain('Halt-era sales｜about 10% below', 'en'), 'Halt-era sales, about 10% below');
  assert.equal(plain('Construction halt:｜prices about 10% below', 'en'), 'Construction halt: prices about 10% below'); // 前一段已以標點結尾：只補空格
  assert.equal(plain('Halt-era sales ｜ about', 'en'), 'Halt-era sales, about');
  assert.equal(plain('問題：｜答案', 'zh'), '問題：答案'); // 中文前一段已以標點結尾：不再加
  assert.equal(plain('沒有斷行標記', 'zh'), '沒有斷行標記');
  // 現行 build 的 bug：英文標題黏字 “salesabout”
  assert.ok(!/salesabout|halt:prices/.test(plain('Halt-era sales｜about', 'en') + plain('Construction halt:｜prices', 'en')));
});

test('breakJoiner：畫面外的各處（隱藏的逗號、<title>、description）同一個接法', () => {
  assert.equal(breakJoiner('停工期', 'zh'), '，');
  assert.equal(breakJoiner('停工期。', 'zh'), '');
  assert.equal(breakJoiner('Halt', 'en'), ', ');
  for (const p of [',', ':', ';', '.', '!', '?']) assert.equal(breakJoiner(`a${p}`, 'en'), ' ');
});

test('句子相接：先去掉前一句結尾的標點再接，不出現「。。」「. .」', () => {
  assert.equal(joinSentences(['主張句。', '不動產估價', '2027.09 起全職'], 'zh'), '主張句。不動產估價。2027.09 起全職');
  assert.equal(joinSentences(['A claim.', 'Analyst', 'Full-time from Sep 2027'], 'en'), 'A claim. Analyst. Full-time from Sep 2027');
  assert.equal(joinSentences(['x', '', 'y'], 'en'), 'x. y');
});

test('斷行標記：拆行', () => {
  assert.deepEqual(lines('停工期成交價｜比復工後低約一成'), ['停工期成交價', '比復工後低約一成']);
});

test('Q-15：比對「開頭」之前先統一全形／半形冒號與空白', () => {
  assert.equal(normalizeLead('共同作者：實價登錄'), '共同作者:實價登錄');
  assert.equal(normalizeLead('Co-author :  data　cleaning'), 'Co-author:data cleaning');
  // 角色摘要是 role 的開頭
  assert.ok(isLeadOf('共同作者', '共同作者：實價登錄清理、地理編碼與距離計算、迴歸'));
  assert.ok(isLeadOf('共同作者:', '共同作者：實價登錄清理')); // 半形冒號 vs 全形冒號
  assert.ok(isLeadOf('共同作者：', '共同作者:實價登錄清理')); // 全形 vs 半形
  assert.ok(isLeadOf('共同作者 ：', '共同作者：實價登錄清理')); // 冒號前多一個空白
  assert.ok(isLeadOf('Co-author', 'Co-author: data cleaning, geocoding & distance, regression'));
  assert.ok(isLeadOf('Co-author：', 'Co-author: data cleaning')); // 英文頁用了全形冒號
  // 不是開頭就不通過
  assert.ok(!isLeadOf('期刊論文共同作者', '共同作者：實價登錄清理'));
  assert.ok(!isLeadOf('Journal co-author', 'Co-author: data cleaning'));
});

test('英文發現句：含連字號的詞不在連字號處斷行（R-10）', () => {
  assert.deepEqual(hyphenated('Construction-halt prices ran about 10% below post-restart levels'), [
    { text: 'Construction-halt', nb: true },
    { text: ' prices ran about 10% below ', nb: false },
    { text: 'post-restart', nb: true },
    { text: ' levels', nb: false },
  ]);
  assert.deepEqual(hyphenated('No hyphen here'), [{ text: 'No hyphen here', nb: false }]);
});

test('「+」掃描（spec 9.2）', () => {
  for (const s of ['1,500+', '349萬+', '9 + 21', '1,500＋']) assert.ok(PLUS.test(s), s);
  for (const s of ['組員 9、志工 21', 'C++ 課程']) assert.ok(!PLUS.test(s), s);
});

test('題詞的拉丁字母檢查', () => {
  assert.ok(hasLatin('誰在 GDSC'));
  assert.ok(!hasLatin('這個地方的邏輯是什麼'));
});
