// 一件作品一個名字（審查 IA#4，PM 決定）：每件作品一個 title，選單、下一件、工具反查、地層層名都用它；資料夾短名只能是 title 的截短；作品編號全站「No. 01」。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { isTruncationOf, isPendingText } from '../src/lib/pending.ts';
import { layerName, buildStrata } from '../src/lib/strata.ts';
import { collectIssues } from '../src/lib/integrity.ts';
import { ui } from '../src/i18n/ui.ts';
import { displayWidth, charCount } from '../src/lib/text.ts';
import { L } from '../src/lib/limits.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const unquote = (v: string) => v.replace(/^"(.*)"$/, '$1');
/** `key: { zh: …, en: … }` 一行寫法（值裡有逗號的要加引號，README 的 YAML 坑） */
const biLine = (text: string, key: string, indent = '') => {
  const m = text.match(new RegExp(`^${indent}${key}: \\{ zh: (?:"([^"]*)"|([^,}]*))(?:, en: (?:"([^"]*)"|([^}]*?)))? \\}`, 'm'));
  return m ? { zh: (m[1] ?? m[2]).trim(), ...(m[3] !== undefined || m[4] !== undefined ? { en: (m[3] ?? m[4]).trim() } : {}) } : undefined;
};
const works = readdirSync('src/content/work').filter((f) => f.endsWith('.md')).map((f) => {
  const fm = read(`src/content/work/${f}`).match(/^---\n([\s\S]*?)\n---/)![1];
  return { id: f.replace(/\.md$/, ''), title: biLine(fm, 'title')!, short: biLine(fm, 'short'), featured: Number(fm.match(/^featured: (\d+)/m)?.[1] ?? 0) };
});
const strataBlocks = read('src/data/strata.yaml').split(/^- id: /m).slice(1).map((b) => ({
  id: b.match(/^(\S+)/)![1],
  label: biLine(b, 'label', '  ')!,
  link: b.match(/^  link: (\S+)/m)?.[1],
  nameFrom: b.match(/^  nameFrom: (\S+)/m)?.[1],
}));

test('isTruncationOf：只刪字、不改字、不調順序；忽略空白與大小寫', () => {
  assert.ok(isTruncationOf('大巨蛋', '臺北大巨蛋與周邊房價'));
  assert.ok(isTruncationOf('KPMG 兼職實習', 'KPMG 不動產顧問兼職實習'));
  assert.ok(isTruncationOf('Taipei Dome', 'The Taipei Dome and nearby housing prices'));
  assert.ok(isTruncationOf('雨山祭', '雨山祭 2025 活動企劃'));
  assert.ok(isTruncationOf('相同', '相同'));
  assert.ok(!isTruncationOf('大巨蛋房價研究', '臺北大巨蛋與周邊房價'), '舊的地層名「大巨蛋房價研究」不是 title 的截短');
  assert.ok(!isTruncationOf('實習兼職', 'KPMG 兼職實習'), '調順序不行');
  assert.ok(!isTruncationOf('', 'x'));
});

test('真實內容：每件作品的資料夾短名（中、英）都是 title 的截短；title 還待補的不比', () => {
  for (const w of works) {
    if (!w.short) continue;
    for (const l of ['zh', 'en'] as const) {
      const t = w.title[l];
      const s = w.short[l];
      if (!t || !s || isPendingText(t) || isPendingText(s)) continue;
      assert.ok(isTruncationOf(s, t), `${w.id}：短名「${s}」不是 title「${t}」的截短（${l}）`);
    }
  }
  const canada = works.find((w) => w.id === 'curating-taiwan-canada')!;
  // 加拿大的 title 已補（D-C43）：短名「加拿大臺灣節／Canada TAIWANfest」是它的截短
  for (const l of ['zh', 'en'] as const) assert.ok(isTruncationOf(canada.short![l]!, canada.title[l]!), `加拿大短名不是 title 的截短（${l}）`);
});

test('真實內容：精選作品都有中文與英文的 title（待補的除外）、title 放得進上限', () => {
  for (const w of works.filter((x) => x.featured)) {
    if (!isPendingText(w.title.zh)) assert.ok(displayWidth(w.title.zh) <= L.title.zh, w.id);
    if (w.title.zh && !isPendingText(w.title.zh)) assert.ok(w.title.en && charCount(w.title.en) <= L.title.en, `${w.id} 缺英文 title 或超過上限`);
  }
});

test('地層層名：nameFrom: title 的層用作品 title；放不進上限（中 12 字寬／英 30 字元）用短名；title 待補用 label', () => {
  const dome = { title: { zh: '臺北大巨蛋與周邊房價', en: 'The Taipei Dome and nearby housing prices' }, short: { zh: '大巨蛋', en: 'Taipei Dome' } };
  const label = { zh: '舊層名', en: 'Old name' };
  assert.equal(layerName(label, dome, 'title', 'zh'), '臺北大巨蛋與周邊房價');
  assert.equal(layerName(label, dome, 'title', 'en'), 'Taipei Dome', '英文 title 41 字元放不進 30，用短名');
  assert.equal(layerName(label, { title: { zh: '待補：作品標題' }, short: { zh: '加拿大臺灣節' } }, 'title', 'zh'), '舊層名', 'title 待補：用 label，不用短名');
  assert.equal(layerName(label, dome, undefined, 'zh'), '舊層名', '沒有 nameFrom：一律用 label');
  assert.equal(layerName(label, undefined, 'title', 'en'), 'Old name');
  assert.equal(layerName({ zh: '待補' }, undefined, 'title', 'zh'), undefined);
});

test('真實內容：地層「大巨蛋房價研究」已改成作品 title；KPMG、大巨蛋、加拿大的層用 title（nameFrom）；雨山祭、104 的層名是 title 的截短', () => {
  const byId = (id: string) => strataBlocks.find((s) => s.id === id)!;
  const title = (slug: string) => works.find((w) => w.id === slug)!.title;
  assert.equal(byId('dome').nameFrom, 'title');
  assert.equal(byId('dome').label.zh, title('taipei-dome').zh, 'dome 的 label 是 title（備用）');
  assert.doesNotMatch(read('src/data/strata.yaml'), /大巨蛋房價研究/);
  assert.equal(byId('kpmg').nameFrom, 'title');
  assert.equal(byId('acsea').nameFrom, 'title');
  for (const id of ['yushan', 'job104']) {
    const s = byId(id);
    assert.equal(s.nameFrom, undefined);
    for (const l of ['zh', 'en'] as const) assert.ok(isTruncationOf(s.label[l]!, title(s.link!)[l]!), `${id} 層名（${l}）要是作品 title 的截短`);
  }
  // 層名放得進地層名稱的上限
  for (const s of strataBlocks) {
    assert.ok(displayWidth(s.label.zh) <= L.stratum.zh, s.id);
    if (s.label.en) assert.ok(charCount(s.label.en) <= L.stratum.en, s.id);
  }
});

test('建出來的地層：讀數與層名用 title；英文超長的 title 用短名', () => {
  const strata = [
    { id: 'dome', data: { order: 1, label: { zh: '舊', en: 'Old' }, nameFrom: 'title', type: 'research', highlight: true, link: { id: 'taipei-dome' } } },
    { id: 'kpmg', data: { order: 2, label: { zh: '舊 KPMG', en: 'Old KPMG' }, nameFrom: 'title', type: 'internship', highlight: false, link: { id: 'kpmg-advisory' } } },
  ];
  const roles = [{ id: 'd', data: { period: { start: '2025-04', end: '2025-10', verified: true }, stratum: { id: 'dome' } } }, { id: 'k', data: { period: { start: '2025-07', end: '2026-06', verified: true }, stratum: { id: 'kpmg' } } }];
  const names: Record<string, { title: { zh: string; en: string }; short: { zh: string; en: string } }> = {
    'taipei-dome': { title: { zh: '臺北大巨蛋與周邊房價', en: 'The Taipei Dome and nearby housing prices' }, short: { zh: '大巨蛋', en: 'Taipei Dome' } },
    'kpmg-advisory': { title: { zh: 'KPMG 不動產顧問兼職實習', en: 'KPMG real estate advisory part-time internship' }, short: { zh: 'KPMG 兼職實習', en: 'KPMG part-time intern' } },
  };
  const m = buildStrata(strata as never, roles as never, '2026-10', () => undefined, (slug) => names[slug]);
  assert.deepEqual(m.layers.map((l) => l.name), [{ zh: '臺北大巨蛋與周邊房價', en: 'Taipei Dome' }, { zh: 'KPMG 不動產顧問兼職實習', en: 'KPMG part-time intern' }]);
});

test('E-INT-38：資料夾短名不是 title 的截短、或沒有 nameFrom 的層名不是 title 的截短 → strict；title 待補不比', () => {
  const bi = (zh: string, en?: string) => ({ zh, ...(en ? { en } : {}) });
  const work = (short: ReturnType<typeof bi>, title = bi('臺北大巨蛋與周邊房價', 'The Taipei Dome and nearby housing prices')) => ({
    id: 'w', data: { kind: 'project', title, short, headline: bi('h', 'h'), dek: bi('d', 'd'), period: { start: '2025-01', end: '2025-12', verified: true }, context: 'research', lenses: ['place'], role: bi('r', 'r'), team: { size: 5, note: bi('n', 'n') }, tools: [], metrics: [], plate: { type: 'type-only' }, locations: [], draft: false, page: false },
  });
  const profile = { name: bi('名', 'Name'), claim: bi('主張', 'Claim'), status: { kind: 'seeking', availableFrom: '2027-09', seeking: bi('職位', 'Role') }, graduation: '2027-07', languages: bi('語言', 'Lang'), epigraph: bi('題詞', 'E'), reviewedAt: '2026-10-01', boreholeDefault: '2025-08', email: 'a@b.co', linkedin: 'https://l.in/x' };
  const study = { samplingRadius_m: 2500, sampling: bi('抽樣', 'Sampling'), periods: [], effects: [], reportedAs: 'hidden' };
  const run = (works: ReturnType<typeof work>[], strata: unknown[] = []) => collectIssues({ works, roles: [], strata, profile, study, uiPending: [], today: '2026-10-15' } as never).filter((i) => i.code === 'E-INT-38');
  assert.deepEqual(run([work(bi('大巨蛋', 'Taipei Dome'))]), []);
  const bad = run([work(bi('大巨蛋房價研究', 'Taipei Dome'))]);
  assert.equal(bad.length, 1);
  assert.equal(bad[0].severity, 'strict');
  assert.match(bad[0].where, /short\.zh/);
  assert.deepEqual(run([work(bi('加拿大臺灣節'), bi('待補：作品標題'))]), [], 'title 待補不比');
  const layer = (label: ReturnType<typeof bi>, nameFrom?: string) => ({ id: 'yushan', data: { order: 1, label, type: 'research', highlight: false, link: { id: 'w' }, ...(nameFrom ? { nameFrom } : {}) } });
  assert.equal(run([work(bi('大巨蛋', 'Taipei Dome'))], [layer(bi('大巨蛋房價研究', 'Dome study'))]).length, 2, '沒有 nameFrom 的層名不是 title 的截短（中英各一）');
  assert.deepEqual(run([work(bi('大巨蛋', 'Taipei Dome'))], [layer(bi('大巨蛋房價研究', 'Dome study'), 'title')]), [], 'nameFrom: title 的層名跟著 title，不比 label');
});

test('作品編號全站「No. 01」：選單／下一件／404（WorkNo）、讀數的（No. 02）、卡片與資料夾都是兩位數', () => {
  assert.match(read('src/components/WorkNo.astro'), /No\. \{String\(n\)\.padStart\(2, '0'\)\}/);
  assert.equal(ui.zh.experience.layerNo(2), '（No. 02）');
  assert.equal(ui.en.experience.layerNo(2), ' (No. 02)');
  assert.equal(ui.zh.case.no(1, 5), 'No. 01 / 05');
  // 元件裡沒有自己拼的一位數編號（No. {n}）
  for (const f of ['src/components/Masthead.astro', 'src/components/Cover.astro', 'src/components/WorkCard.astro', 'src/components/WorkFolders.astro', 'src/layouts/Case.astro', 'src/pages/404.astro']) {
    assert.doesNotMatch(read(f).replace(/\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g, ''), /No\. \{[a-z.!]*\w+\}(?!\))/, `${f} 的編號要兩位數`);
  }
});

test('選單、下一件、工具反查、同時進行以外的名字都走 displayTitle（一件作品一個名字）：元件沒有各自寫標題字串', () => {
  for (const f of ['src/components/Masthead.astro', 'src/components/Toolkit.astro', 'src/layouts/Case.astro', 'src/pages/404.astro', 'src/components/WorkCard.astro']) assert.match(read(f), /displayTitle/, f);
  // 舊的各自寫法：short／英文副標／地層另一個名字
  assert.doesNotMatch(read('src/components/WorkCard.astro'), /kicker|d\.title\.en/);
});
