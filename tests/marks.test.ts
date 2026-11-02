// 內文的重點標記（D-C77）：每頁 1–2 處、只畫結果或她做的事；重點詞要是原文的一段連續文字（E-INT-34），寫錯時 build 會擋。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markIssues } from '../src/lib/integrity.ts';

const read = (f: string) => readFileSync(f, 'utf8');

test('Marked：只標第一次出現的重點詞、用螢光筆（.hl data-anim）；重點詞不在原文裡就照原文輸出', () => {
  const c = read('src/components/Marked.astro');
  assert.match(c, /const at = mark \? text\.indexOf\(mark\) : -1;/);
  assert.match(c, /\{at < 0 \? text : <Fragment>\{text\.slice\(0, at\)\}<span class="hl" data-anim>\{mark\}<\/span>\{text\.slice\(at \+ mark!\.length\)\}<\/Fragment>\}/);
});

test('E-INT-34 也檢查內文的重點詞：不在原文裡就擋下', () => {
  assert.deepEqual(markIssues('w', 'dek', { zh: '用 180 筆交易', en: '180 sales' }, { zh: '180 筆', en: '180 sales' }), []);
  const bad = markIssues('w', 'case.lead', { zh: '停工期低約一成', en: 'about a tenth lower' }, { zh: '低兩成', en: 'a tenth' });
  assert.deepEqual(bad.map((x) => x.code), ['E-INT-34']);
  assert.match(read('src/lib/integrity.ts'), /markIssues\(where, 'dek', w\.data\.dek, w\.data\.dekMark\)/);
  assert.match(read('src/lib/integrity.ts'), /markIssues\(where, `case\.outcomes\[\$\{i\}\]`, o\.text, o\.mark\)/);
});

test('每件作品的內文重點最多 2 處（大標的重點詞另計）；封面只固定畫「可到職」', () => {
  for (const w of ['taipei-dome', 'kpmg-advisory', 'yushan-2025', 'teen-audience-104', 'curating-taiwan-canada']) {
    const f = read(`src/content/work/${w}.md`).split('\n---')[0];
    const n = (f.match(/^dekMark:|^  leadMark:|, mark: \{|mark: true/gm) ?? []).length + (f.includes('template: practice') && /^headlineMark:/m.test(f) ? 1 : 0);
    assert.ok(n >= 1 && n <= 2, `${w}：內文重點 ${n} 處`);
  }
  assert.match(read('src/components/Cover.astro'), /\{k === 0 \? <span class="hl" data-anim>\{i\.value\}<\/span> : i\.value\}/);
});
