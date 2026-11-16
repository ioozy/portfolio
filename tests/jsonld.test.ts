// JSON-LD（D-C81–D-C83）、llms.txt（D-C85）、Search Console 驗證（D-C84）。純函式：src/lib/jsonld.ts、src/lib/llms.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCitation, articleNode, workNode, personNode, websiteNode, pageGraph, personId } from '../src/lib/jsonld.ts';
import { llmsText, type LlmsSide } from '../src/lib/llms.ts';

const SITE = new URL('https://ritachen.vercel.app');
const read = (f: string) => readFileSync(f, 'utf8');
const domeCitation = read('src/content/work/taipei-dome.md').match(/^\s+text: (.+)$/m)![1];

test('D-C82：大巨蛋的完整引用拆得開：作者照期刊順序、題名、期刊、期數、刊登月份、頁碼', () => {
  const c = parseCitation(domeCitation)!;
  assert.ok(c, '引用格式改了要一起改 parseCitation');
  assert.deepEqual(c.authors, ['陳竹筠', '蔡雅璦', '顏培真', '蘇沛恩', '林左裕']);
  assert.equal(c.title, '臺北大巨蛋對周邊房價的影響');
  assert.equal(c.journal, '土地問題研究季刊');
  assert.equal(c.issue, '96');
  assert.equal(c.published, '2025-12');
  assert.deepEqual([c.pageStart, c.pageEnd], ['62', '76']);
  assert.equal(parseCitation('格式不對的引用'), undefined, '拆不開就不輸出，不猜');
});

test('D-C82：ScholarlyArticle 的作者照引用順序，她自己指向 Person 的 @id；不寫「第一作者」、不放原文或係數（CLAUDE.md）', () => {
  const a = articleNode(SITE, 'taipei-dome', { citation: domeCitation, url: 'https://lawdata.com.tw/tw/detail.aspx?no=548518', me: '陳竹筠' })!;
  assert.equal(a['@type'], 'ScholarlyArticle');
  const authors = a.author as { '@id'?: string; name?: string }[];
  assert.equal(authors.length, 5);
  assert.deepEqual(authors.filter((x) => x['@id']), [{ '@id': personId(SITE) }]);
  assert.deepEqual(authors.flatMap((x) => x.name ?? '陳竹筠'), parseCitation(domeCitation)!.authors);
  const s = JSON.stringify(a);
  assert.doesNotMatch(s, /第一作者|first author|position/i);
  assert.deepEqual(Object.keys(a).sort(), ['@id', '@type', 'author', 'datePublished', 'inLanguage', 'isPartOf', 'name', 'pageEnd', 'pageStart', 'url'].sort(), '只放引用裡有的欄位');
});

test('D-C83：其他作品＝CreativeWork，她的角色與期間放在 Role；團隊作品標 genre，空值不輸出', () => {
  const w = workNode(SITE, 'yushan-2025', { name: '雨山祭 2025 活動企劃', description: '導言', role: '活動組長', start: '2024-06', end: '2025-06', teamTag: '團隊作品', tools: ['Canva'] });
  assert.equal(w.genre, '團隊作品');
  assert.deepEqual(w.contributor, { '@type': 'Role', roleName: '活動組長', startDate: '2024-06', endDate: '2025-06', contributor: { '@id': personId(SITE) } });
  const k = workNode(SITE, 'kpmg-advisory', { name: 'KPMG', start: '2025-07', tools: [] });
  assert.ok(!('genre' in k) && !('keywords' in k) && !('description' in k) && !('contributor' in k));
});

test('D-C81：Person 全站同一個 @id，url 一律英文首頁；不放電話、地址、email', () => {
  const p = personNode(SITE, { name: 'Rita Chen', alternateName: ['陳竹筠'], url: 'https://ritachen.vercel.app/en/', sameAs: ['https://www.linkedin.com/in/x/'], affiliation: { name: '國立政治大學', department: '地政學系' }, knowsAbout: ['特徵價格迴歸'] });
  assert.equal(p['@id'], 'https://ritachen.vercel.app/#person');
  assert.doesNotMatch(JSON.stringify(p), /telephone|address|email/);
  const head = read('src/components/Head.astro');
  assert.match(head, /url: new URL\(localePath\('en', '\/'\), Astro\.site\)\.href/, '不用這一頁的網址');
  assert.match(read('src/data/profile.yaml'), /affiliation: \{ name: \{ zh: 國立政治大學, en: National Chengchi University \}, department: \{ zh: 地政學系, en: Department of Land Economics \}/);
});

test('D-C137：Person 帶拼音別名、說明、照片、語言；「關於我」是 AboutPage，主體是她', () => {
  const p = personNode(SITE, { name: 'Rita Chen', alternateName: ['陳竹筠', 'Chu-Yun Chen'], url: 'u', sameAs: [], knowsAbout: [], description: 'd', image: 'https://ritachen.vercel.app/_astro/p.webp', knowsLanguage: ['zh-Hant', 'en'] });
  assert.deepEqual(p.alternateName, ['陳竹筠', 'Chu-Yun Chen']);
  assert.equal(p.description, 'd'); assert.deepEqual(p.knowsLanguage, ['zh-Hant', 'en']); assert.match(String(p.image), /^https:/);
  assert.match(read('src/data/profile.yaml'), /nameRomanized: Chu-Yun Chen/);
  assert.match(read('src/components/Head.astro'), /person\.nameRomanized/);
  const site = websiteNode(SITE, { name: 'Rita Chen', alternateName: ['陳竹筠'], languages: ['zh-Hant-TW', 'en'] });
  const about = JSON.parse(pageGraph(SITE, site, p, { url: 'https://ritachen.vercel.app/about/', name: 't', description: 'd', inLanguage: 'zh-Hant-TW', isPage: true, isAbout: true }));
  assert.equal(about['@graph'][2]['@type'], 'AboutPage');
  assert.deepEqual(about['@graph'][2].mainEntity, { '@id': personId(SITE) });
});

test('pageGraph：首頁 ProfilePage（mainEntity＝Person），案例頁 WebPage（about＝作品）；「<」轉義，關不掉 script 標籤', () => {
  const site = websiteNode(SITE, { name: 'Rita Chen', alternateName: ['陳竹筠'], languages: ['zh-Hant-TW', 'en'] });
  const me = personNode(SITE, { name: 'Rita Chen', alternateName: [], url: 'u', sameAs: [], knowsAbout: [] });
  const home = JSON.parse(pageGraph(SITE, site, me, { url: 'https://ritachen.vercel.app/', name: 't', description: 'd', inLanguage: 'zh-Hant-TW', dateModified: '2026-11-02' }));
  assert.equal(home['@graph'][2]['@type'], 'ProfilePage');
  assert.deepEqual(home['@graph'][2].mainEntity, { '@id': personId(SITE) });
  const work = workNode(SITE, 'x', { name: 'w', start: '2025-01', tools: [] });
  const raw = pageGraph(SITE, site, me, { url: 'https://ritachen.vercel.app/work/x/', name: '</script>', description: 'd', inLanguage: 'en', work });
  assert.doesNotMatch(raw, /<\/script>/);
  const casePage = JSON.parse(raw)['@graph'];
  assert.equal(casePage[2]['@type'], 'WebPage');
  assert.deepEqual(casePage[2].about, { '@id': work['@id'] });
  assert.equal(casePage.length, 4);
});

test('D-C85：llms.txt 只用已有的字；團隊作品寫「團隊作品＋我的角色」，其他寫「我的角色」；每件作品附另一個語言的網址', () => {
  const labels = (l: 'zh' | 'en') => (l === 'zh' ? { works: '作品', teamTag: '團隊作品＋我的角色', role: '我的角色', other: 'English' } : { works: 'Work', teamTag: 'Team project + my role', role: 'My role', other: '中文' });
  const side = (l: 'zh' | 'en'): LlmsSide => ({
    summary: l === 'zh' ? '主張句。' : 'Claim.',
    home: 'h',
    works: [
      { title: 'A', url: `a-${l}`, alt: 'a-alt', dek: l === 'zh' ? '導言。' : 'Dek.', role: l === 'zh' ? '共同作者' : 'Co-author', team: true },
      { title: 'B', url: `b-${l}`, alt: 'b-alt', role: l === 'zh' ? '協助複核' : 'Assisting', team: false },
    ],
    labels: labels(l),
  });
  const t = llmsText({ name: 'Rita Chen 陳竹筠', en: side('en'), zh: side('zh'), links: [{ label: 'LinkedIn', url: 'L' }] });
  assert.match(t, /^# Rita Chen 陳竹筠\n\n> Claim\.\n/);
  assert.match(t, /- \[A\]\(a-en\): Dek\. Team project \+ my role: Co-author\. 中文: a-alt/);
  assert.match(t, /- \[B\]\(b-en\): My role: Assisting\. 中文: b-alt/);
  assert.match(t, /- \[A\]\(a-zh\)：導言。團隊作品＋我的角色：共同作者。English：a-alt/);
  assert.match(t, /- \[B\]\(b-zh\)：我的角色：協助複核。English：b-alt/);
  assert.match(t, /## Links\n\n- \[LinkedIn\]\(L\)\n$/);
  assert.doesNotMatch(t, /第一作者|first author/i);
});

test('D-C84：Search Console 驗證碼放在 site.config.ts，Head 有值才輸出', () => {
  assert.match(read('site.config.ts'), /googleSiteVerification: '[\w-]+'/);
  assert.match(read('src/components/Head.astro'), /\{site\.googleSiteVerification && <meta name="google-site-verification" content=\{site\.googleSiteVerification\} \/>\}/);
});
