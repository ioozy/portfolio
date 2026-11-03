// 實務頁的選填段落（D-C92）：代表貼文、前後對照圖、其他參與。資料規則與版面順序
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const workFiles = readdirSync('src/content/work').filter((f) => f.endsWith('.md'));

test('D-C92：作品檔的網址用原始網址：沒有短網址、沒有追蹤參數', () => {
  for (const f of workFiles) for (const [u] of read(`src/content/work/${f}`).matchAll(/https?:\/\/[^\s"'}]+/g)) assert.doesNotMatch(u, /reurl\.cc|bit\.ly|tinyurl|igsh=|utm_/, `${f}：${u}`);
});

test('D-C92：其他參與的連結字（link.text）是該條文字裡的一段（中英各自），找不到時頁面不會有連結', () => {
  for (const f of workFiles)
    for (const [line] of read(`src/content/work/${f}`).matchAll(/^    - \{ text: \{ zh: .*link: \{ text: .*$/gm)) {
      const zh = line.match(/^    - \{ text: \{ zh: "?(.*?)"?, en: "?(.*?)"? \}, link: \{ text: \{ zh: "?(.*?)"?, en: "?(.*?)"? \}/)!;
      assert.ok(zh[1].includes(zh[3]) && zh[2].includes(zh[4]), `${f}：${zh[3]}／${zh[4]}`);
    }
});

test('D-C92：104 頁有三篇貼文、期中 → 期末對照（三列都是期末比期中多）、三條其他參與', () => {
  const f = read('src/content/work/teen-audience-104.md');
  assert.equal((f.match(/^    - \{ tag: /gm) ?? []).length, 3);
  const rows = [...f.matchAll(/^      - \{ label: .*?, before: (\d+), after: (\d+),/gm)].map((m) => +m[2] > +m[1]);
  assert.deepEqual(rows, [true, true, true]);
  const also = f.match(/^  also:\n([\s\S]*?)(?=^  [#a-z])/m)![1];
  assert.equal((also.match(/^    - \{ text: \{ zh: /gm) ?? []).length, 3);
});

test('D-C92：版面順序是 情境 → 我做的部分 → 代表貼文 → 前後對照 → 主圖 → 其他參與 → 成果；連結用 .ext（站外箭頭）', () => {
  const caseSrc = read('src/layouts/Case.astro');
  const order = ['{/* 5 我做的部分', '{/* 5a 代表貼文', '{/* 5b 前後對照圖', '{/* 6 主圖', '{/* 6b 其他參與', '{/* 7 成果'].map((k) => caseSrc.indexOf(k));
  assert.ok(order.every((x) => x > 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(caseSrc, /<a class="ext" href=\{p\.href\}>/);
  assert.match(caseSrc, /<a class="ext" href=\{a\.href\}>\{a\.parts\[1\]\}/);
});
