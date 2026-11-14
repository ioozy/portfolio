// og 分享圖（spec 5.4、P-15；AD 6.5）：src/lib/og.ts 的 SVG 與雜湊、折行；npm run og 的產出（public/og）；Head.astro 的比對
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { ogSvg, ogHash, wrap, emWidth, OG_COLORS, OG_W, OG_H, type OgInput } from '../src/lib/og.ts';
import { homeMeta, caseMeta } from '../src/lib/seo.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const tokens = read('src/styles/tokens.css');
const token = (name: string) => tokens.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1].toUpperCase();

const base: OgInput = { locale: 'zh', lines: ['用交易資料', '做不動產分析'], sub: ['不動產估價／顧問／研究 Analyst', '2027.09 起全職'], footer: '陳竹筠 Rita Chen' };

test('og 圖的顏色＝tokens.css 的值（resvg 不吃 CSS 變數，所以抄一份；這裡逐一核對）', () => {
  const map: Record<keyof typeof OG_COLORS, string> = { paper: 'paper', ink: 'ink', ink2: 'ink-2', line: 'line', foldEdge: 'fold-edge', place: 'place', people: 'people', story: 'story' };
  for (const [k, t] of Object.entries(map)) assert.equal(OG_COLORS[k as keyof typeof OG_COLORS].toUpperCase(), token(t), `--${t}`);
});

test('ogSvg：1200×630；同樣的輸入得到同樣的 SVG 與雜湊；字、資料或版面一改，雜湊就不同（E-SEO-06 比對的就是它）', () => {
  const a = ogSvg(base);
  assert.match(a, new RegExp(`^<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}"`));
  assert.equal(ogSvg(base), a);
  assert.equal(ogHash(a), ogHash(ogSvg({ ...base })));
  assert.match(ogHash(a), /^[0-9a-f]{12}$/);
  assert.notEqual(ogHash(ogSvg({ ...base, lines: ['用交易資料', '做不動產研究'] })), ogHash(a));
  assert.notEqual(ogHash(ogSvg({ ...base, footer: 'x' })), ogHash(a));
  assert.notEqual(ogHash(ogSvg({ ...base, figure: { type: 'table', caption: '工作類型', rows: ['估價報告書複核'] } })), ogHash(a));
});

test('ogSvg：字一律跳脫；首頁畫主張句、職位、可到職；沒有資料圖時大字佔滿整行', () => {
  const svg = ogSvg({ ...base, lines: ['A & B <C>'] });
  assert.match(svg, /A &amp; B &lt;C&gt;/);
  const home = ogSvg(base);
  for (const s of ['用交易資料', '做不動產分析', '不動產估價／顧問／研究 Analyst', '2027.09 起全職', '陳竹筠 Rita Chen']) assert.ok(home.includes(s), s);
  assert.doesNotMatch(home, /<circle/, '首頁沒有資料圖');
});

test('折行：論文題名（沒有「｜」）斷在虛詞後面，不拆「周邊」；英文只在空白處斷；句讀不放行首', () => {
  assert.deepEqual(wrap('臺北大巨蛋對周邊房價的影響', 9.4), ['臺北大巨蛋對', '周邊房價的影響']);
  for (const l of wrap('The Impact of the Taipei Dome on Surrounding Housing Prices', 10.3)) {
    assert.ok(emWidth(l) <= 10.3, l);
    assert.doesNotMatch(l, /^\s|\s$/);
  }
  assert.deepEqual(wrap('The Impact of the Taipei Dome on Surrounding Housing Prices', 10.3).join(' '), 'The Impact of the Taipei Dome on Surrounding Housing Prices');
  for (const l of wrap('策展見習：獨立策展兩檔中的一檔', 9.4)) assert.doesNotMatch(l, /^[，。、：；）」]/);
  assert.deepEqual(wrap('短句', 10), ['短句']);
});

test('seo.ts 給 og 圖的字和頁面標題同一個來源：首頁＝主張句（依「｜」分行）＋職位＋可到職；案例頁＝發現句（待補時用作品標題）', () => {
  const home = homeMeta('zh', { name: '陳竹筠', claim: '用交易資料｜做不動產分析', seeking: '職位', available: '2027.09 起全職' });
  assert.deepEqual(home.ogLines, ['用交易資料', '做不動產分析']);
  assert.deepEqual(home.ogSub, ['職位', '2027.09 起全職']);
  const c = caseMeta('zh', { id: 'kpmg-advisory', name: '陳竹筠', workTitle: 'KPMG 不動產顧問兼職實習', headline: '協助估價報告書複核｜彙整重大交易', dek: 'd', no: 2 });
  assert.deepEqual(c.ogLines, ['協助估價報告書複核', '彙整重大交易']);
  assert.equal(c.ogLabel, 'KPMG 不動產顧問兼職實習');
  assert.equal(c.ogNo, 2);
  const pending = caseMeta('zh', { id: 'x', name: '陳竹筠', workTitle: '104 高中生帳號經營', dek: 'd' });
  assert.deepEqual(pending.ogLines, ['104 高中生帳號經營']);
  assert.equal(pending.ogLabel, undefined);
});

test('npm run og 的產出：中英各一張首頁、每個案例頁、每個專案頁（D-C107），manifest 列出每一張的雜湊，圖檔都在而且是 1200×630 的 PNG', () => {
  const manifest = JSON.parse(read('public/og/manifest.json')) as Record<string, string>;
  const works = readdirSync('src/content/work').filter((f) => /^page: true$/m.test(read(`src/content/work/${f}`))).map((f) => f.replace(/\.md$/, ''));
  const projects = readdirSync('src/content/projects').filter((f) => f.endsWith('.md')).map((f) => `${read(`src/content/projects/${f}`).match(/^parent: (\S+)$/m)![1]}/${f.replace(/\.md$/, '')}`);
  const expected = ['zh', 'en'].flatMap((l) => [`/og/${l}/home.png`, `/og/${l}/about.png`, `/og/${l}/build-log.png`, ...works.map((w) => `/og/${l}/work/${w}.png`), ...projects.map((p) => `/og/${l}/work/${p}.png`)]).sort();
  assert.deepEqual(Object.keys(manifest).sort(), expected);
  for (const [path, hash] of Object.entries(manifest)) {
    assert.match(hash, /^[0-9a-f]{12}$/, path);
    const file = `public${path}`;
    assert.ok(existsSync(file), file);
    const png = readFileSync(file);
    assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG', file);
    assert.equal(png.readUInt32BE(16), OG_W, `${file} 寬`);
    assert.equal(png.readUInt32BE(20), OG_H, `${file} 高`);
  }
});

test('Head.astro：逐頁算 og SVG 的雜湊和 manifest 比對（正式版不符就 build 失敗，E-SEO-06）；og-svg 標籤只在 OG_EXPORT=1 的 build 輸出；網站的 build 不依賴 resvg', () => {
  const head = read('src/components/Head.astro');
  assert.match(head, /const expected = ogHash\(svg\);/);
  assert.match(head, /if \(STRICT \|\| process\.env\.OG_CHECK === '1'\) throw new Error\(msg\);/);
  assert.match(head, /E-SEO-06/);
  assert.match(head, /\{OG_EXPORT && hasOg && <meta name="og-svg"/);
  for (const f of ['src/components/Head.astro', 'src/lib/og.ts', 'src/lib/og-figure.ts', 'astro.config.ts']) assert.doesNotMatch(read(f), /from ['"]@resvg|import\(['"]@resvg/, `${f} 不能 import resvg`);
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts.og, 'npm run fonts:cjk && OG_EXPORT=1 astro build --outDir .og-build && node scripts/og.ts');
  assert.ok(pkg.devDependencies['@resvg/resvg-js'], 'resvg 只在開發期（npm run og）用');
  assert.match(read('.gitignore'), /^\.og-build\/$/m);
});

test('pre-push 先擋一次（spec 5.4）：.githooks/pre-push 跑 npm run og:check；OG_CHECK=1 時 Head.astro 不論模式一律在雜湊不符時失敗；暫存的 build 一律刪掉', () => {
  const hook = read('.githooks/pre-push');
  assert.match(hook, /^#!\/bin\/sh/);
  assert.match(hook, /npm run --silent og:check/);
  assert.match(hook, /exit 1/);
  assert.match(hook, /git config core\.hooksPath \.githooks/, '檔頭寫怎麼啟用');
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['og:check'], 'OG_CHECK=1 astro build --outDir .og-check --silent; s=$?; rm -rf .og-check; exit $s');
  assert.match(read('src/components/Head.astro'), /if \(STRICT \|\| process\.env\.OG_CHECK === '1'\) throw new Error\(msg\);/);
  assert.match(read('.gitignore'), /^\.og-check\/$/m);
});

