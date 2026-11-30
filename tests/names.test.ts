// 一件作品一個名字（審查 IA#4，PM 決定）：每件作品一個 title，選單、下一件、工具反查都用它；資料夾短名只能是 title 的截短；作品編號全站「No. 01」。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { isTruncationOf, isPendingText } from '../src/lib/pending.ts';
import { collectIssues } from '../src/lib/integrity.ts';
import { ui } from '../src/i18n/ui.ts';
import { displayWidth, charCount } from '../src/lib/text.ts';
import { L } from '../src/lib/limits.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const unquote = (v: string) => v.replace(/^"(.*)"$/, '$1');
/** `key: { zh: …, en: … }` 一行寫法（值裡有逗號的要加引號，docs/handbook.md 的 YAML 坑） */
const biLine = (text: string, key: string, indent = '') => {
  const m = text.match(new RegExp(`^${indent}${key}: \\{ zh: (?:"([^"]*)"|([^,}]*))(?:, en: (?:"([^"]*)"|([^}]*?)))? \\}`, 'm'));
  return m ? { zh: (m[1] ?? m[2]).trim(), ...(m[3] !== undefined || m[4] !== undefined ? { en: (m[3] ?? m[4]).trim() } : {}) } : undefined;
};
const works = readdirSync('src/content/work').filter((f) => f.endsWith('.md')).map((f) => {
  const fm = read(`src/content/work/${f}`).match(/^---\n([\s\S]*?)\n---/)![1];
  return { id: f.replace(/\.md$/, ''), title: biLine(fm, 'title')!, short: biLine(fm, 'short'), featured: Number(fm.match(/^featured: (\d+)/m)?.[1] ?? 0) };
});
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

test('E-INT-38：資料夾短名不是 title 的截短 → strict；title 待補不比', () => {
  const bi = (zh: string, en?: string) => ({ zh, ...(en ? { en } : {}) });
  const work = (short: ReturnType<typeof bi>, title = bi('臺北大巨蛋與周邊房價', 'The Taipei Dome and nearby housing prices')) => ({
    id: 'w', data: { kind: 'project', title, short, headline: bi('h', 'h'), dek: bi('d', 'd'), period: { start: '2025-01', end: '2025-12', verified: true }, context: 'research', lenses: ['place'], role: bi('r', 'r'), team: { size: 5, note: bi('n', 'n') }, tools: [], metrics: [], plate: { type: 'type-only' }, locations: [], draft: false, page: false },
  });
  const profile = { name: bi('名', 'Name'), claim: bi('主張', 'Claim'), status: { kind: 'seeking', availableFrom: '2027-09', seeking: bi('職位', 'Role') }, graduation: '2027-07', languages: bi('語言', 'Lang'), greeting: bi('歡迎', 'Welcome'), reviewedAt: '2026-10-01', email: 'a@b.co', linkedin: 'https://l.in/x' };
  const study = { samplingRadius_m: 2500, sampling: bi('抽樣', 'Sampling'), periods: [], effects: [], reportedAs: 'hidden' };
  const run = (works: ReturnType<typeof work>[]) => collectIssues({ works, roles: [], profile, study, uiPending: [], today: '2026-10-15' } as never).filter((i) => i.code === 'E-INT-38');
  assert.deepEqual(run([work(bi('大巨蛋', 'Taipei Dome'))]), []);
  const bad = run([work(bi('大巨蛋房價研究', 'Taipei Dome'))]);
  assert.equal(bad.length, 1);
  assert.equal(bad[0].severity, 'strict');
  assert.match(bad[0].where, /short\.zh/);
  assert.deepEqual(run([work(bi('加拿大臺灣節'), bi('待補：作品標題'))]), [], 'title 待補不比');
});

test('作品編號全站「No. 01」：選單／下一件／404（WorkNo）、卡片與資料夾都是兩位數（經歷讀數 D-C89 起不寫編號）', () => {
  assert.match(read('src/components/WorkNo.astro'), /No\. \{String\(n\)\.padStart\(2, '0'\)\}/);
  assert.equal(ui.zh.case.no(1, 5), 'No. 01 / 05');
  // 元件裡沒有自己拼的一位數編號（No. {n}）
  for (const f of ['src/components/Masthead.astro', 'src/components/Cover.astro', 'src/components/WorkFolders.astro', 'src/layouts/Case.astro', 'src/pages/404.astro']) {
    assert.doesNotMatch(read(f).replace(/\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g, ''), /No\. \{[a-z.!]*\w+\}(?!\))/, `${f} 的編號要兩位數`);
  }
});

test('選單、下一件、同時進行以外的名字都走 displayTitle（一件作品一個名字）：元件沒有各自寫標題字串', () => {
  for (const f of ['src/components/Masthead.astro', 'src/layouts/Case.astro', 'src/components/WorkFolders.astro']) assert.match(read(f), /displayTitle/, f);
  assert.match(read('src/pages/404.astro'), /<WorkFolders \{locale\} \{groups\} \/>/);
  // 舊的各自寫法：short／英文副標／地層另一個名字
  assert.doesNotMatch(read('src/components/WorkFolders.astro'), /kicker|d\.title\.en/);
});
