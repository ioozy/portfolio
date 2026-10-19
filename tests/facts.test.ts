// 委託人 2026-10-16 補的事實 → 內容檔、地層資料與檢查（讀真實的 src/content、src/data，不另外抄一份）。
//   1. 雨山祭第一屆：活動組員 2023.02–2023.09
//   2. 雨山祭第二屆：活動組長 2024.06–2025.06；和另一位組長共同擔任活動組所有活動的 PM 與企劃
//   3. 攤位 74、店家 29：她帶的活動組一起完成的團隊成果；出處還沒提供，也不知道 29 家有沒有算在 74 攤裡 → 維持未查證，正式版照 D-T16 擋下
//   4. KPMG：她是協助的實習生（「協助」已確認）→ 拿掉〔未查證〕
// 地層升遷分段的畫法與版面（桌面兩段、手機兩行）在 tests/strata.test.ts、scripts/check-head.ts（E-STRATA-02）、scripts/stress-check.mjs。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildStrata, segmentOf, windowOf, stateAt, indexIn, segLabelFits } from '../src/lib/strata.ts';
import { collectIssues, assertIntegrity, type Issue } from '../src/lib/integrity.ts';
import { displayWidth, normalizeLead } from '../src/lib/text.ts';
import { countRows } from '../src/lib/plate.ts';
import { L } from '../src/lib/limits.ts';
import { ui } from '../src/i18n/ui.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const PLACEHOLDER = /待補|TODO|TBD|\*|〔未查證〕/;

/* ───────── 小工具：只讀這幾個檔用到的一行寫法（`key: { zh: …, en: … }`），不引入 YAML 套件 ───────── */
const parseBi = (s: string) => {
  const m = s.match(/^zh: (.*?)(?:, en: (.*))?$/)!;
  return { zh: m[1], ...(m[2] ? { en: m[2] } : {}) };
};
const flow = (text: string, key: string, indent = '') => text.match(new RegExp(`^${indent}${key}: \\{ (.*?) \\}(?: #.*)?$`, 'm'))?.[1];
const field = (text: string, key: string) => {
  const v = flow(text, key);
  return v ? parseBi(v) : undefined;
};
const parsePeriod = (s: string) => ({ start: s.match(/start: ([\d-]+)/)![1], end: s.match(/end: ([\w-]+)/)![1], verified: /verified: true/.test(s) });
const yamlBlocks = (f: string) => read(f).split(/^- id: /m).slice(1).map((b) => ({ id: b.match(/^(\S+)/)![1], text: b }));
const frontmatter = (id: string) => read(`src/content/work/${id}.md`).match(/^---\n([\s\S]*?)\n---/)![1];

const indented = (text: string, key: string) => {
  const v = flow(text, key, '  ');
  return v ? parseBi(v) : undefined;
};
const roleRows = yamlBlocks('src/data/roles.yaml').map((b) => ({
  id: b.id,
  data: {
    period: parsePeriod(b.text.match(/^  period: \{ (.*?) \}/m)![1]),
    stratum: b.text.match(/^  stratum: (\S+)/m) ? { id: b.text.match(/^  stratum: (\S+)/m)![1] } : undefined,
    type: b.text.match(/^  type: (\S+)/m)![1],
    segment: indented(b.text, 'segment'),
    title: indented(b.text, 'title'),
  },
}));
const strataRows = yamlBlocks('src/data/strata.yaml').map((b) => ({
  id: b.id,
  data: {
    order: Number(b.text.match(/^  order: (\d+)/m)![1]),
    label: indented(b.text, 'label')!,
    type: b.text.match(/^  type: (\S+)/m)![1],
    highlight: /^  highlight: true/m.test(b.text),
    link: b.text.match(/^  link: (\S+)/m) ? { id: b.text.match(/^  link: (\S+)/m)![1] } : undefined,
  },
}));
const model = (asOf = '2026-10') => buildStrata(strataRows as never, roleRows as never, asOf, (slug) => ({ 'curating-taiwan-canada': 5, 'kpmg-advisory': 2, 'taipei-dome': 1, 'yushan-2025': 3 })[slug]);

/* ───────── 1、2：雨山祭的角色與期間 ───────── */
test('雨山祭作品檔：期間 2024.06–2025.06 已查證；角色是活動組長，並寫出「與另一位組長共同擔任活動組 PM 與企劃」', () => {
  const y = frontmatter('yushan-2025');
  assert.match(y, /^period: \{ start: 2024-06, end: 2025-06, verified: true \}/m);
  const role = field(y, 'role')!.zh;
  assert.ok(role.startsWith('活動組長'), `角色要以「活動組長」開頭：${role}`);
  assert.ok(role.includes('與另一位組長共同擔任活動組 PM 與企劃'), `角色要寫出共同擔任 PM 與企劃：${role}`);
  assert.doesNotMatch(role, /待補|〔未查證〕/);
  assert.ok(displayWidth(role) <= L.role.zh, `角色 ${displayWidth(role)} 字寬，上限 ${L.role.zh}`);
  assert.match(y, /^  role: \{ zh: 雨山祭活動組長 \}/m, '封面導讀的角色欄也是活動組長');
  assert.match(y, /^belongsTo: yushan-lead$/m, '所屬經歷是第二屆活動組長（E-INT-19 會比對類型）');
});

test('雨山祭的角色與「我做的部分」同詞（E-INT-20 的規則：role 含每個非待補的動作；程式只對研究頁比，實務頁由這個測試比）', () => {
  const y = frontmatter('yushan-2025');
  const role = normalizeLead(field(y, 'role')!.zh);
  const parts = [...y.match(/^  myPart: \[(.*)\]/m)![1].matchAll(/\{ zh: (.*?) \}/g)].map((m) => m[1]);
  assert.equal(parts.length, 3);
  const written = parts.filter((p) => !PLACEHOLDER.test(p));
  assert.ok(written.length >= 1, '委託人給的事實（共同擔任活動組 PM 與企劃）要寫進我做的部分');
  for (const a of written) {
    assert.ok(role.includes(normalizeLead(a)), `角色裡找不到「我做的部分」的動作：${a}`);
    assert.ok(displayWidth(a) <= L.myPart.zh, `動作 ${displayWidth(a)} 字寬，上限 ${L.myPart.zh}`);
  }
  assert.ok(written.includes('與另一位組長共同擔任活動組 PM 與企劃'));
});

test('雨山祭的團隊欄寫活動組（不是全雨山祭）；團隊人數還不知道，不編造', () => {
  const y = frontmatter('yushan-2025');
  const team = y.match(/^team: \{ note: \{ zh: (.*?) \} \}/m)![1];
  assert.ok(team.includes('活動組'), team);
  assert.ok(displayWidth(team) <= L.team.zh);
  assert.doesNotMatch(y, /^team: \{[^}]*size:/m, '委託人沒有給人數：不寫 team.size（正式版由 E-INT-04 擋下）');
});

/* ───────── 3：攤位 74、店家 29 ───────── */
const stakeholders = [...frontmatter('yushan-2025').matchAll(/^  - \{ (type: \w+, count: \d+, scope: \w+, verified: \w+(?:, source: [^}]*)?) \}/gm)].map((m) => ({
  type: m[1].match(/type: (\w+)/)![1],
  count: Number(m[1].match(/count: (\d+)/)![1]),
  scope: m[1].match(/scope: (\w+)/)![1] as 'mine' | 'team',
  verified: /verified: true/.test(m[1]),
  source: m[1].match(/source: (.*)$/)?.[1],
}));

test('攤位 74、店家 29：scope 是團隊（活動組）；出處仍缺，所以維持未查證、不寫 source（拿到出處才改 true）', () => {
  const stall = stakeholders.find((s) => s.type === 'stall')!;
  const shop = stakeholders.find((s) => s.type === 'shop')!;
  assert.deepEqual([stall.count, stall.scope, stall.verified, stall.source], [74, 'team', false, undefined]);
  assert.deepEqual([shop.count, shop.scope, shop.verified, shop.source], [29, 'team', false, undefined]);
  // 兩組各自標單位與件數，不加總（D-T16；29 家有沒有算在 74 攤裡還不知道）：輸出的列數＝輸入的類型數，沒有 103 這種合計
  const rows = countRows(stakeholders, { team: '團隊', unverified: '〔未查證〕', strict: false });
  assert.equal(rows.length, stakeholders.length);
  assert.ok(!rows.some((r) => r.count === 74 + 29));
});

test('攤位、店家未查證：預覽版標「（團隊）」與〔未查證〕；正式版 E-INT-22 擋下，不輸出（D-T16）', () => {
  const rows = countRows(stakeholders.filter((s) => s.type === 'stall' || s.type === 'shop'), { team: ui.zh.meta.team, unverified: ui.zh.unverified, strict: false });
  assert.deepEqual(rows.map((r) => `${r.count}${r.scopeMark}${r.unverifiedMark}`), ['74（團隊）〔未查證〕', '29（團隊）〔未查證〕']);
  const period = { start: '2024-06', end: '2025-06', verified: true };
  const bi = (zh: string) => ({ zh, en: zh });
  const w = {
    id: 'yushan-2025',
    data: {
      kind: 'project', title: bi('t'), headline: bi('h'), dek: bi('d'), period, context: 'extracurricular', lenses: ['story'], role: bi('r'), team: { size: 3, note: bi('n') },
      tools: [], metrics: [], plate: { type: 'stakeholder-dots' }, locations: [], draft: false, page: false, stakeholders,
    },
  };
  const profile = { reviewedAt: '2026-10-01', boreholeDefault: '2025-08', epigraph: bi('題詞'), resume: { zh: '/files/chu-yun-chen-resume-zh.pdf', en: '/files/chu-yun-chen-resume-en.pdf' }, email: 'a@b.co', linkedin: 'https://l.in/x' };
  const issues: Issue[] = collectIssues({ works: [w], roles: [], strata: [], profile, study: { samplingRadius_m: 2500, sampling: bi('s'), periods: [], effects: [], reportedAs: 'percent' }, uiPending: [], today: '2026-10-15' } as never);
  const e22 = issues.filter((i) => i.code === 'E-INT-22');
  assert.deepEqual(e22.map((i) => /stakeholders\[\d+\]（(\w+) (\d+)）/.exec(i.where)!.slice(1).join(' ')), ['crew 9', 'volunteer 21', 'stall 74', 'shop 29'], '四組計數都未查證，正式版一律擋下（組員、志工也還沒有出處）');
  assert.ok(e22.every((i) => i.severity === 'strict'));
  assert.throws(() => assertIntegrity(e22, true), /E-INT-22/);
  assert.doesNotThrow(() => assertIntegrity(e22, false));
});

/* ───────── 雨山祭的兩段（地層資料） ───────── */
test('roles.yaml：雨山祭兩筆（第一屆活動組員 2023.02–09、第二屆活動組長 2024.06–2025.06），都已查證，同一層 yushan，各有段首角色', () => {
  const ys = roleRows.filter((r) => r.data.stratum?.id === 'yushan');
  assert.deepEqual(ys.map((r) => r.id), ['yushan-member', 'yushan-lead']);
  assert.deepEqual(ys.map((r) => r.data.period), [
    { start: '2023-02', end: '2023-09', verified: true },
    { start: '2024-06', end: '2025-06', verified: true },
  ]);
  assert.deepEqual(ys.map((r) => r.data.title?.zh), ['活動組員', '活動組長']);
  assert.deepEqual(ys.map((r) => r.data.segment?.zh), ['組員', '組長']);
  assert.ok(ys.every((r) => r.data.type === 'extracurricular'));
  assert.ok(ys.every((r) => displayWidth(r.data.segment!.zh) <= L.segment.zh && (r.data.segment!.en ?? '').length <= L.segment.en));
});

test('地層：雨山祭是同一層的兩段，兩段之間的空白期（2023.10–2024.05）不畫、不算同時進行；層名不再寫「（組員 → 組長）」', () => {
  const m = model();
  const y = m.layers.find((l) => l.id === 'yushan')!;
  assert.equal(y.data.label.zh, '雨山祭');
  assert.deepEqual(y.spans.map((s) => [s.start, s.end, s.verified, s.role?.zh]), [['2023-02', '2023-09', true, '組員'], ['2024-06', '2025-06', true, '組長']]);
  const win = windowOf('2026-10');
  const [a, b] = y.spans.map((s) => segmentOf(win, s)!);
  assert.deepEqual(a, { i0: indexIn(win, '2023-02'), i1: indexIn(win, '2023-09') });
  assert.deepEqual(b, { i0: indexIn(win, '2024-06'), i1: indexIn(win, '2025-06') });
  assert.ok(a.i1 + 1 < b.i0, '兩段之間有空白月份');
  for (const ym of ['2023-02', '2023-09', '2024-06', '2025-06']) assert.equal(stateAt(y, ym), 'verified', ym);
  for (const ym of ['2023-01', '2023-10', '2024-01', '2024-05', '2025-07']) assert.equal(stateAt(y, ym), 'none', `${ym}：空白期與期間外不算`);
  // 空白期的每個月：雨山祭不在進行中的名單裡，地表線的件數少一
  assert.ok(!m.at('2024-01').counted.some((l) => l.id === 'yushan'));
  assert.ok(m.at('2023-05').counted.some((l) => l.id === 'yushan'));
  assert.ok(segLabelFits(a.i1 - a.i0 + 1, '組員') && segLabelFits(b.i1 - b.i0 + 1, '組長'), '兩段都放得下段首的角色字');
});

test('N-5：雨山祭兩段已查證，但 2025.08 的讀數不變（第二屆 2025.06 結束）：只有 KPMG 算同時進行，大巨蛋仍未查證、列在未計入', () => {
  const at = model().at('2025-08');
  assert.deepEqual(at.counted.map((l) => l.id), ['kpmg']);
  assert.deepEqual(at.pending.map((l) => l.id), ['dome']);
  // 2025.03：第二屆組長期間內，雨山祭已查證算進去；大巨蛋（2025.02 起）未查證不算
  const mar = model().at('2025-03');
  assert.deepEqual(mar.counted.map((l) => l.id), ['yushan']);
  assert.deepEqual(mar.pending.map((l) => l.id), ['dome']);
});

test('104 的分段日期仍未知：strata.yaml 的層名維持「104（大使 → 領頭羊）」，沒有角色、不畫', () => {
  const j = model().layers.find((l) => l.id === 'job104')!;
  assert.equal(j.data.label.zh, '104（大使 → 領頭羊）');
  assert.deepEqual(j.spans, []);
  assert.ok(roleRows.every((r) => r.data.stratum?.id !== 'job104'));
});

/* ───────── 4：KPMG ───────── */
test('KPMG：「協助」已確認，角色與 H1 拿掉〔未查證〕，其餘不變（期間 2025.07–2026.06 已查證、人數不公開、客戶名稱不寫）', () => {
  const k = frontmatter('kpmg-advisory');
  const role = field(k, 'role')!.zh;
  const headline = field(k, 'headline')!.zh;
  assert.equal(role, '協助複核與資料整理');
  assert.equal(headline, '協助估價報告書複核｜彙整重大交易');
  for (const s of [role, headline]) assert.doesNotMatch(s, /〔未查證〕|待補/);
  assert.doesNotMatch(role + headline, /負責/);
  assert.ok(displayWidth(role) <= L.role.zh && displayWidth(headline) <= L.headline.zh);
  assert.match(k, /^period: \{ start: 2025-07, end: 2026-06, verified: true \}/m);
  assert.match(k, /^  size: withheld/m);
  const kr = roleRows.find((r) => r.id === 'kpmg')!;
  assert.deepEqual(kr.data.period, { start: '2025-07', end: '2026-06', verified: true });
});

test('KPMG 的角色與 H1 不再被 E-INT-01 當成佔位（其他「待補」欄位照舊）；手寫〔未查證〕標記的規則仍在，給之後的事實問題用', () => {
  const bi = (zh: string) => ({ zh, en: zh });
  const k = frontmatter('kpmg-advisory');
  const w = {
    id: 'kpmg-advisory',
    data: {
      kind: 'professional', title: bi('t'), headline: bi(field(k, 'headline')!.zh), dek: bi('d'), period: { start: '2025-07', end: '2026-06', verified: true }, context: 'internship', lenses: ['place'],
      role: bi(field(k, 'role')!.zh), team: { size: 'withheld', note: bi('n') }, tools: [], metrics: [], plate: { type: 'type-only' }, locations: [], draft: false, page: false,
    },
  };
  const profile = { reviewedAt: '2026-10-01', boreholeDefault: '2025-08', epigraph: bi('題詞'), resume: { zh: '/files/chu-yun-chen-resume-zh.pdf', en: '/files/chu-yun-chen-resume-en.pdf' }, email: 'a@b.co', linkedin: 'https://l.in/x' };
  const study = { samplingRadius_m: 2500, sampling: bi('s'), periods: [], effects: [], reportedAs: 'percent' };
  const run = (work: typeof w) => collectIssues({ works: [work], roles: [], strata: [], profile, study, uiPending: [], today: '2026-10-15' } as never).filter((i) => i.code === 'E-INT-01');
  assert.deepEqual(run(w), []);
  const marked = run({ ...w, data: { ...w.data, role: bi('協助複核與資料整理〔未查證〕') } });
  assert.equal(marked.length, 2, '中英各一條');
  assert.match(marked[0].where, /role\./);
});
