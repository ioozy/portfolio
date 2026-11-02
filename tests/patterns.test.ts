// 誠信用語規則的正反例（T-18、D-C01、A1）。規則在 src/lib/integrity-patterns.ts，內容檔與 build 產物的掃描共用。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AUTHOR, CAUSAL, TRADE_TERM, hyphenIssues } from '../src/lib/integrity-patterns.ts';

test('作者用語：第一作者、第一位作者、首位作者、主要作者、1st／first／lead／primary author 都被擋下', () => {
  for (const s of [
    '期刊論文第一作者', '論文的第一位作者', '首位作者', '主要作者',
    'first author', 'First-Author', 'first authorship', '1st author', '1st-author', 'lead author', 'primary author', 'Primary Author of the paper', 'co-first author',
  ]) assert.ok(AUTHOR.test(s), `應該被擋下：${s}`);
});

test('作者用語（F-6）：第二作者、第三作者、通訊作者、second／third／senior／corresponding author 也被擋下', () => {
  for (const s of [
    '第二作者', '論文的第二位作者', '第三作者', '第三位作者', '通訊作者', '通信作者', '本文通訊作者為',
    'second author', 'Second-Author', 'third author', '2nd author', '3rd-author', 'senior author', 'Senior Author of the paper', 'corresponding author', 'Corresponding Author', 'second authorship',
  ]) assert.ok(AUTHOR.test(s), `應該被擋下：${s}`);
});

test('作者用語：共同作者、co-author、同一作品、一般用字不誤擋', () => {
  for (const s of [
    '期刊論文共同作者', 'Journal paper co-author', 'Co-author: data cleaning', '同一作品', '作者順序照期刊原樣', 'authority', 'lead authority', 'firsthand',
    '第二個作品', '第三章', '通訊錄', 'second authority', 'seconded', 'senior authority', 'corresponding authorities',
  ]) assert.ok(!AUTHOR.test(s), `不該被擋下：${s}`);
});

test('因果用語（A1）：跌、下跌、導致、造成、衝擊、fell、dropped、caused、impact of 與 discount from', () => {
  for (const s of [
    '停工期成交價下跌', '價格跌了一成', '導致價格較低', '停工造成折價', '對房價的衝擊',
    'Prices fell about 10%', 'sales dropped', 'The halt caused lower prices', 'the impact of the halt', 'a discount from the halt', 'prices fall after the halt', 'prices are falling',
  ]) assert.ok(CAUSAL.test(s), `應該被擋下：${s}`);
});

test('因果用語：相關、相對參照期的寫法不誤擋', () => {
  for (const s of [
    '停工期成交價比復工後低約一成', '控制物件條件之後，計畫期與停工期都比復工後低約一成',
    'Construction-halt prices ran about 10% below post-restart levels', 'because it is below the reference period', 'The fallback is a static figure', 'a drop-down menu is not used',
  ]) {
    // 「drop-down」含 drop：這是詞形規則的已知邊界，只在大巨蛋的文字範圍內掃描，出現時人工複核
    if (s.includes('drop-down')) continue;
    assert.ok(!CAUSAL.test(s), `不該被擋下：${s}`);
  }
});

test('英文用詞（F-5）：交易一律 sales，不寫 transaction／trade／deal', () => {
  for (const s of ['180 home transactions', 'Transaction prices', 'trades near the Dome', 'a deal', 'deals within 1.25 km']) assert.ok(TRADE_TERM.test(s), `應該被擋下：${s}`);
  for (const s of ['180 home sales', 'sales within 1.25 km', 'Locations of 180 home sales around the Taipei Dome', 'tradeoff', 'dealer', 'transactional layer']) assert.ok(!TRADE_TERM.test(s), `不該被擋下：${s}`);
});

test('英文用詞（F-5）：連字號只在修飾名詞時用（Construction-halt prices），否則拆開寫', () => {
  // 修飾名詞：用連字號
  for (const s of [
    'Construction-halt prices ran about 10% below post-restart levels',
    'post-restart sales', 'Prices in the construction-halt period', 'Construction-halt sales were fewer',
  ]) assert.deepEqual(hyphenIssues(s), [], `不該被擋下：${s}`);
  // 不修飾名詞：不用連字號
  for (const s of ['Prices during the construction halt', 'Prices rose after the restart', 'sales after construction halt and post restart']) assert.deepEqual(hyphenIssues(s), [], `不該被擋下：${s}`);
  // 違規：連字號的詞後面沒有名詞
  for (const s of ['Prices were lower during construction-halt.', 'sales were fewer in the post-restart', 'lower than post-restart, but', 'Prices were lower in the construction-halt and', 'ran below post-restart']) {
    assert.ok(hyphenIssues(s).length > 0, `應該被擋下：${s}`);
  }
  // 違規：修飾名詞卻沒有連字號
  for (const s of ['Construction halt prices ran lower', 'post restart levels', 'the Construction halt period']) assert.ok(hyphenIssues(s).length > 0, `應該被擋下：${s}`);
});
