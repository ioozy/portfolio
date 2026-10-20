// <title>、description、og 文字（Q-20；AD 40-G2）。純函式：src/lib/seo.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeMeta, caseMeta } from '../src/lib/seo.ts';

const HEAD_EN = 'Construction-halt prices ran about 10% below post-restart levels';
const HEAD_ZH = '停工期成交價｜比復工後低約一成';

test('首頁標題：中文「陳竹筠｜職位」、英文「Chu-Yun Chen | 職位」（英文分隔不用破折號）', () => {
  const zh = homeMeta('zh', { name: '陳竹筠', claim: '用資料看懂不動產', seeking: '不動產估價／顧問／研究 Analyst', available: '2027.09 起全職' });
  const en = homeMeta('en', { name: 'Chu-Yun Chen', claim: 'Reading property with data.', seeking: 'Valuation, advisory and research analyst', available: 'Full-time from Sep 2027' });
  assert.equal(zh.title, '陳竹筠｜不動產估價／顧問／研究 Analyst');
  assert.equal(en.title, 'Chu-Yun Chen | Valuation, advisory and research analyst');
  assert.ok(!/[—｜]/.test(en.title));
});

test('首頁 description 與 og 文字：主張句＋職位＋可到職，可到職寫「全職」，句號不重複', () => {
  const zh = homeMeta('zh', { name: '陳竹筠', claim: '用資料看懂不動產。', seeking: '不動產估價／顧問／研究 Analyst', available: '2027.09 起全職' });
  const en = homeMeta('en', { name: 'Chu-Yun Chen', claim: 'Reading property with data.', seeking: 'Valuation analyst', available: 'Full-time from Sep 2027' });
  assert.equal(zh.description, '用資料看懂不動產。不動產估價／顧問／研究 Analyst。2027.09 起全職');
  assert.equal(en.description, 'Reading property with data. Valuation analyst. Full-time from Sep 2027');
  assert.equal(zh.ogText, zh.description);
  assert.match(zh.description, /全職/);
  assert.match(en.description, /Full-time from Sep 2027/);
  assert.ok(!/。。|\.\./.test(zh.description + en.description));
});

test('案例頁：標題帶作品名，名字放最後；斷行標記換成逗號，不黏字', () => {
  const zh = caseMeta('zh', { id: 'taipei-dome', name: '陳竹筠', workTitle: '臺北大巨蛋與周邊房價', headline: HEAD_ZH, dek: '導言' });
  const en = caseMeta('en', { id: 'taipei-dome', name: 'Chu-Yun Chen', workTitle: 'The Taipei Dome and nearby housing prices', headline: HEAD_EN, dek: 'Intro' });
  assert.equal(zh.title, '停工期成交價，比復工後低約一成｜臺北大巨蛋與周邊房價｜陳竹筠');
  assert.equal(en.title, `${HEAD_EN} | The Taipei Dome and nearby housing prices | Chu-Yun Chen`);
  assert.ok(en.title.includes('Taipei Dome'), '分享卡看得出作品名');
  assert.equal(en.ogLabel, 'The Taipei Dome and nearby housing prices');
  assert.equal(en.ogText, HEAD_EN);
  assert.equal(zh.description, '導言');
  assert.ok(en.ogAlt.includes('Taipei Dome') && en.ogAlt.includes('Construction-halt'));
});

test('舊的發現句（含斷行標記）在英文標題裡不再黏字、不留「｜」', () => {
  const en = caseMeta('en', { id: 'x', name: 'N', workTitle: 'W', headline: 'Halt-era sales｜about 10% below post-restart prices', dek: '' });
  assert.ok(!/salesabout/.test(en.title));
  assert.ok(!en.title.includes('｜'));
  assert.equal(en.title, 'Halt-era sales, about 10% below post-restart prices | W | N');
  const colon = caseMeta('en', { id: 'x', name: 'N', workTitle: 'W', headline: 'Construction halt:｜prices lower', dek: '' });
  assert.equal(colon.title, 'Construction halt: prices lower | W | N');
});

test('發現句還待補時：標題只有「作品標題｜名字」，不印佔位字；導言待補時 description 用呼叫端給的字（審查 HR#3）', () => {
  const zh = caseMeta('zh', { id: 'yushan-2025', name: '陳竹筠', workTitle: '雨山祭 2025 活動企劃', dek: '雨山祭活動組招商時，攤商與店家要看到什麼？' });
  assert.equal(zh.title, '雨山祭 2025 活動企劃｜陳竹筠');
  assert.equal(zh.ogText, '雨山祭 2025 活動企劃');
  assert.equal(zh.ogLabel, undefined);
  assert.equal(zh.ogAlt, '雨山祭 2025 活動企劃');
  const en = caseMeta('en', { id: 'yushan-2025', name: 'Chu-Yun (Rita) Chen', workTitle: 'Yushan Fest 2025 event planning', dek: 'When the events team recruited vendors, what did stalls and shops need to see?' });
  assert.equal(en.title, 'Yushan Fest 2025 event planning | Chu-Yun (Rita) Chen');
  for (const m of [zh, en]) assert.doesNotMatch(`${m.title}${m.description}${m.ogText}${m.ogAlt}`, /待補|EN pending|undefined/);
});

test('og 圖路徑：中英各一張，首頁與每件作品各自一張', () => {
  assert.equal(homeMeta('en', { name: 'a', claim: 'b', seeking: 'c', available: 'd' }).ogPath, '/og/en/home.png');
  assert.equal(caseMeta('zh', { id: 'taipei-dome', name: 'n', workTitle: 'w', headline: 'h', dek: 'd' }).ogPath, '/og/zh/work/taipei-dome.png');
});
