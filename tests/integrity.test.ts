// build 時的誠信檢查（src/lib/integrity.ts）：用捏造的最小輸入逐條試，確認會擋下錯的、放過對的。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectIssues, assertIntegrity, isDomeWork, type Issue } from '../src/lib/integrity.ts';
import { suspectCaps } from '../src/lib/proper-nouns.ts';
import { ui } from '../src/i18n/ui.ts';

const bi = (zh: string, en?: string) => ({ zh, ...(en ? { en } : {}) });
const period = { start: '2025-01', end: '2025-12', verified: true };

/** 一件最小的作品；overrides 覆寫欄位 */
const work = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  data: {
    kind: 'project', title: bi('標題', 'Title'), headline: bi('發現', 'Finding'), dek: bi('導言', 'Intro'), period, context: 'research', lenses: ['place'],
    role: bi('角色', 'Role'), team: { size: 5, note: bi('5 人', '5 people') }, tools: [], metrics: [], plate: { type: 'type-only' }, locations: [], draft: false,
    featured: undefined, page: false, ...overrides,
  },
});
const profile = {
  name: bi('名', 'Name'), claim: bi('主張', 'Claim'), status: { kind: 'seeking', availableFrom: '2027-09', seeking: bi('職位', 'Role') }, graduation: '2027-07',
  languages: bi('語言', 'Lang'), epigraph: bi('題詞', 'Epigraph'), reviewedAt: '2026-10-01', boreholeDefault: '2025-08', email: 'a@b.co', linkedin: 'https://l.in/x',
  resume: { zh: '/files/chu-yun-chen-resume-zh.pdf', en: '/files/chu-yun-chen-resume-en.pdf', updated: '2026-10-01' }, showColophon: false,
};
const study = { samplingRadius_m: 2500, sampling: bi('抽樣', 'Sampling'), periods: [], effects: [], reportedAs: 'percent' };
const run = (works: ReturnType<typeof work>[], extra: Record<string, unknown> = {}): Issue[] =>
  collectIssues({ works, roles: [], strata: [], profile, study, uiPending: [], today: '2026-10-15', ...extra } as never);
const codes = (issues: Issue[], code: string) => issues.filter((i) => i.code === code);

/* ───────── A1：因果用語（大巨蛋的文字） ───────── */
test('E-INT-23：大巨蛋作品的文字出現因果用語 → always；完整引用不掃；非大巨蛋的作品不掃', () => {
  const dome = (headline: ReturnType<typeof bi>, citation?: { text: string }) =>
    work('dome', { plate: { type: 'dome-dots' }, headline, case: { template: 'research', figures: ['dome-dots'], myPart: [], question: bi('圖 1 表 1'), approach: bi('方法'), decisions: [bi('決策')], findings: [bi('發現')], limitation: bi('限制'), next: bi('下一步'), footnotes: [], ...(citation ? { citation } : {}) } });
  assert.equal(isDomeWork(dome(bi('x')).data as never), true);
  const bad = codes(run([dome(bi('停工造成價格下跌', 'The halt caused prices to fall'))]), 'E-INT-23');
  assert.ok(bad.length >= 2, '中英各一條');
  assert.ok(bad.every((i) => i.severity === 'always'));
  assert.equal(codes(run([dome(bi('停工期成交價比復工後低約一成', 'Construction-halt prices ran about 10% below post-restart levels'))]), 'E-INT-23').length, 0);
  // 完整引用：論文題名照原樣，不掃
  assert.equal(codes(run([dome(bi('低約一成'), { text: '陳竹筠等（2025）。停工對房價的衝擊。土地問題研究季刊。' })]), 'E-INT-23').length, 0);
  // 非大巨蛋：104 的貼文標題可以寫「造成」之外的詞，不在 A1 的範圍
  assert.equal(codes(run([work('other', { headline: bi('造成討論') })]), 'E-INT-23').length, 0);
  // always：預覽版也擋
  assert.throws(() => assertIntegrity(bad, false), /E-INT-23/);
});

test('E-INT-23：study.yaml（期別名稱、抽樣說明）也掃', () => {
  const issues = run([], { study: { ...study, sampling: bi('停工造成的價差') } });
  assert.equal(codes(issues, 'E-INT-23').length, 1);
});

/* ───────── 作者用語 ───────── */
test('E-INT-11：第一位作者、首位作者、主要作者、1st author、primary author 都在任何模式擋下', () => {
  for (const s of ['期刊論文第一位作者', '首位作者', '主要作者', '1st author of the paper', 'primary author']) {
    const issues = codes(run([work('w', { role: bi(s, s) })]), 'E-INT-11');
    assert.ok(issues.length >= 1 && issues.every((i) => i.severity === 'always'), s);
  }
  assert.equal(codes(run([work('w', { role: bi('共同作者', 'Co-author') })]), 'E-INT-11').length, 0);
});

test('E-INT-11（F-6）：第二作者、第三作者、通訊作者、second／third／senior／corresponding author 都在任何模式擋下', () => {
  for (const s of ['第二作者', '第三作者', '通訊作者', 'second author', 'third author', 'senior author', 'corresponding author']) {
    const issues = codes(run([work('w', { role: bi(s, s) })]), 'E-INT-11');
    assert.ok(issues.length >= 1 && issues.every((i) => i.severity === 'always'), s);
  }
});

/* ───────── F-5：英文用詞（大巨蛋的英文文字） ───────── */
test('E-INT-26：大巨蛋的英文文字寫 transaction／trade／deal → strict；連字號只用在修飾名詞；名稱本身不掃；非大巨蛋的作品不掃', () => {
  const dome = (over: Record<string, unknown>) => work('dome', { plate: { type: 'dome-dots' }, ...over });
  const bad = codes(run([dome({ headline: bi('停工期成交價', 'Prices of 63 transactions were lower') })]), 'E-INT-26');
  assert.equal(bad.length, 1);
  assert.equal(bad[0].severity, 'strict');
  assert.match(bad[0].message, /sales/);
  assert.equal(codes(run([dome({ headline: bi('停工期成交價', 'Construction-halt prices ran about 10% below post-restart levels') })]), 'E-INT-26').length, 0);
  const hyph = codes(run([dome({ headline: bi('停工期成交價', 'Prices were lower during construction-halt.') })]), 'E-INT-26');
  assert.equal(hyph.length, 1);
  assert.match(hyph[0].message, /連字號/);
  // 期別名稱（study.yaml 的 label.en）是名稱，不掃連字號
  assert.equal(codes(run([], { study: { ...study, periods: [{ id: 'operate', label: bi('復工至營運期', 'Post-restart') }] } }), 'E-INT-26').length, 0);
  // study.yaml 的英文文字也掃
  assert.equal(codes(run([], { study: { ...study, sampling: bi('抽樣', 'Sampled transactions') } }), 'E-INT-26').length, 1);
  // 非大巨蛋的作品不掃（KPMG 的英文可以寫 real estate transactions 之類的工作類型）
  assert.equal(codes(run([work('other', { headline: bi('x', 'Valuation of transactions') })]), 'E-INT-26').length, 0);
  assert.throws(() => assertIntegrity(bad, true), /E-INT-26/);
});

test('E-INT-26：介面字串（英文）的大巨蛋區也掃：目前的字串沒有違規；把 by sample date 改成 by transaction date 就被擋下', () => {
  assert.deepEqual(codes(run([]), 'E-INT-26'), []);
  const d = ui.en.dome as { byDate: string };
  const saved = d.byDate;
  try {
    d.byDate = 'by transaction date';
    const bad = codes(run([]), 'E-INT-26');
    assert.equal(bad.length, 1);
    assert.match(bad[0].where, /ui\.en\.dome\.byDate/);
  } finally {
    d.byDate = saved;
  }
});

/* ───────── Q-15：角色摘要必須是 role 的開頭 ───────── */
test('E-INT-20：比對前先統一全形／半形冒號與空白', () => {
  const w = (summary: ReturnType<typeof bi>) => work('w', { role: bi('共同作者：實價登錄清理', 'Co-author: data cleaning'), case: { template: 'research', roleSummary: summary, figures: [], myPart: [] } });
  assert.equal(codes(run([w(bi('共同作者:', 'Co-author：'))]), 'E-INT-20').length, 0, '冒號寫法不同要通過');
  assert.equal(codes(run([w(bi('共同作者 ：', 'Co-author'))]), 'E-INT-20').length, 0);
  const bad = codes(run([w(bi('期刊論文共同作者', 'Journal co-author'))]), 'E-INT-20');
  assert.equal(bad.length, 2, '不是開頭：中英各一條');
});

/* ───────── D-T16：公開數字要查證 ───────── */
test('E-INT-22：卡片數據、Index 成果、雨山祭計數、實務成果沒查證 → strict（預覽警告、正式版擋下）', () => {
  const w = work('w', {
    metrics: [{ value: '180', label: bi('交易樣本'), scope: 'team', verified: false }],
    outcome: { text: bi('成果'), scope: 'team', verified: false },
    stakeholders: [{ type: 'stall', count: 74, scope: 'team', verified: false }, { type: 'crew', count: 9, scope: 'mine', verified: true, source: 'x' }],
    case: { template: 'practice', myPart: [], situation: bi('s'), outcomes: [{ text: bi('o'), basis: bi('b'), scope: 'team', verified: false }] },
  });
  const issues = codes(run([w]), 'E-INT-22');
  assert.equal(issues.length, 4);
  assert.ok(issues.every((i) => i.severity === 'strict'));
  assert.doesNotThrow(() => assertIntegrity(issues, false), '預覽版只警告');
  assert.throws(() => assertIntegrity(issues, true), /E-INT-22/, '正式版擋下');
  // 查證後（verified: true）就不再報
  const ok = work('w', { metrics: [{ value: '180', label: bi('交易樣本'), scope: 'team', verified: true, source: 's' }] });
  assert.equal(codes(run([ok]), 'E-INT-22').length, 0);
});

/* ───────── D-T17、Q-10：加上自動補的字之後的版位 ───────── */
test('E-INT-21：（人數不公開）與（團隊）加進去之後超過版位 → strict', () => {
  const longNote = work('w', { kind: 'professional', team: { size: 'withheld', note: bi('顧問團隊中負責資料整理與簡報的成員', 'Member of the advisory team') } });
  assert.ok(codes(run([longNote]), 'E-INT-21').some((i) => i.where.includes('team.note.zh')), '14 字寬加上「（人數不公開）」7 字＞20');
  const shortNote = work('w', { kind: 'professional', team: { size: 'withheld', note: bi('顧問團隊成員', 'Advisory team member') } });
  assert.equal(codes(run([shortNote]), 'E-INT-21').length, 0);
  const metric = work('w', { metrics: [{ value: '180', label: bi('實價登錄樣本'), scope: 'team', verified: true, source: 's' }] });
  assert.equal(codes(run([metric]), 'E-INT-21').length, 1, '「實價登錄樣本（團隊）」10 字寬＞8');
  const fixed = work('w', { metrics: [{ value: '180', label: bi('交易樣本'), scope: 'team', verified: true, source: 's' }] });
  assert.equal(codes(run([fixed]), 'E-INT-21').length, 0, '「交易樣本（團隊）」＝8（AD Q-10 的例子）');
});

/* ───────── R-07、sentence case ───────── */
test('E-INT-25：英文欄位用「2025.07」寫期間 → strict；完整日期 2026.10.15 不擋', () => {
  assert.equal(codes(run([work('w', { role: bi('角色', 'Intern 2025.07–2026.06') })]), 'E-INT-25').length, 1);
  assert.equal(codes(run([work('w', { role: bi('角色', 'Intern Jul 2025–Jun 2026') })]), 'E-INT-25').length, 0);
  assert.equal(codes(run([work('w', { role: bi('角色 2025.07', 'Updated 2026.10.15') })]), 'E-INT-25').length, 0);
});

test('E-INT-24：英文標題中段的大寫詞（不在專有名詞清單）→ 警告', () => {
  assert.deepEqual(suspectCaps('The Taipei Dome and Nearby Housing Prices'), ['Nearby', 'Housing', 'Prices']);
  assert.deepEqual(suspectCaps('The Taipei Dome and nearby housing prices'), []);
  const warn = codes(run([work('w', { title: bi('標題', 'The Taipei Dome and Nearby Housing Prices') })]), 'E-INT-24');
  assert.equal(warn.length, 1);
  assert.equal(warn[0].severity, 'warn');
  assert.equal(codes(run([work('w', { title: bi('標題', 'The Taipei Dome and nearby housing prices') })]), 'E-INT-24').length, 0);
});

/* ───────── E-INT-19：類型一致 ───────── */
test('E-INT-19：作品、經歷、地層的類型不一致 → strict（D-C07 這種更正要三個檔一起改）', () => {
  const roles = [{ id: 'acsea', data: { org: bi('o'), title: bi('t'), type: 'internship', period, stratum: { id: 'acsea' } } }];
  const strata = [{ id: 'acsea', data: { order: 1, label: bi('l'), type: 'extracurricular', highlight: false } }];
  const w = work('canada', { context: 'internship', belongsTo: { id: 'acsea' } });
  const issues = codes(run([w], { roles, strata }), 'E-INT-19');
  assert.equal(issues.length, 1, '只有地層類型不一致');
  assert.match(issues[0].where, /strata\.yaml/);
});
