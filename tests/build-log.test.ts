// D-C124：這個網站怎麼做的雙語頁、文案、版型與入口。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLog } from '../src/data/build-log.ts';

const read = (file: string) => readFileSync(file, 'utf8');

test('D-C124：兩種語言的靜態頁路由都會在 build 中輸出', () => {
  const route = read('src/pages/[...locale]/build-log.astro');
  assert.match(route, /LOCALES\.map\(\(locale\) => \(\{ params: \{ locale: paramOf\(locale\) \}/);
  assert.match(read('scripts/check-head.ts'), /build-log\/index\.html/);
  assert.match(read('scripts/check-head.ts'), /en\/build-log\/index\.html/);
});

test('D-C124：雙語四段、三張角色貼紙（2026-11-13 拿掉 Gemini）、五個流程步驟', () => {
  for (const locale of ['zh', 'en'] as const) {
    const sections = buildLog[locale].sections;
    assert.equal(sections.length, 4);
    assert.equal(sections.filter((s) => 'roles' in s)[0].roles.length, 3);
    assert.equal(sections.filter((s) => 'steps' in s)[0].steps.length, 5);
    assert.ok(sections.every((s) => s.heading));
  }
  assert.equal(buildLog.zh.title, '這個網站怎麼做的');
  assert.equal(buildLog.en.title, 'How I built this site');
  assert.doesNotMatch(JSON.stringify(buildLog.en), /[\u3400-\u9fff]/, '英文頁文案不包含中文字');
});

test('D-C124：頁尾入口連到對應語言，頁面內容不含受限字詞', () => {
  const footer = read('src/components/Footer.astro');
  assert.match(footer, /locale === 'zh' \? '\/build-log\/' : '\/en\/build-log\//);
  assert.match(footer, /這個網站怎麼做的/);
  assert.match(footer, /How I built this site/);
  for (const locale of ['zh', 'en'] as const) {
    const content = JSON.stringify(buildLog[locale]);
    assert.doesNotMatch(content, /第一作者|電話|地址/);
    assert.doesNotMatch(content, /Gemini|待補|未查證/, '2026-11-13：不提 Gemini；不寫內部標記字樣（E-INT-36 不需要例外）');
  }
});

test('D-C124：sitemap、llms 與一般頁 JSON-LD 已接上製作說明頁', () => {
  assert.match(read('src/pages/sitemap.xml.ts'), /'\/build-log\/'/);
  assert.match(read('src/pages/llms.txt.ts'), /abs\('en', '\/build-log\/'\)/);
  assert.match(read('src/pages/llms.txt.ts'), /abs\('zh', '\/build-log\/'\)/);
  assert.match(read('src/pages/[...locale]/build-log.astro'), /isPage/);
});
