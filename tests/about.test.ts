// D-C132：雙語「關於我」頁、導覽與公開頁面註冊。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { about, aboutMeta } from '../src/data/about.ts';

const read = (file: string) => readFileSync(file, 'utf8');

test('D-C132：中英文靜態路由、Base 頁尾、hreflang 與一般頁 JSON-LD', () => {
  const route = read('src/pages/[...locale]/about.astro');
  assert.match(route, /LOCALES\.map\(\(locale\) => \(\{ params: \{ locale: paramOf\(locale\) \}/);
  assert.match(route, /<Base \{locale\} path="\/about\/" \{meta\} isPage isAbout readable>/); // D-C161：關於我也有閱讀模式
  assert.match(route, /<h1 id="about-title">\{content\.title\}<\/h1>/);
  assert.match(read('scripts/check-head.ts'), /about\/index\.html/);
  assert.match(read('scripts/check-head.ts'), /en\/about\/index\.html/);
});

test('D-C132：中英文標題與三段文案逐字一致，英文頁沒有中文字，內容避開受限資訊', () => {
  assert.equal(about.zh.title, '關於我');
  assert.deepEqual(about.zh.paragraphs, [
    '政大地政系土地管理組，2027 年 2 月到 7 月會在荷蘭烏特勒支大學交換。2025 年參與大巨蛋周邊住宅成交價的期刊論文，做實價登錄資料的清理、地理編碼和迴歸。做這個專案的過程裡，我開始覺得不動產的資料分析是可以試試看的方向。',
    '看到一個數字，我會再想它還能說明什麼、背後可能是什麼原因。',
    '我的強項是把不動產本科，和資料分析、AI 工具、內容企劃結合在一起。目前在找不動產估價、顧問、研究類的職缺，2027 年 9 月起可以全職，臺北以外的城市也可以。',
  ]);
  assert.equal(about.en.title, 'About');
  assert.deepEqual(about.en.paragraphs, [
    'Land economics student at National Chengchi University, on exchange at Utrecht University from February to July 2027. In 2025 I took part in a journal paper on home sale prices around the Taipei Dome, where I cleaned the transaction data, geocoded the addresses and ran the regressions. While working on it, I started to think real estate data analysis could be a direction to try.',
    'When I see a number, I also think about what else it could explain and what might be behind it.',
    'What I bring is real estate training combined with data analysis, AI tools and content planning. I am looking for roles in real estate valuation, advisory and research, and I am available full-time from September 2027, in Taipei or abroad.',
  ]);
  assert.doesNotMatch(JSON.stringify(about.en), /[\u3400-\u9fff]/);
  for (const locale of ['zh', 'en'] as const) {
    const content = `${JSON.stringify(about[locale])} ${JSON.stringify(aboutMeta(locale))}`;
    assert.doesNotMatch(content, /第一作者|電話|地址|待補|未查證/);
  }
  assert.equal(aboutMeta('zh').title, '關於我｜陳竹筠');
  assert.equal(aboutMeta('zh').description, '陳竹筠，政大地政系土地管理組。目前在找不動產估價、顧問、研究類的職缺，2027 年 9 月起可以全職。');
  assert.equal(aboutMeta('en').title, 'About | Rita Chen');
  assert.equal(aboutMeta('en').description, 'Rita Chen studies land management at National Chengchi University. She is looking for roles in real estate valuation, advisory and research, and is available full-time from September 2027.');
});

test('D-C132：桌面與手機導覽依序為作品／關於／聯絡，網址正確；關於頁標示目前頁', () => {
  const masthead = read('src/components/Masthead.astro');
  // D-C140：下拉選單之後，sections 多了 id 與每一項底下的欄（cols）；順序與網址不變
  assert.match(masthead, /\{ id: 'work', label: u\.nav\.work, href: `\$\{home\}#work`, current: path\.startsWith\('\/work\/'\), cols: workCols \},\s*\{ id: 'about', label: u\.nav\.about, href: localePath\(locale, '\/about\/'\), current: path === '\/about\/' \|\| path === '\/build-log\/'[^\n]*\},\s*\{ id: 'contact', label: u\.nav\.contact, href: `\$\{home\}#contact`, current: false, cols: /);
  assert.equal((masthead.match(/sections\.map\(\(s\) =>/g) ?? []).length, 2, '桌面與手機選單使用同一份 sections');
  assert.match(masthead, /aria-current=\{s\.href === here \? 'page' : undefined\}/, '關於頁上，頂列的「關於」標示目前頁');
  assert.deepEqual([about.zh.link, about.en.link], ['看作品', 'See the work']);
  assert.match(read('src/pages/[...locale]/about.astro'), /href=\{`\$\{home\}#work`\}/);
  assert.deepEqual(read('src/i18n/ui.ts').match(/nav: \{[^}]+\}/g)?.slice(0, 2), [
    "nav: { work: '作品', about: '關於', contact: '聯絡' }",
    "nav: { work: 'Work', about: 'About', contact: 'Contact' }",
  ]);
});

test('D-C132：sitemap 與 llms.txt 列出中英文關於頁', () => {
  assert.match(read('src/pages/sitemap.xml.ts'), /'\/about\/'/);
  const llms = read('src/pages/llms.txt.ts');
  assert.match(llms, /abs\('en', '\/about\/'\)/);
  assert.match(llms, /abs\('zh', '\/about\/'\)/);
});
