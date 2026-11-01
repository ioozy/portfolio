// 待補欄位不上畫面（審查 HR#3，PM 決定）與其他作品的團隊標示（審查 IA#1）。
// 純函式（src/lib/pending.ts、team.ts、index-rows.ts）逐條試；build 後 scripts/check-head.ts 的 E-INT-36 在 tests/check-head.test.ts。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPendingText, pick, has, displayTitle, folderName, INTERNAL_WORDING, collectPending, pendingFor, sharedPending, fieldLabel } from '../src/lib/pending.ts';
import { indexRows } from '../src/lib/index-rows.ts';
import { teamMark, indexRole, teamText } from '../src/lib/team.ts';
import { ui } from '../src/i18n/ui.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const frontmatter = (id: string) => read(`src/content/work/${id}.md`).match(/^---\n([\s\S]*?)\n---/)![1];
const CTX_ZH = ui.zh.context;
const CTX_EN = ui.en.context;

/* ───────── 1：待補欄位整行不輸出 ───────── */
test('isPendingText／pick：待補、TODO、TBD、〔未查證〕、〔EN pending〕、空字串、缺都算沒有；pick 只回傳印得出來的字', () => {
  for (const s of ['待補：說明', '待補', 'TODO', 'TBD fill in', '協助複核〔未查證〕', '〔EN pending〕', '', '   ', undefined, null]) assert.ok(isPendingText(s as string), String(s));
  for (const s of ['協助複核與資料整理', 'Assisting with review', '約一成']) assert.ok(!isPendingText(s), s);
  assert.equal(pick({ zh: '待補：題詞' }, 'zh'), undefined);
  assert.equal(pick({ zh: '有中文' }, 'en'), undefined, '英文沒寫＝沒有，不退回中文');
  assert.equal(pick({ zh: '有中文', en: 'Has English' }, 'en'), 'Has English');
  assert.equal(pick({ zh: '有中文', en: '〔EN pending〕' }, 'en'), undefined);
  assert.equal(pick(undefined, 'zh'), undefined);
  assert.ok(has({ zh: 'x' }, 'zh') && !has({ zh: 'x' }, 'en'));
});

test('displayTitle：title → 短名 → 角色 → 類型；標題待補時先用資料夾短名（D-R29），再沒有才用角色，不印待補', () => {
  const canada = { title: { zh: '待補：作品標題' }, role: { zh: '策展見習：獨立策展兩檔中的一檔', en: 'Curatorial intern: sole curator of one of two exhibitions' }, context: 'internship' };
  assert.equal(displayTitle(canada, 'zh', CTX_ZH), '策展見習：獨立策展兩檔中的一檔', '沒有短名時用角色');
  assert.equal(displayTitle(canada, 'en', CTX_EN), 'Curatorial intern: sole curator of one of two exhibitions');
  const withShort = { ...canada, short: { zh: '加拿大臺灣節', en: 'Canada TAIWANfest' } };
  assert.equal(displayTitle(withShort, 'zh', CTX_ZH), '加拿大臺灣節', '有短名時先用短名（資料夾、卡片、案例頁同一個名字）');
  assert.equal(displayTitle(withShort, 'en', CTX_EN), 'Canada TAIWANfest');
  assert.equal(displayTitle({ ...withShort, title: { zh: '正式標題' } }, 'zh', CTX_ZH), '正式標題', 'title 補上之後用 title');
  // 連角色都沒有：用類型
  assert.equal(displayTitle({ ...canada, role: { zh: '待補：角色' } }, 'zh', CTX_ZH), '實習');
  assert.equal(displayTitle({ title: { zh: 'x' }, role: { zh: 'y' }, context: 'research' }, 'zh', CTX_ZH), 'x');
  // 連類型都沒有：回傳 undefined＝卡片不輸出（呼叫端過濾；dev 頁列出）
  assert.equal(displayTitle({ title: { zh: '待補' }, role: { zh: '待補' } }, 'zh', CTX_ZH), undefined);
  for (const l of ['zh', 'en'] as const) for (const v of [displayTitle(canada, l, l === 'zh' ? CTX_ZH : CTX_EN)!]) assert.doesNotMatch(v, INTERNAL_WORDING);
});

test('folderName：短名 → 顯示標題；英文頁沒有英文短名時不退回中文', () => {
  const w = { short: { zh: '加拿大臺灣節', en: 'Canada TAIWANfest' }, title: { zh: '待補：作品標題' }, role: { zh: '策展見習', en: 'Curatorial intern' }, context: 'internship' };
  assert.equal(folderName(w, 'zh', CTX_ZH), '加拿大臺灣節');
  assert.equal(folderName({ ...w, short: { zh: '加拿大臺灣節' } }, 'en', CTX_EN), 'Curatorial intern');
});

test('內部字樣（E-INT-36）：待補、未查證、委託人、EN pending、spec、TODO／TBD；「aspect」「specific」不誤中', () => {
  for (const s of ['待補：說明', '〔未查證〕', '寫法待委託人確認，spec 8.3', '〔EN pending〕', 'EN pending', 'TODO', 'TBD', '依 Spec 寫']) assert.ok(INTERNAL_WORDING.test(s), s);
  for (const s of ['aspect ratio', 'specific', 'preserveAspectRatio', '2025.07–2026.06', 'photo pending · to be added', '協助正職同事']) assert.ok(!INTERNAL_WORDING.test(s), s);
});

/* ───────── dev 頁：每頁還缺哪些欄位 ───────── */
const bi = (zh: string, en?: string) => ({ zh, ...(en !== undefined ? { en } : {}) });
const input = () => ({
  works: [
    { id: 'a', data: { featured: 1, page: true, title: bi('標題', 'Title'), headline: bi('待補：發現句'), dek: bi('導言', 'Intro'), role: bi('角色', 'Role'), team: { note: bi('團隊') }, case: { myPart: [bi('動作甲', 'Act A'), bi('待補：動作 2')], approach: bi('待補：方法') }, lenses: ['place'], kind: 'project' } },
    { id: 'idx', data: { page: false, title: bi('其他', 'Other'), role: bi('角色'), dek: bi('待補：導言') } },
  ],
  profile: { claim: bi('主張', 'Claim'), greeting: bi('待補：歡迎詞') },
  roles: [
    { id: 'r1', data: { stratum: { id: 'campus' }, org: bi('社團', 'Club'), title: bi('待補：角色') } },
    { id: 'r2', data: { stratum: { id: 'kpmg' }, org: bi('單位'), title: bi('職稱'), segment: bi('段') } },
  ],
  layers: [{ id: 'dome', name: { zh: '大巨蛋' } }],
  tools: [{ id: 'excel', data: { name: bi('Excel') } }],
  study: { periods: [{ id: 'plan', label: bi('計畫期', 'Planning'), note: bi('待補：註腳') }], effects: [{ period: 'plan', approx: bi('低約一成') }] },
  uiPending: ['tools.groups.marketing'],
});

test('collectPending：中文待補與英文缺漏各列一筆；欄位對應到首頁與案例頁；不顯示的欄位（roles 的非社團欄位、其他作品的導言）不列', () => {
  const items = collectPending(input() as never);
  const at = (path: string, locale: 'zh' | 'en') => items.filter((i) => i.path === path && i.locale === locale);
  // 發現句：中文待補，首頁卡片與案例頁都受影響；英文因為中文還沒有，不另列
  assert.equal(at('headline', 'zh')[0].kind, 'pending');
  assert.deepEqual(at('headline', 'zh')[0].pages.sort(), ['home', 'work/a']);
  assert.equal(at('headline', 'en').length, 0);
  // 英文缺：團隊（有中文、沒有 en）
  const team = at('team.note', 'en')[0];
  assert.equal(team.kind, 'missing');
  assert.equal(team.text, '團隊', '現有中文放在表裡，讓委託人知道要補哪一句');
  // 案例頁專屬欄位只列案例頁；導言只在案例頁（研究模板）與 meta
  assert.deepEqual(at('case.approach', 'zh')[0].pages, ['work/a']);
  assert.deepEqual(at('case.myPart[1]', 'zh')[0].pages, ['work/a']);
  assert.equal(at('case.myPart[0]', 'en').length, 0, '兩個語言都有的不列');
  // 其他作品（沒有 featured、沒有案例頁）：只有標題、角色、成果、期間在首頁；導言待補不列
  assert.equal(items.filter((i) => i.source.endsWith('idx.md') && i.path === 'dek').length, 0);
  assert.deepEqual(at('role', 'en').filter((i) => i.source.endsWith('idx.md'))[0].pages, ['home']);
  // 首頁資料：歡迎詞、社團角色；roles 只有社團、交換與 segment 才顯示
  assert.equal(at('greeting', 'zh').length, 1);
  assert.ok(items.some((i) => i.source.endsWith('roles.yaml') && i.path === 'r1.title' && i.locale === 'zh'));
  assert.ok(!items.some((i) => i.path === 'r2.org' || i.path === 'r2.title'), 'KPMG 的 roles 欄位不在畫面上');
  assert.ok(items.some((i) => i.path === 'r2.segment' && i.locale === 'en'));
  // 地層層名英文缺、大巨蛋圖 2 的註腳待補、介面字串
  assert.ok(items.some((i) => i.path === 'dome.label' && i.locale === 'en'));
  assert.ok(items.some((i) => i.path === 'periods.plan.note' && i.pages[0] === 'work/taipei-dome'));
  assert.ok(items.some((i) => i.path === 'periods.plan.label' && i.locale === 'zh') === false);
});

test('pendingFor／sharedPending：一頁一種語言的清單；全站共用的介面字串另列一次，不重複出現在每一頁', () => {
  const items = collectPending(input() as never);
  assert.ok(pendingFor(items, 'work/a', 'zh').some((i) => i.path === 'headline'));
  assert.ok(!pendingFor(items, 'work/a', 'en').some((i) => i.path === 'headline'));
  assert.ok(pendingFor(items, 'work/a', 'zh').every((i) => !i.pages.includes('*')));
  assert.deepEqual(sharedPending(items).map((i) => i.path), ['en.tools.groups.marketing']);
  assert.equal(fieldLabel(at0(items, 'case.approach')), '方法（case.approach）');
  assert.equal(fieldLabel(at0(items, 'headline')), '發現大標（headline）');
});
const at0 = (items: ReturnType<typeof collectPending>, path: string) => items.find((i) => i.path === path)!;

test('dev 頁（/dev/pending）：只在 dev 輸出、noindex、讀 collectPending；production 不輸出（E-DEV-01 擋 dist/dev）', () => {
  const page = read('src/pages/dev/[page].astro');
  assert.match(page, /\{ params: \{ page: 'pending' \} \}/);
  assert.match(page, /const show = import\.meta\.env\.DEV \|\| process\.env\.SHOW_DEV_PAGES === '1';/);
  assert.match(page, /collectPending\(/);
  assert.match(page, /<Base [^>]*\bnoindex\b/);
  assert.match(read('scripts/check-head.ts'), /E-DEV-01/);
});

/* ───────── 4：嘉義列的團隊標示 ───────── */
const chiayi = (over: Record<string, unknown> = {}) => ({
  id: 'chiayi-land-use',
  data: {
    kind: 'project' as const, title: bi('嘉義朴子、民雄土地使用管制分析', 'Land-use control analysis in Puzi and Minxiong, Chiayi'), role: bi('主責實價登錄章節', 'led the actual-price registration chapter'),
    team: {}, period: { start: '2024-01', verified: false }, ...over,
  },
});

test('其他作品：團隊作品的角色格寫「團隊作品：主責實價登錄章節」（英 “Team project: led the …”）；年份未查證不印年份、不印〔未查證〕', () => {
  const x = { teamTagShort: ui.zh.work.teamTagShort, team: ui.zh.meta.team };
  const [zh] = indexRows([chiayi()], 'zh', x);
  assert.equal(zh.role, '團隊作品：主責實價登錄章節');
  assert.equal(zh.year, '');
  const [en] = indexRows([chiayi()], 'en', { teamTagShort: ui.en.work.teamTagShort, team: ui.en.meta.team });
  assert.equal(en.role, 'Team project: led the actual-price registration chapter');
  for (const r of [zh, en]) assert.doesNotMatch(`${r.year}${r.role}${r.title}`, INTERNAL_WORDING);
  // 查證之後印年份
  assert.equal(indexRows([chiayi({ period: { start: '2024-01', verified: true } })], 'zh', x)[0].year, '2024');
  // 個人作品（team.size: 1）與專業工作不標團隊
  assert.equal(indexRows([chiayi({ team: { size: 1 } })], 'zh', x)[0].role, '主責實價登錄章節');
  assert.equal(indexRows([chiayi({ kind: 'professional' })], 'zh', x)[0].role, '主責實價登錄章節');
  // 沒有標題的作品整列不輸出；角色待補就沒有角色格的字
  assert.deepEqual(indexRows([chiayi({ title: bi('待補：標題') })], 'zh', x), []);
  assert.equal(indexRows([chiayi({ role: bi('待補：角色') })], 'zh', x)[0].role, undefined);
  assert.equal(indexRole({ kind: 'project', team: { size: 3 } }, '角色', 'zh', '團隊作品'), '團隊作品：角色');
});

test('其他作品的成果：團隊成果緊貼「（團隊）」；未查證的成果不印', () => {
  const x = { teamTagShort: '團隊作品', team: '團隊' };
  const o = { text: bi('成果一', 'Result'), scope: 'team' as const, verified: true };
  assert.equal(indexRows([chiayi({ outcome: o })], 'zh', x)[0].outcome, '成果一（團隊）');
  assert.equal(indexRows([chiayi({ outcome: { ...o, scope: 'mine' } })], 'zh', x)[0].outcome, '成果一');
  assert.equal(indexRows([chiayi({ outcome: { ...o, verified: false } })], 'zh', x)[0].outcome, undefined);
  assert.equal(teamMark('zh', '團隊'), '（團隊）');
  assert.equal(teamMark('en', 'Team'), ' (team)');
});

test('嘉義作品檔：團隊作品（沒有 team.size: 1）、期間委託人已確認、英文有標題與角色；工具反查那一條的動作也標（團隊）（src/lib/graph.ts）', () => {
  const f = frontmatter('chiayi-land-use');
  assert.doesNotMatch(f, /size: 1\b/);
  assert.match(f, /^period: \{ start: 2024-09, end: 2025-01, verified: true \}/m); // 委託人 2026-11-02 確認（D-C64）
  assert.match(f, /^role: \{ zh: 與組員共同負責實價登錄資料分析, en: analyzed actual-price registration data with teammates \}/m); // D-C64
  const graph = read('src/lib/graph.ts');
  assert.match(graph, /isTeamWork\(w\.data\) \? \{ zh: role\.zh \+ teamMark\('zh', ui\.zh\.meta\.team\), en: role\.en \? role\.en \+ teamMark\('en', ui\.en\.meta\.team\) : undefined \} : role/);
  assert.match(graph, /else for \(const ref of w\.data\.tools\) usesByTool\.get\(ref\.id\)\?\.push\(\{ work: w, action: roleAction \}\)/);
  // 畫面：首頁的其他作品列與工具反查都由這兩個函式輸出（元件沒有自己拼字串）
  assert.match(read('src/components/IndexTable.astro'), /indexRows\(works, locale/);
});

test('KPMG 團隊列：「協助正職同事（人數不公開）」，不加團隊作品印章（審查 IA#8）', () => {
  const k = frontmatter('kpmg-advisory');
  assert.match(k, /^kind: professional/m);
  assert.match(k, /note: \{ zh: 協助正職同事, en: Assisting full-time colleagues \}/);
  assert.equal(teamText({ size: 'withheld', note: bi('協助正職同事', 'Assisting full-time colleagues') }, 'zh', ui.zh.meta.teamWithheld), '協助正職同事（人數不公開）');
  assert.equal(teamText({ size: 'withheld', note: bi('協助正職同事', 'Assisting full-time colleagues') }, 'en', ui.en.meta.teamWithheld), 'Assisting full-time colleagues (size not public)');
  assert.match(read('src/lib/team.ts'), /w\.kind === 'project' && w\.team\.size !== 1/, 'KPMG 是專業工作，isTeamWork 不標');
});
