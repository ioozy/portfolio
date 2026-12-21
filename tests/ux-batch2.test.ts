// D-C232–D-C236：外部檢查報告（委託人 2026-12-21 上傳）第二批 UX 修改。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { about } from '../src/data/about.ts';

const read = (file: string) => readFileSync(file, 'utf8');

test('D-C232：六件有案例頁的作品都有能力列，案例頁規格表接在角色下面', () => {
  for (const f of ['taipei-dome', 'kpmg-advisory', 'curating-taiwan-canada', 'teen-audience-104', 'yushan-2025', 'romance-scam-chatbot']) {
    assert.match(read(`src/content/work/${f}.md`), /^skills: \{ zh: [^,]+, en: "[^"]+" \}/m, `${f} 缺能力列`);
  }
  const caseAstro = read('src/layouts/Case.astro');
  assert.ok(caseAstro.indexOf('class="skills"') > caseAstro.indexOf('class="role"'), '能力列在角色列後面');
});

test('D-C233：英文主張句與技術註記都用 transaction data', () => {
  const p = read('src/data/profile.yaml');
  assert.match(p, /claimNote: \{ zh: 交易資料＝實價登錄的成交紀錄, en: "Transaction data = closed sales/);
  assert.doesNotMatch(p.split('\n').filter((l) => /^\s+claim(Note)?:/.test(l)).map((l) => l.split(' # ')[0]).join('\n'), /sales records/i); // 註解裡留著改動紀錄
});

test('D-C234：封面導讀的角色、說明、期間之間有看不見的分隔（複製與報讀不黏字）', () => {
  const cover = read('src/components/Cover.astro');
  assert.match(cover, /<span class="vh">\{gSep\}<\/span><span class="g-note">/);
  assert.match(cover, /<span class="vh">\{gSep\}<\/span><span class="g-fig nb">/);
});

test('D-C235：關於我第一段的論文連到大巨蛋頁；連結文字是段落裡原有的字', () => {
  for (const l of ['zh', 'en'] as const) {
    const [link] = about[l].links;
    assert.equal(link.href, '/work/taipei-dome/');
    assert.ok(about[l].paragraphs[0].includes(link.text), `${l}：連結文字要在第一段裡`);
  }
});

test('D-C235：sitemap 每個網址有 priority；核心作品 0.9、首頁 1.0', () => {
  const sm = read('src/pages/sitemap.xml.ts');
  assert.match(sm, /CORE = new Set\(\['\/work\/taipei-dome\/', '\/work\/kpmg-advisory\/'\]\)/);
  assert.match(sm, /<priority>\$\{priority\(p\)\}<\/priority>/);
});

test('D-C236：8 KB 以下的 CSS 寫進 HTML，其他資產照 Vite 預設', () => {
  const cfg = read('astro.config.ts');
  assert.match(cfg, /assetsInlineLimit: \(file: string, content: Buffer\) => \(file\.endsWith\('\.css'\) \? content\.length < 8192 : undefined\)/);
  assert.match(cfg, /inlineStylesheets: 'auto'/);
});

test('作品頁沒有社群嵌入（iframe 只有索取履歷表單的隱藏 iframe）', () => {
  const files = readdirSync('src', { recursive: true }).map(String).filter((f) => f.endsWith('.astro'));
  const hits = files.filter((f) => /<iframe/.test(read(`src/${f}`)) && !f.endsWith('ResumeRequest.astro'));
  assert.deepEqual(hits, []);
});
