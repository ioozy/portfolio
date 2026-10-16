// 視角篩選的三圓文氏圖（spec 6.4；G1 K07；G2 R-08）：面積對應件數、件數為 0 的組合不重疊、每件作品只落在它的集合、選取深度 26%、不可點。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { countWorks, layoutVenn, checkVenn, reportVenn, lensArea, distanceForOverlap, comboKey, VENN, type VennLayout } from '../src/lib/venn.ts';

const ORDER = ['place', 'people', 'story'];

/** 真實內容：精選作品的視角（讀 src/content/work/*.md 的 frontmatter，不另外抄一份） */
const featured = readdirSync('src/content/work')
  .map((f) => ({ id: f.replace(/\.md$/, ''), text: readFileSync(`src/content/work/${f}`, 'utf8') }))
  .filter((w) => /^featured:\s*\d+/m.test(w.text))
  .map((w) => ({ id: w.id, lenses: (w.text.match(/^lenses:\s*\[([^\]]*)\]/m)![1].split(',').map((x) => x.trim())) }));

const real = countWorks(featured, ORDER);
const realLayout = layoutVenn(real, { labelText: (id) => id });
const circle = (l: VennLayout, id: string) => l.circles.find((c) => c.id === id)!;
const gap = (l: VennLayout, a: string, b: string) => Math.hypot(circle(l, a).cx - circle(l, b).cx, circle(l, a).cy - circle(l, b).cy) - circle(l, a).r - circle(l, b).r;

test('數件數：精選 5 件 → Place 3、People 2、Story 2；Place∩Story 1、People∩Story 1、Place∩People 0（用真實內容）', () => {
  assert.equal(featured.length, 5);
  assert.deepEqual(real.total, { place: 3, people: 2, story: 2 });
  assert.equal(real.exact['place+story'], 1);
  assert.equal(real.exact['people+story'], 1);
  assert.equal(real.exact['place+people'] ?? 0, 0);
  assert.equal(real.exact['place+people+story'] ?? 0, 0);
  // 每件作品落在恰好一個組合：各組合件數的總和＝作品數
  assert.equal(Object.values(real.exact).reduce((a, b) => a + b, 0), featured.length);
});

test('沒有作品的集合不畫；組合的 key 依 order 排序', () => {
  const c = countWorks([{ lenses: ['place'] }], ORDER);
  assert.deepEqual(c.order, ['place']);
  assert.equal(comboKey(['story', 'place'], ORDER), 'place+story');
  assert.equal(layoutVenn(countWorks([], ORDER)).circles.length, 0);
});

test('兩圓交集的解析解與反解', () => {
  const r = 1;
  assert.equal(lensArea(r, r, 2), 0, '相切');
  assert.equal(lensArea(r, r, 0), Math.PI, '重合');
  assert.ok(Math.abs(lensArea(1, 1, 1) - (2 * Math.PI) / 3 + Math.sqrt(3) / 2) < 1e-9, 'd = r 的標準值');
  for (const target of [0.3, 1, 2]) {
    const d = distanceForOverlap(1.2, 0.9, target);
    assert.ok(Math.abs(lensArea(1.2, 0.9, d) - target) < 1e-6, `面積 ${target}`);
  }
});

test('面積對應件數：每個圓的面積比＝集合件數比（誤差 ≤ 0.5%）', () => {
  const k = realLayout.pxPerWork;
  for (const c of realLayout.circles) assert.ok(Math.abs((Math.PI * c.r * c.r) / k / c.total - 1) < 0.005, `${c.id}`);
});

test('件數為 0 的組合不重疊：Place 與 People 沒有共同作品 → 兩圓之間 ≥ minGapPx，沒有接觸；有共同作品的兩對確實重疊', () => {
  assert.ok(gap(realLayout, 'place', 'people') >= VENN.minGapPx - 1e-6, `間隙 ${gap(realLayout, 'place', 'people').toFixed(2)}px`);
  assert.ok(gap(realLayout, 'place', 'story') < 0, 'Place 與 Story 有 1 件共同作品，要重疊');
  assert.ok(gap(realLayout, 'people', 'story') < 0, 'People 與 Story 有 1 件共同作品，要重疊');
  for (const e of realLayout.errors) if (e.key.includes('+') && e.count === 0) assert.ok(e.area <= 0.0005, `${e.key} 沒有作品，面積 ${e.area}`);
});

test('真實內容的幾何通過全部檢查（E-VENN-01…04），圖放得進 160px 寬', () => {
  assert.deepEqual(checkVenn(realLayout, real, featured), []);
  assert.equal(realLayout.width, VENN.width);
  for (const c of realLayout.circles) assert.ok(c.cx - c.r >= 0 && c.cx + c.r <= realLayout.width && c.cy - c.r >= 0 && c.cy + c.r <= realLayout.height, `${c.id} 在畫布內`);
});

test('每件作品只落在它所屬的集合：每個有作品的組合有一個區域，數字位置只在該組合的圓裡', () => {
  for (const w of featured) {
    const key = comboKey(w.lenses, ORDER);
    const r = realLayout.regions.find((x) => x.key === key);
    assert.ok(r, `${w.id}（${key}）有區域`);
    const inside = realLayout.circles.filter((c) => Math.hypot(r!.x - c.cx, r!.y - c.cy) < c.r).map((c) => c.id);
    assert.equal(comboKey(inside, ORDER), key, `${w.id} 的數字只在 ${key} 裡`);
  }
  // 區域裡的數字加起來＝作品數；每個圓裡的數字加起來＝該集合的總件數
  const shown = realLayout.regions.filter((r) => r.count > 0);
  assert.equal(shown.reduce((a, r) => a + r.count, 0), featured.length);
  for (const id of real.order) assert.equal(shown.filter((r) => r.ids.includes(id)).reduce((a, r) => a + r.count, 0), real.total[id], `${id} 圓內的數字相加`);
});

test('build log：寫出每區的件數與面積誤差，以及零交集的區域都不重疊', () => {
  const log = reportVenn(realLayout);
  assert.ok(log.some((l) => /place\+story 件數 1、面積 \d/.test(l)));
  assert.ok(log.some((l) => /面積誤差最大 \d\.\d\d 件；零交集的區域 都不重疊/.test(l)), log.join('\n'));
});

test('每次 build 的結果相同（沒有亂數）', () => {
  assert.deepEqual(layoutVenn(real, { labelText: (id) => id }), realLayout);
});

/* ───────── 檢查擋得住錯的 ───────── */
const clone = (l: VennLayout): VennLayout => structuredClone(l);

test('擋得住：把 People 往 Place 推到重疊（兩者沒有共同作品）→ E-VENN-01', () => {
  const bad = clone(realLayout);
  const place = circle(bad, 'place'), people = circle(bad, 'people');
  people.cx = place.cx + place.r + people.r - 10; // 重疊 10px
  const codes = checkVenn(bad, real, featured).map((p) => p.code);
  assert.ok(codes.includes('E-VENN-01'));
  assert.match(checkVenn(bad, real, featured).find((p) => p.code === 'E-VENN-01')!.message, /place 與 people 沒有共同作品/);
});

test('擋得住：兩圓只是相切、沒有留間隙 → E-VENN-01；沒有共同作品的一對間隙要 ≥ 4px', () => {
  const bad = clone(realLayout);
  const place = circle(bad, 'place'), people = circle(bad, 'people');
  people.cx = place.cx + place.r + people.r + 1; // 間隙 1px
  assert.ok(checkVenn(bad, real, featured).some((p) => p.code === 'E-VENN-01'));
});

test('擋得住：有共同作品的兩個集合卻畫成分開（Story 離 Place 太遠）→ E-VENN-01', () => {
  const bad = clone(realLayout);
  circle(bad, 'story').cx = circle(bad, 'place').cx - circle(bad, 'place').r - circle(bad, 'story').r - 20;
  assert.ok(checkVenn(bad, real, featured).some((p) => p.code === 'E-VENN-01' && /place 與 story 有 1 件共同作品/.test(p.message)));
});

test('擋得住：零件數的組合畫出面積（Place∩People 的區域有面積）→ E-VENN-01', () => {
  const bad = clone(realLayout);
  bad.errors.find((e) => e.key === 'place+people')!.area = 0.3;
  assert.ok(checkVenn(bad, real, featured).some((p) => p.code === 'E-VENN-01' && /place\+people 沒有作品，卻畫出面積/.test(p.message)));
});

test('擋得住：作品落在別的集合（數字位置在別的圓裡）或沒有對應區域 → E-VENN-02', () => {
  const moved = clone(realLayout);
  const r = moved.regions.find((x) => x.key === 'place')!;
  r.x = circle(moved, 'story').cx; r.y = circle(moved, 'story').cy; // 搬到 Story 圓心：落在 Place∩Story
  assert.ok(checkVenn(moved, real, featured).some((p) => p.code === 'E-VENN-02'));
  const missing = clone(realLayout);
  missing.regions = missing.regions.filter((x) => x.key !== 'people+story');
  assert.ok(checkVenn(missing, real, featured).some((p) => p.code === 'E-VENN-02' && /people\+story/.test(p.message)));
});

test('擋得住：圓面積和件數不成比例 → E-VENN-03；區域太小放不下數字 → E-VENN-04', () => {
  const big = clone(realLayout);
  circle(big, 'story').r *= 1.2;
  assert.ok(checkVenn(big, real, featured).some((p) => p.code === 'E-VENN-03'));
  const tiny = clone(realLayout);
  tiny.regions.find((x) => x.key === 'place+story')!.room = 2;
  assert.ok(checkVenn(tiny, real, featured).some((p) => p.code === 'E-VENN-04'));
});

/* ───────── 其他視角組合（沒有作品同屬三個視角的那一類，一定畫得出來） ───────── */
test('隨機的視角組合（固定種子，沒有作品同屬三個視角）：零交集不接觸、每件作品有區域、面積成比例；數字放不下只警告', () => {
  let seed = 20261016;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const subsets = [['place'], ['people'], ['story'], ['place', 'people'], ['place', 'story'], ['people', 'story']];
  for (let k = 0; k < 14; k++) {
    const works = Array.from({ length: 1 + Math.floor(rnd() * 8) }, (_, i) => ({ id: `w${i}`, lenses: subsets[Math.floor(rnd() * subsets.length)] }));
    const counts = countWorks(works, ORDER);
    const layout = layoutVenn(counts, { labelText: (id) => id });
    const hard = checkVenn(layout, counts, works).filter((p) => p.code !== 'E-VENN-04');
    assert.deepEqual(hard, [], `案例 ${k}：${JSON.stringify(counts.exact)}`);
  }
});

test('一個集合、兩個集合也畫得出來（件數 0 的交集不接觸）', () => {
  const one = countWorks([{ id: 'a', lenses: ['story'] }, { id: 'b', lenses: ['story'] }], ORDER);
  const l1 = layoutVenn(one);
  assert.equal(l1.circles.length, 1);
  const two = countWorks([{ id: 'a', lenses: ['place'] }, { id: 'b', lenses: ['people'] }, { id: 'c', lenses: ['place', 'people'] }], ORDER);
  const l2 = layoutVenn(two);
  assert.ok(gap(l2, 'place', 'people') < 0, '有共同作品要重疊');
  assert.deepEqual(checkVenn(l2, two, [{ id: 'a', lenses: ['place'] }, { id: 'b', lenses: ['people'] }, { id: 'c', lenses: ['place', 'people'] }]), []);
  const apart = countWorks([{ id: 'a', lenses: ['place'] }, { id: 'b', lenses: ['people'] }], ORDER);
  assert.ok(gap(layoutVenn(apart), 'place', 'people') >= VENN.minGapPx - 1e-6);
});

/* ───────── 元件：不可點、只改深淺、token ───────── */
const strip = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const venn = strip(readFileSync('src/components/Venn.astro', 'utf8'));
const tokens = readFileSync('src/styles/tokens.css', 'utf8');

test('文氏圖不可點：aria-hidden、沒有 tabindex／連結／role／事件、沒有 <script>（0 行 JS）', () => {
  assert.match(venn, /aria-hidden="true"/);
  assert.doesNotMatch(venn, /tabindex|<a[\s>]|href=|role=|onclick|on:click|<script|<button|pointer-events\s*:\s*auto/);
  const filter = strip(readFileSync('src/components/LensFilter.astro', 'utf8'));
  assert.doesNotMatch(filter, /<Venn[^>]*(on[a-z]+=|href=|tabindex)/);
  // lens.ts 的事件只接在按鈕上，沒有碰文氏圖
  const lens = readFileSync('src/scripts/lens.ts', 'utf8');
  assert.doesNotMatch(lens, /venn/i);
  assert.doesNotMatch(lens, /querySelector(All)?(<[^>]+>)?\(\s*['"][^'"]*\.set/);
});

test('選取只改深淺：被選 --wash-on、未選 --wash-off、平常 --wash；形狀（r、cx、cy）不隨狀態改；時長 --dur-fuse；multiply 疊色；1px 實色外框', () => {
  assert.match(venn, /fill-opacity:\s*var\(--wash\)/);
  assert.match(venn, /fill-opacity:\s*var\(--wash-off\)/);
  assert.match(venn, /fill-opacity:\s*var\(--wash-on\)/);
  assert.match(venn, /transition:\s*fill-opacity var\(--dur-fuse\)/);
  assert.match(venn, /mix-blend-mode:\s*multiply/);
  assert.match(venn, /stroke-width:\s*var\(--rule\)/);
  // 狀態規則只動 fill-opacity，不動尺寸或位置
  for (const m of venn.matchAll(/data-selected[^{]*\{([^}]*)\}/g)) assert.match(m[1].trim(), /^fill-opacity:[^;]+;?$/, `選取狀態只能改 fill-opacity：${m[1]}`);
  assert.doesNotMatch(venn, /transform|scale\(|filter\s*:|blur|@keyframes|animation/);
});

test('tokens：--wash .2、選取 --wash-on .26（不是 spec 舊的 36%）、未選 --wash-off .08、--dur-fuse 600ms；減少動態時為 0', () => {
  const v = (n: string) => tokens.match(new RegExp(`--${n}:\\s*([^;]+);`))?.[1].trim();
  assert.equal(v('wash'), '.2');
  assert.equal(v('wash-on'), '.26');
  assert.equal(v('wash-off'), '.08');
  assert.equal(v('dur-fuse'), '600ms');
  assert.match(tokens, /prefers-reduced-motion: reduce\)\s*\{\s*:root\s*\{[^}]*--dur-fuse:\s*0ms/);
});

test('顏色只用 token：Venn.astro 的 <style> 沒有寫死的色碼', () => {
  const style = [...readFileSync('src/components/Venn.astro', 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  assert.doesNotMatch(style.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
});
