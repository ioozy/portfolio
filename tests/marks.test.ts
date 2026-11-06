// 內文的重點標記（D-C77）：每頁 1–2 處、只畫結果或她做的事；重點詞要是原文的一段連續文字（E-INT-34），寫錯時 build 會擋。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markIssues } from '../src/lib/integrity.ts';

const read = (f: string) => readFileSync(f, 'utf8');

test('Marked：只標第一次出現的重點詞、用螢光筆（.hl data-anim）；重點詞不在原文裡就照原文輸出', () => {
  const c = read('src/components/Marked.astro');
  assert.match(c, /p\.cls === 'hl' \? <span class="hl" data-anim>/, '重點：整塊螢光筆、進入畫面時畫出來');
  assert.match(c, /<span class="tl">/, '工具與方法：細線');
  assert.match(c, /const hits = found\.filter/, '重疊的只畫先出現的');
});

test('E-INT-34 也檢查內文的重點詞：不在原文裡就擋下', () => {
  assert.deepEqual(markIssues('w', 'dek', { zh: '用 180 筆交易', en: '180 sales' }, { zh: '180 筆', en: '180 sales' }), []);
  const bad = markIssues('w', 'case.lead', { zh: '停工期低約一成', en: 'about a tenth lower' }, { zh: '低兩成', en: 'a tenth' });
  assert.deepEqual(bad.map((x) => x.code), ['E-INT-34']);
  assert.match(read('src/lib/integrity.ts'), /markIssues\(where, 'dek', w\.data\.dek, w\.data\.dekMark\)/);
  assert.match(read('src/lib/integrity.ts'), /markIssues\(where, `case\.outcomes\[\$\{i\}\]`, o\.text, o\.mark\)/);
});

test('每件作品的內文重點最多 2 處（104 例外 4 處，D-C93；大標的重點詞另計；委託人 2026-11-02 拿掉大巨蛋與雨山祭件數的重點，D-C78）；封面只固定畫「可到職」', () => {
  for (const w of ['taipei-dome', 'kpmg-advisory', 'yushan-2025', 'teen-audience-104', 'curating-taiwan-canada']) {
    const f = read(`src/content/work/${w}.md`).split('\n---')[0];
    // 見習週記的卡片重點另計（D-C112，委託人 2026-11-05 選「週記卡片」都畫）：每週一處，不算進內文的上限
    const body = f.split('\n').filter((l) => !/^      - \{ start: "\d{4}-/.test(l)).join('\n');
    for (const l of f.split('\n').filter((x) => /^      - \{ start: "\d{4}-/.test(x))) assert.ok((l.match(/, mark: \{/g) ?? []).length <= 1, `${w}：週記一格最多一處重點`);
    const n = (body.match(/^dekMark:|^  leadMark:|, mark: \{|mark: true|^    noteMark:/gm) ?? []).length + (f.includes('template: practice') && /^headlineMark:/m.test(f) ? 1 : 0);
    const max = w === 'teen-audience-104' ? 4 : 2; // D-C93：委託人 2026-11-03 選「四處都畫」（104 頁資訊多，成果兩處＋年度最熱門貼文＋大禮包成效翻倍）
    assert.ok(n <= max, `${w}：內文重點 ${n} 處`);
  }
  assert.match(read('src/components/Cover.astro'), /\{k === 0 \? <Fragment><span class="hl" data-anim>\{i\.value\}<\/span>/); // 只有可到職畫螢光筆；其他列是純文字或列點（D-C123）
});

test('D-C78：工具與方法畫細線（.tl），不是連結：作品頁規格列的工具名稱、大巨蛋方法段裡的資料與方法', () => {
  const caseSrc = read('src/layouts/Case.astro');
  assert.match(caseSrc, /<dd>\{tools\.map\(\(\{ name \}, i\) => <Fragment>\{i > 0 && sep\}<span class="tl">\{name\}<\/span><\/Fragment>\)\}<\/dd>/);
  assert.doesNotMatch(caseSrc, /toolLink|#tool-/, '工具名稱不再連到首頁');
  assert.match(caseSrc, /<Marked text=\{approach\} lines=\{research!\.approachTerms\?\.\[locale\]\} \/>/);
  assert.match(read('src/content/work/taipei-dome.md'), /approachTerms: \{ zh: \[實價登錄, 特徵價格模型, 直線距離\], en: \[hedonic model, distance to the Dome\] \}/);
  const y2k = read('src/styles/y2k.css');
  assert.match(y2k, /\.tl::before \{[^}]*height: \.2em; background: var\(--hl\)/, '同一支黃色螢光筆、細線');
  assert.doesNotMatch(y2k, /\.tl[^{]*\{[^}]*(animation|cursor)/, '不動、不像連結');
});
