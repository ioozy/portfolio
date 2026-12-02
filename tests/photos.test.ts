// 照片故事（D-C24、D-C25）：五種版型的欄位與張數規則（src/lib/photos.ts）、schema（src/lib/schema.ts 的 Photo）、
// 空陣列整區不輸出、所有照片（plate 以外）藍色雙色調、案例頁插槽的位置、開發用展示頁不進 production。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { z } from 'zod';
import { LAYOUTS, COUNTS, FIELDS, END_LAYOUTS, ZONE_BOX, groupByLayout, photoIssues, titleOverlapsFocus, doodles, overlaps, type StoryPhoto, type PhotoLayout } from '../src/lib/photos.ts';
import { Photo } from '../src/lib/schema.ts';
import { DEMO, SPEC } from '../src/lib/photos-demo.ts';
import { markIssues } from '../src/lib/integrity.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');

const photo = (layout: PhotoLayout, o: Partial<StoryPhoto> = {}): StoryPhoto => ({ alt: { zh: 'a' }, credit: 'c', team: false, layout, ...o });

test('五種版型、每種的張數範圍', () => {
  assert.deepEqual([...LAYOUTS], ['cover-script', 'rec-frame', 'poster-grid', 'scrap', 'plate', 'strip', 'frame']);
  assert.deepEqual(COUNTS, { 'cover-script': { min: 1, max: 3 }, 'rec-frame': { min: 1, max: 3 }, 'poster-grid': { min: 2, max: 6 }, scrap: { min: 3, max: 8 }, plate: { min: 1, max: 2 }, strip: { min: 2, max: 8 }, frame: { min: 1, max: 1 } });
});

test('開發用的假資料：五種版型都符合規則（沒有任何問題），規格表五種都有', () => {
  for (const l of LAYOUTS) {
    assert.deepEqual(photoIssues(DEMO[l]), [], l);
    assert.ok(DEMO[l].every((p) => p.layout === l && p.src === undefined), `${l}：假資料沒有照片檔（畫佔位框）`);
    assert.ok(SPEC[l].use && SPEC[l].count && SPEC[l].mobile && SPEC[l].fields, `${l} 的規格說明`);
  }
});

test('張數：少於下限或多於上限都擋下；同一個作品裡不同版型各自計算', () => {
  assert.deepEqual(photoIssues([]), [], '空陣列沒有問題（整區不輸出）');
  assert.match(photoIssues([photo('scrap', { tag: { zh: 'a' } }), photo('scrap', { tag: { zh: 'b' } })])[0].message, /scrap 要 3–8 張，目前 2 張/);
  assert.ok(photoIssues([photo('poster-grid', { title: 'A', titleZone: 'tl' })]).some((i) => /poster-grid 要 2–6 張，目前 1 張/.test(i.message)));
  assert.equal(photoIssues(Array.from({ length: 3 }, () => photo('plate', { fig: 1 }))).length, 1, 'plate 最多 2 張');
  const mixed = [...DEMO.plate, ...DEMO['cover-script']];
  assert.deepEqual(photoIssues(mixed), []);
  assert.deepEqual(groupByLayout(mixed).map((g) => [g.layout, g.photos.length]), [['plate', 2], ['cover-script', 3]]);
});

test('每種版型一定要寫的欄位：cover-script 的主圖要 title／titleZone／focus（小圖不用）；poster-grid 要 title；scrap 要 tag；plate 要 fig；rec-frame 都選填', () => {
  assert.ok(FIELDS['cover-script'].mainOnly);
  const issues = (list: StoryPhoto[]) => photoIssues(list).map((i) => i.path.join('.')).sort();
  assert.deepEqual(issues([photo('cover-script')]), ['0.focus', '0.title', '0.titleZone']);
  assert.deepEqual(issues([photo('cover-script', { title: 'T', titleZone: 'tr', focus: { x: 5, y: 5, w: 30, h: 40 } }), photo('cover-script')]), [], '第二張（小圖）不需要這些欄位');
  assert.deepEqual(issues([photo('poster-grid'), photo('poster-grid')]), ['0.title', '1.title']);
  assert.deepEqual(issues([photo('scrap'), photo('scrap'), photo('scrap')]), ['0.tag', '1.tag', '2.tag']);
  assert.deepEqual(issues([photo('plate')]), ['0.fig']);
  assert.deepEqual(issues([photo('rec-frame')]), []);
});

test('不准寫的欄位：plate 不加草寫、不套色（title、titleZone、focus）；scrap 沒有 title；rec-frame 沒有 tag', () => {
  const plate = photoIssues([photo('plate', { fig: 1, title: 'X', titleZone: 'tl' })]);
  assert.deepEqual(plate.map((i) => i.path.join('.')).sort(), ['0.title', '0.titleZone']);
  assert.ok(plate.every((i) => /重繪圖不加草寫、不套調色/.test(i.message)));
  assert.ok(photoIssues([photo('scrap', { tag: { zh: 'a' }, title: 'X' }), photo('scrap', { tag: { zh: 'b' } }), photo('scrap', { tag: { zh: 'c' } })]).some((i) => /不使用 title/.test(i.message)));
  assert.ok(photoIssues([photo('rec-frame', { tag: { zh: 'a' } })]).some((i) => /不使用 tag/.test(i.message)));
});

test('草寫大標：有 title 就要有 titleZone；titleZone 的角落不能壓到 focus（主體：人臉）', () => {
  assert.ok(photoIssues([photo('rec-frame', { title: 'Hi' })]).some((i) => i.path[1] === 'titleZone' && /指定 titleZone/.test(i.message)));
  for (const zone of ['tl', 'tr', 'bl', 'br'] as const) {
    const box = ZONE_BOX[zone];
    const inside = { x: box.x + 5, y: box.y + 5, w: 10, h: 10 };
    assert.ok(titleOverlapsFocus(zone, inside), `${zone} 與裡面的 focus 重疊`);
    assert.ok(photoIssues([photo('rec-frame', { title: 'Hi', titleZone: zone, focus: inside })]).some((i) => /會壓到主體/.test(i.message)), zone);
  }
  assert.ok(!titleOverlapsFocus('tr', { x: 8, y: 28, w: 34, h: 56 }), 'AD 樣稿：主體在左、草寫在右上，不重疊');
  assert.ok(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 5, h: 5 }));
  assert.ok(!overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 5, h: 5 }), '邊貼邊不算重疊');
});

test('手繪筆畫：每張最多 3 筆、固定位置（同樣的輸入永遠畫一樣的東西）、避開草寫的角落與主體', () => {
  const a = doodles('tr', { x: 8, y: 28, w: 34, h: 56 });
  assert.ok(a.length > 0 && a.length <= 3);
  assert.deepEqual(doodles('tr', { x: 8, y: 28, w: 34, h: 56 }), a);
  for (const d of a) {
    const dot = { x: d.x - 6, y: d.y - 6, w: 12, h: 12 };
    assert.ok(!overlaps(dot, ZONE_BOX.tr) && !overlaps(dot, { x: 8, y: 28, w: 34, h: 56 }));
  }
  assert.equal(doodles().length, 3, '沒有限制時取前 3 個候選點');
});

/* ───────── schema ───────── */
const Schema = Photo(z.string());
const base = { src: 'a.jpg', alt: { zh: '市集', en: 'Market' }, credit: '待補', team: true, layout: 'rec-frame' };

test('schema：共用欄位 src、alt（中英）、credit、team、layout 必填；caption 選填（正式版由 E-INT-35 擋）', () => {
  assert.ok(Schema.safeParse({ ...base, caption: { zh: '圖說', en: 'Caption' } }).success);
  assert.ok(Schema.safeParse(base).success, 'caption 選填');
  for (const k of ['src', 'alt', 'credit', 'team', 'layout']) {
    const { [k]: _omit, ...rest } = base as Record<string, unknown>;
    assert.ok(!Schema.safeParse(rest).success, `缺 ${k} 要失敗`);
  }
  assert.ok(!Schema.safeParse({ ...base, layout: 'collage' }).success, '版型只有五種');
  assert.ok(!Schema.safeParse({ ...base, credit: '  ' }).success);
  // D-C186：她自己拍的（byMe）不寫署名；byMe 又寫 credit 也不行
  const { credit: _c, ...noCredit } = base;
  assert.ok(Schema.safeParse({ ...noCredit, byMe: true }).success, '她自己拍的不用 credit');
  assert.ok(!Schema.safeParse({ ...base, byMe: true }).success, 'byMe 不能同時寫 credit');
});

test('schema：草寫大標只用英文、≤18 字元；rotate −4°–4°；tag ≤12 字；focus 不超出照片；timecode 是 hh:mm:ss', () => {
  const ok = (o: object) => Schema.safeParse({ ...base, ...o }).success;
  assert.ok(ok({ title: 'Yushan 2025' }) && !ok({ title: '雨山祭' }) && !ok({ title: 'A'.repeat(19) }) && ok({ title: 'A'.repeat(18) }));
  assert.ok(ok({ rotate: 4 }) && ok({ rotate: -4 }) && !ok({ rotate: 4.5 }) && !ok({ rotate: -5 }));
  assert.ok(ok({ tag: { zh: '一二三四五六七八九十一二' } }) && !ok({ tag: { zh: '一二三四五六七八九十一二三' } }));
  assert.ok(ok({ focus: { x: 60, y: 10, w: 40, h: 50 } }) && !ok({ focus: { x: 61, y: 10, w: 40, h: 50 } }) && !ok({ focus: { x: 0, y: 0, w: 0, h: 10 } }));
  assert.ok(ok({ timecode: '00:30:25' }) && !ok({ timecode: '30:25' }));
  assert.ok(ok({ places: [{ name: { zh: '溫哥華' }, x: 10, y: 60 }] }) && !ok({ places: [] }) && !ok({ places: [{ name: { zh: 'a' }, x: 101, y: 0 }] }));
});

/* ───────── 空陣列不輸出、藍色雙色調、插槽位置 ───────── */
test('只有委託人給了照片的作品寫 photos（D-C167：加拿大頁，攝影 Jay）；其他作品沒有佔位框上線（空陣列＝整區不輸出）', () => {
  for (const f of readdirSync('src/content/work').filter((x) => x.endsWith('.md'))) {
    const text = read(`src/content/work/${f}`);
    const has = /^photos:.*\n\s+-/m.test(text) || /^photos:\s*\[\s*\S/m.test(text);
    if (has) assert.match(text, /^photos: # D-C\d+（委託人 \d{4}-\d{2}-\d{2}）/m, `${f}：寫了 photos 就要註明委託人哪一天提供（決策編號）`);
  }
  const story = read('src/components/PhotoStory.astro');
  assert.match(story, /^---[\s\S]*?---\s*\{photos\.length > 0 && place === 'end' && \(/, '整個輸出包在 photos.length > 0 裡：空陣列連容器都沒有');
  assert.equal((strip(story.split('---')[2]).match(/<section/g) ?? []).length, 1);
});

test('案例頁的插槽：照片故事在頁首與正文之間（photos 從 frontmatter 來，轉成 StoryPhoto）；頁首不放佔位照片位（交接清單 §4）', () => {
  const c = read('src/layouts/Case.astro');
  const body = c.slice(c.indexOf('---', 10) + 3);
  const at = (needle: string) => { const i = body.indexOf(needle); assert.ok(i >= 0, needle); return i; };
  assert.match(c, /const storyPhotos = \(pd \? pd\.photos : d\.photos\) as unknown as StoryPhoto\[\];/); // 專案頁（D-C107）用專案檔的照片
  assert.ok(at('<header') < at('<PhotoStory photos={storyPhotos} {locale} />'));
  assert.ok(at('<PhotoStory photos=') < at('class="body'), '照片故事在正文之前');
  assert.doesNotMatch(c, /PhotoSlot/, '照片還沒有時案例頁整塊不輸出，不放佔位照片位');
});

test('所有照片（plate 以外）一律藍色雙色調（D-C24）：duotone 用 --duo-1～3；plate 是她重繪的圖，走自己的 plate-frame 分支、不套色', () => {
  const shot = strip(read('src/components/StoryShot.astro'));
  assert.match(shot, /grayscale\(1\)/);
  assert.match(shot, /mix-blend-mode:\s*screen/);
  assert.match(shot, /var\(--duo-1\)/);
  assert.match(shot, /var\(--duo-3\)[^;]*;[^}]*mix-blend-mode:\s*multiply|mix-blend-mode:\s*multiply[^}]*var\(--duo-3\)/);
  const markup = shot.slice(shot.indexOf('<figure'), shot.indexOf('</figure>'));
  const [plateBranch, otherBranch] = markup.split(/\) : \(\s*<div class:list=\{\['ph'/);
  assert.match(plateBranch, /isPlate \? \(\s*<div class:list=\{\['plate-frame'/);
  assert.doesNotMatch(plateBranch, /class="duo"/, 'plate 不套色');
  assert.match(otherBranch, /<div class="duo">\s*<Image/, '其餘版型的照片包在 .duo 裡（藍色雙色調）');
  const story = strip(read('src/components/PhotoStory.astro'));
  assert.ok((story.match(/<StoryShot\b/g) ?? []).length >= 7, '五種版型都走 StoryShot（同一個相框、同一組雙色調）');
});

test('開發用展示頁：只在 dev 輸出（getStaticPaths 在 production 回傳空陣列）、noindex、用假資料；SHOW_DEV_PAGES 是唯一的開關', () => {
  const page = read('src/pages/dev/[page].astro');
  assert.match(page, /const show = import\.meta\.env\.DEV \|\| process\.env\.SHOW_DEV_PAGES === '1';/);
  assert.match(page, /return show \? \[\{ params: \{ page: 'photo-layouts' \} \}, \{ params: \{ page: 'pending' \} \}\] : \[\];/);
  assert.match(page, /<Base [^>]*\bnoindex\b/);
  assert.match(page, /import \{ DEMO, SPEC \} from '~\/lib\/photos-demo'/);
  // 沒有任何頁面連到 /dev/，sitemap、導覽、首頁都沒有它
  const linked = ['src/components', 'src/layouts', 'src/pages', 'src/i18n', 'src/data'].flatMap((d) => readdirSync(d, { recursive: true, encoding: 'utf8' }).map((f) => `${d}/${f}`)).filter((f) => /\.(astro|ts|yaml|md)$/.test(f) && !f.startsWith('src/pages/dev/') && !f.endsWith('photos-demo.ts'));
  const code = (f: string) => strip(read(f)).replace(/\/\*\*?[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual(linked.filter((f) => /["'`]\/(?:en\/)?dev\/|photo-layouts/.test(code(f))), []);
  // 目前的 dist（正式 build 的輸出）裡沒有 dev 頁；只有設了 SHOW_DEV_PAGES=1 build 才會有
  if (existsSync('dist') && process.env.SHOW_DEV_PAGES !== '1') assert.ok(!existsSync('dist/dev'), 'dist/dev 不該存在（E-DEV-01）');
});

test('E-INT-34：重點詞要是標題（主張句）裡的一段連續文字，中英各自檢查；寫對的、沒寫重點詞的放行', () => {
  const headline = { zh: '臺北大巨蛋對周邊房價的影響', en: 'The Impact of the Taipei Dome on Surrounding Housing Prices' };
  assert.deepEqual(markIssues('x', 'headline', headline, { zh: '周邊房價', en: 'Surrounding Housing Prices' }), []);
  assert.deepEqual(markIssues('x', 'headline', headline, undefined), []);
  const bad = markIssues('x', 'headline', headline, { zh: '周圍房價', en: 'Housing Prices' });
  assert.deepEqual(bad.map((i) => [i.code, i.severity]), [['E-INT-34', 'always']]);
  assert.match(bad[0].where, /headlineMark\.zh/);
  assert.equal(markIssues('x', 'claim', { zh: '用交易資料｜做不動產分析' }, { zh: '資料｜做' })[0]?.code, 'E-INT-34', '重點詞不能跨過斷行標記');
  assert.equal(markIssues('x', 'claim', { zh: '主張' }, { en: 'real estate' })[0]?.code, 'E-INT-34', '沒有英文主張句卻有英文重點詞');
});

test('D-C167：活動現場照的兩種版型（strip 一行左右滑動、frame 虛線選取框）保留原色、放在頁尾；不加草寫或其他版型欄位', () => {
  const ps = readFileSync('src/components/PhotoStory.astro', 'utf8');
  const cs = readFileSync('src/layouts/Case.astro', 'utf8');
  assert.deepEqual([...END_LAYOUTS], ['strip', 'frame']);
  assert.ok(photoIssues([{ ...DEMO.frame[0], title: 'Vancouver' }]).some((x) => x.path.join('.') === '0.title' && /不使用 title/.test(x.message)), 'frame 不加草寫大標');
  assert.ok(photoIssues([DEMO.strip[0]]).some((x) => /2–8/.test(x.message)), 'strip 至少 2 張');
  const end = ps.slice(ps.indexOf("place === 'end'"), ps.indexOf("place === 'top'"));
  assert.doesNotMatch(end, /StoryShot|class="duo"/, '頁尾的照片不經過雙色調（StoryShot 的 .duo）');
  const flat = (x: string) => x.replace(/\s+/g, ' ');
  assert.match(flat(end), /<div class="pstrip" role="region" tabindex="0" aria-label=\{u\.photoStory\.stripLabel\}>/, '橫向軌道是有名稱、可以用鍵盤聚焦捲動的區域');
  assert.match(flat(ps), /\.pstrip \{[^}]*overflow-x: auto;[^}]*scroll-snap-type: x mandatory;/);
  const outlineOf = (src: string, sel: string) => (flat(src).match(new RegExp(`\\${sel} \\{([^}]*)\\}`))?.[1] ?? '').split(';').map((d) => d.trim()).filter((d) => d.startsWith('outline')).join('; ');
  assert.equal(outlineOf(ps, '.psel'), outlineOf(readFileSync('src/components/PhotoSlot.astro', 'utf8'), '.sel'), '選取框的虛線和首頁封面（PhotoSlot .sel）同一組數值');
  assert.ok(outlineOf(ps, '.psel').includes('dashed'));
  assert.match(cs, /<section class="part p-photos"><h2 class="label">\{\(!project && pick\(d\.photosHeading, locale\)\) \|\| u\.photoStory\.heading\}<\/h2>/, '照片區有自己的小標「活動照片」（委託人 2026-11-30）；作品可用 photosHeading 換字（D-C186：KPMG「實習紀錄」）');
  assert.match(end, /\{p\.credit && <span class="credit">\{u\.photoStory\.photoBy\}\{p\.credit\}<\/span>\}/, '署名前加「攝影：」；她自己拍的（byMe）不印署名（D-C186）');
  const at = cs.indexOf('class="part p-photos"');
  assert.ok(at > cs.indexOf('evidence.length > 0') && at > cs.indexOf('pLinks.length > 0') && at < cs.indexOf('class="part next-work'), '證據／連結之後、下一件之前');
  for (const f of ['src/content/work/curating-taiwan-canada.md', 'src/content/projects/red-brick-era-of-northern-taiwan.md']) {
    const md = readFileSync(f, 'utf8');
    assert.match(md, /credit: "Jay \(@yunyun_0791\)"/, `${f}：攝影 Jay`);
    assert.doesNotMatch(md, /photos: # 試版/, `${f}：沒有留下試版`);
  }
});


test('D-C172：Pancouver 專案頁的連結畫成導流小卡片（縮圖＋出處日期＋標題＋連結字），整張是一個站外連結；縮圖只有照片', async () => {
  const md = readFileSync('src/content/projects/pancouver-hakka-house.md', 'utf8');
  assert.match(md, /^    card:\n      thumb: \.\.\/\.\.\/assets\/photos\/pancouver-thumb\.jpg$/m);
  assert.match(md, /meta: \{ zh: "Pancouver · 2026\.09\.22", en: "Pancouver · Sep 22, 2026" \}/, '刊登日期同加拿大頁（2026.09.22）');
  const cs = readFileSync('src/layouts/Case.astro', 'utf8').replace(/\s+/g, ' ');
  assert.match(cs, /<a class="sticker p-linkcard" href=\{l\.href\} target="_blank" rel="noopener noreferrer">/);
  assert.match(cs, /<span class="vh">\{u\.external\}<\/span>/, '報讀器知道是站外連結');
  const { isImageRef } = await import('../src/lib/pending.ts');
  assert.equal(isImageRef('thumb', {}), true, '縮圖的影像資料也不走進去（不然會多輸出原圖 jpg）');
});

test('D-C173：Pancouver 專案頁最前面放原文開頭的節錄（英文、照原文、連結照原文），中英頁都用英文；不左右對齊', () => {
  const md = readFileSync('src/content/projects/pancouver-hakka-house.md', 'utf8');
  assert.ok(md.indexOf('\nexcerpt:\n') < md.indexOf('\nsections:\n'), '節錄在各節之前');
  assert.match(md, /byline: "By Rita Chen 文／陳竹筠"/);
  assert.match(md, /Hakka, written 客家, means guest families\./, '照原文');
  assert.equal((md.match(/\]\(https:\/\//g) ?? []).length, 5, '原文的 5 個連結');
  const cs = readFileSync('src/layouts/Case.astro', 'utf8').replace(/\s+/g, ' ');
  assert.match(cs, /<div class="body z-t p-body wide p-excerpt" lang="en">/);
  assert.match(cs, /\.p-excerpt p, :global\(:root:lang\(zh\)\) \.p-excerpt p \{ text-align: start; \}/);
});

test('D-C174：節錄桌面行長 52em 置中；手機不用卡片、改成左側一條線、字 --fs-ui；先放前兩段，其餘用 Read more… 展開', () => {
  const cs = readFileSync('src/layouts/Case.astro', 'utf8').replace(/\s+/g, ' ');
  assert.match(cs, /\.p-body\.wide\.p-excerpt \{ max-width: 52em; margin-inline: auto; \}/, '桌面行長 52em、左右留白相等');
  assert.match(cs, /lead: pd\.excerpt\.lead \?\? 2/, '預設先放兩段');
  assert.match(cs, /<details class="p-excerpt-more">/, '其餘段落收在 details');
  assert.match(cs, /u\.project\.readMore/);
  assert.match(cs, /u\.project\.readLess/);
  const ph = cs.slice(cs.indexOf('.p-excerpt-note { background'));
  assert.ok(cs.lastIndexOf('@media (max-width: 767px)', cs.indexOf('.p-excerpt-note { background')) > cs.indexOf('.p-body.wide.p-excerpt {'), '這組規則在手機斷點裡');
  assert.match(ph, /\.p-excerpt-note \{[^}]*background: transparent;[^}]*border: 0;/, '手機不用卡片');
  assert.match(ph, /\.p-excerpt \{[^}]*border-left: 2px solid var\(--ui\);[^}]*font-size: var\(--fs-ui\);/, '手機左側一條線、字小一級');
});
