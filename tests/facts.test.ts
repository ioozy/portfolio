// 委託人 2026-10-16 補的事實 → 內容檔、經歷資料與檢查（讀真實的 src/content、src/data，不另外抄一份）。
//   1. 雨山祭第一屆：活動組員 2023.02–2023.09
//   2. 雨山祭第二屆：活動組長 2024.06–2025.06；和另一位組長共同擔任活動組所有活動的 PM 與企劃
//   3. 攤位 74、店家 29：她帶的活動組一起完成的團隊成果（2026-10-19 補了出處、確認是各自獨立的活動、已查證）
//   4. KPMG：她是協助的實習生（「協助」已確認）→ 拿掉〔未查證〕
// 2026-10-19 的回覆（大巨蛋期間與引用、104 三段、GDSC／AIESEC、ACSEA 時間條、語言列、索取履歷…）在 tests/answers.test.ts。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { collectIssues, assertIntegrity, type Issue } from '../src/lib/integrity.ts';
import { displayWidth, normalizeLead } from '../src/lib/text.ts';
import { countRows, PLATE_TYPES } from '../src/lib/plate.ts';
import { L } from '../src/lib/limits.ts';
import { ui } from '../src/i18n/ui.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const PLACEHOLDER = /待補|TODO|TBD|\*|〔未查證〕/;

/* ───────── 小工具：只讀這幾個檔用到的一行寫法（`key: { zh: …, en: … }`），不引入 YAML 套件 ───────── */
const unquote = (v: string) => v.replace(/^"(.*)"$/, '$1');
const parseBi = (s: string) => {
  const m = s.match(/^zh: (.*?)(?:, en: (.*))?$/)!;
  return { zh: unquote(m[1]), ...(m[2] ? { en: unquote(m[2]) } : {}) };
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
    type: b.text.match(/^  type: (\S+)/m)![1],
    title: indented(b.text, 'title'),
  },
}));
/* ───────── 1、2：雨山祭的角色與期間 ───────── */
test('雨山祭作品檔：期間 2023.02–2025.06 已查證（D-C209：第一屆組員＋第二屆組長）；角色是活動組長，並寫出「與另一位組長共同擔任活動組 PM 與企劃」', () => {
  const y = frontmatter('yushan-2025');
  assert.match(y, /^period: \{ start: 2023-02, end: 2025-06, verified: true \}/m);
  const role = field(y, 'role')!.zh;
  assert.ok(role.startsWith('活動組長'), `角色要以「活動組長」開頭：${role}`);
  assert.ok(role.includes('與另一位組長共同擔任活動組 PM 與企劃'), `角色要寫出共同擔任 PM 與企劃：${role}`);
  assert.doesNotMatch(role, /待補|〔未查證〕/);
  assert.ok(displayWidth(role) <= L.role.zh, `角色 ${displayWidth(role)} 字寬，上限 ${L.role.zh}`);
  assert.doesNotMatch(y, /^cover:/m, 'D-C122：首頁導讀第 3 列換成加拿大，雨山祭不再有導讀');
  assert.match(y, /^belongsTo: yushan-lead$/m, '所屬經歷是第二屆活動組長（E-INT-19 會比對類型）');
});

test('雨山祭的角色與「我做的部分」同詞（實務頁：role 含第一個動作，D-R33；研究頁是 role 含每個動作，E-INT-20）', () => {
  const y = frontmatter('yushan-2025');
  const role = normalizeLead(field(y, 'role')!.zh);
  const parts = [...y.match(/^  myPart: \[(.*)\]/m)![1].matchAll(/\{ zh: ([^,}]*)/g)].map((m) => m[1]);
  assert.equal(parts.length, 3);
  const written = parts.filter((p) => !PLACEHOLDER.test(p));
  assert.ok(written.length >= 1, '委託人給的事實（共同擔任活動組 PM 與企劃）要寫進我做的部分');
  // 實務頁的角色上限 24 字寬放不下三個動作（N-1 的「身分＋三個動作」是研究頁的規則）：角色只要寫出第一個動作（她的身分），其餘在「我做的部分」
  assert.ok(role.includes(normalizeLead(written[0])), `角色裡找不到第一個動作：${written[0]}`);
  for (const a of written) assert.ok(displayWidth(a) <= L.myPart.zh, `動作 ${displayWidth(a)} 字寬，上限 ${L.myPart.zh}`);
  assert.ok(written.includes('與另一位組長共同擔任活動組 PM 與企劃'));
});

test('雨山祭的團隊欄寫活動組（不是全雨山祭）；團隊人數 11＝組員 9＋組長 2（委託人 2026-11-01，D-C62）', () => {
  const y = frontmatter('yushan-2025');
  const team = y.match(/^team: \{ size: 11, note: \{ zh: ([^,}]*)/m)![1];
  assert.ok(team.includes('活動組'), team);
  assert.ok(displayWidth(team) <= L.team.zh);
  // 案例頁的團隊列補一句（審查 IA#8；事實來源：委託人 2026-10-19）：組員 9 人，與另一位活動組長共同帶領
  const detail = y.match(/detail: \{ zh: ([^,}]*(?:，[^,}]*)?), en: ([^}]*) \}/)!;
  assert.equal(detail[1], '組員 9 人，與另一位活動組長共同帶領');
  assert.ok(displayWidth(detail[1]) <= L.specValue.zh);
  assert.match(y, /^team: \{ size: 11,/m, '團隊人數＝她帶的 9 位組員＋兩位組長（委託人 2026-11-01 確認）');
});

/* ───────── 3：攤位 74、店家 29（2026-10-16 歸屬；2026-10-19 出處、組員、志工） ───────── */
const stakeholders = [...frontmatter('yushan-2025').matchAll(/^  - \{ (type: \w+, count: \d+, scope: \w+, verified: \w+(?:, mark: \w+)?(?:, source: [^}]*)?) \}/gm)].map((m) => ({
  type: m[1].match(/type: (\w+)/)![1],
  count: Number(m[1].match(/count: (\d+)/)![1]),
  scope: m[1].match(/scope: (\w+)/)![1] as 'mine' | 'team',
  verified: /verified: true/.test(m[1]),
  source: m[1].match(/source: "?([^"}]*)"?\s*$/)?.[1],
}));

test('攤位 74＝市集、店家 29＝一番賞：各自獨立的活動，scope 團隊（活動組）、已查證，出處是雨山祭的 Instagram 公開貼文（網址去掉追蹤參數）；不加總', () => {
  const stall = stakeholders.find((s) => s.type === 'stall')!;
  const shop = stakeholders.find((s) => s.type === 'shop')!;
  assert.deepEqual([stall.count, stall.scope, stall.verified, stall.source], [74, 'team', true, 'https://www.instagram.com/p/DF1n6ixIM_k/']);
  assert.deepEqual([shop.count, shop.scope, shop.verified, shop.source], [29, 'team', true, 'https://www.instagram.com/p/DGHpeqXpGEp/']);
  for (const s of [stall, shop]) assert.doesNotMatch(s.source!, /[?&]|igsh|utm/, '網址已去掉追蹤參數');
  // 兩組各自標單位與件數，不加總（D-T16）：輸出的列數＝輸入的類型數，沒有 103 這種合計
  const rows = countRows(stakeholders, { team: '團隊', unverified: '〔未查證〕', strict: false });
  assert.equal(rows.length, stakeholders.length);
  assert.ok(!rows.some((r) => r.count === 74 + 29));
  // 出處同時放在案例頁的證據連結
  const y = frontmatter('yushan-2025');
  for (const url of [stall.source!, shop.source!]) assert.ok(y.includes(`href: "${url}"`), `證據連結要有 ${url}`);
  assert.deepEqual(stakeholders.map((s) => s.type), ['crew', 'stall', 'shop'], '志工 21 刪掉（只有活動當天），不再有 volunteer');
  assert.match(y, /^plate: \{ type: type-only \}/m, 'D-C216：委託人覺得點陣圖不必要，雨山祭不畫計數點陣');
});

test('組員 9：她與另一位組長帶領的人數，團隊的數字、已查證；放封面導讀與團隊列，不進點陣（D-A46）', () => {
  const crew = stakeholders.find((s) => s.type === 'crew')!;
  assert.deepEqual([crew.count, crew.scope, crew.verified], [9, 'team', true]);
  assert.ok(crew.source && crew.source.length > 0);
  const y = frontmatter('yushan-2025');
  assert.deepEqual(PLATE_TYPES, ['stall', 'shop']);
  assert.ok(!stakeholders.filter((s) => (PLATE_TYPES as readonly string[]).includes(s.type)).some((s) => s.type === 'crew'));
  assert.equal(ui.zh.stakeholder.stall, '前導市集攤位'); // 74 攤是前導市集（雨山軼市），不是音樂節當天的市集（委託人 2026-10-21，D-C57）
  assert.equal(ui.zh.stakeholder.shop, '一番賞店家');
  assert.ok(!('volunteer' in ui.zh.stakeholder) && !('volunteer' in ui.en.stakeholder));
});

test('攤位、店家已查證：預覽版與正式版都標「（團隊）」、不標〔未查證〕；E-INT-22 不擋', () => {
  const rows = countRows(stakeholders.filter((s) => s.type === 'stall' || s.type === 'shop'), { team: ui.zh.meta.team, unverified: ui.zh.unverified, strict: false });
  assert.deepEqual(rows.map((r) => `${r.count}${r.scopeMark}${r.unverifiedMark}`), ['74（團隊）', '29（團隊）']);
  const period = { start: '2024-06', end: '2025-06', verified: true };
  const bi = (zh: string) => ({ zh, en: zh });
  const mk = (list: typeof stakeholders) => ({
    id: 'yushan-2025',
    data: {
      kind: 'project', title: bi('t'), headline: bi('h'), dek: bi('d'), period, context: 'extracurricular', lenses: ['story'], role: bi('r'), team: { size: 3, note: bi('n') },
      tools: [], metrics: [], plate: { type: 'stakeholder-dots' }, locations: [], draft: false, page: false, stakeholders: list,
    },
  });
  const profile = { reviewedAt: '2026-10-01', greeting: bi('歡迎'), email: 'a@b.co', linkedin: 'https://l.in/x' };
  const run = (list: typeof stakeholders) => collectIssues({ works: [mk(list)], roles: [], profile, study: { samplingRadius_m: 2500, sampling: bi('s'), periods: [], effects: [], reportedAs: 'hidden' }, uiPending: [], today: '2026-10-15' } as never).filter((i) => i.code === 'E-INT-22');
  assert.deepEqual(run(stakeholders), [], '三組都已查證：不擋');
  // 擋得住：把其中一組改回未查證，正式版 build 失敗
  const e22 = run(stakeholders.map((s) => (s.type === 'shop' ? { ...s, verified: false } : s)));
  assert.deepEqual(e22.map((i) => /stakeholders\[\d+\]（(\w+) (\d+)）/.exec(i.where)!.slice(1).join(' ')), ['shop 29']);
  assert.ok(e22.every((i) => i.severity === 'strict'));
  assert.throws(() => assertIntegrity(e22, true), /E-INT-22/);
  assert.doesNotThrow(() => assertIntegrity(e22, false));
});

/* ───────── 雨山祭的兩屆（經歷資料） ───────── */
test('roles.yaml：雨山祭兩筆（第一屆活動組員 2023.02–09、第二屆活動組長 2024.06–2025.06），都已查證', () => {
  const ys = roleRows.filter((r) => r.id.startsWith('yushan-'));
  assert.deepEqual(ys.map((r) => r.id), ['yushan-member', 'yushan-lead']);
  assert.deepEqual(ys.map((r) => r.data.period), [
    { start: '2023-02', end: '2023-09', verified: true },
    { start: '2024-06', end: '2025-06', verified: true },
  ]);
  assert.deepEqual(ys.map((r) => r.data.title?.zh), ['活動組員', '活動組長']);
  assert.ok(ys.every((r) => r.data.type === 'extracurricular'));
});

/* ───────── 4：KPMG ───────── */
test('KPMG：「協助」已確認，角色與 H1 拿掉〔未查證〕，其餘不變（期間 2025.07–2026.06 已查證、人數不公開、客戶名稱不寫）', () => {
  const k = frontmatter('kpmg-advisory');
  const role = field(k, 'role')!.zh;
  const headline = field(k, 'headline')!.zh;
  assert.equal(role, '協助複核與資料整理');
  assert.equal(headline, '協助估價報告書複核，並彙整重大交易資料。'); // D-C61：大標下面的一句發現句，不再是拆兩行的大標
  for (const s of [role, headline]) assert.doesNotMatch(s, /〔未查證〕|待補/);
  assert.doesNotMatch(role + headline, /負責/);
  assert.ok(displayWidth(role) <= L.role.zh && displayWidth(headline) <= L.oneLine.zh);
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
  const profile = { reviewedAt: '2026-10-01', greeting: bi('歡迎'), email: 'a@b.co', linkedin: 'https://l.in/x' };
  const study = { samplingRadius_m: 2500, sampling: bi('s'), periods: [], effects: [], reportedAs: 'percent' };
  const run = (work: typeof w) => collectIssues({ works: [work], roles: [], profile, study, uiPending: [], today: '2026-10-15' } as never).filter((i) => i.code === 'E-INT-01');
  assert.deepEqual(run(w), []);
  const marked = run({ ...w, data: { ...w.data, role: bi('協助複核與資料整理〔未查證〕') } });
  assert.equal(marked.length, 2, '中英各一條');
  assert.match(marked[0].where, /role\./);
});

test('D-C209、D-C220：雨山祭作品頁分兩個階段（第二屆活動組長 4 個專案在前、第一屆活動組員 3 個在後，加中場互動小卡）；大兵市集不寫報價與合作條件', () => {
  const lead = '2025雨山祭（第二屆）活動組長';
  const member = '雨山祭（第一屆）活動組員';
  const files = ['yushan-beiliu', 'yushan-dabing', 'yushan-ichiban', 'yushan-lead-up', 'yushan-first-market', 'yushan-first-swap', 'yushan-first-dj'];
  files.forEach((f, i) => {
    const s = read(`src/content/projects/${f}.md`);
    assert.match(s, /^parent: yushan-2025$/m, f);
    assert.match(s, new RegExp(`^order: ${i + 1}$`, 'm'), f);
    assert.match(s, new RegExp(`^stage: \\{ zh: ${i < 4 ? lead : member},`, 'm'), f);
    assert.match(s, /^scope: team$/m, `${f}：團隊作品`);
    assert.doesNotMatch(s.replace(/^#.*$/gm, ''), /待補|〔未查證〕|第一作者/, f);
  });
  // D-C220：第一屆不寫 DJ 名字、不寫團隊的籌備困境（皮納塔重做）；中場互動只有小卡、沒有專案頁
  for (const f of files.slice(4)) assert.doesNotMatch(read(`src/content/projects/${f}.md`).replace(/^#.*$/gm, ''), /緋村|杜宗祐|beedot|范博誠|漏氣|重做/, f);
  assert.equal(existsSync('src/content/projects/yushan-first-year.md'), false);
  // D-C221：「團隊作品」每頁只標一次（頁首），成果列與階段名不再重複
  assert.match(read('src/content/work/yushan-2025.md'), /^teamTagOnce: true/m);
  assert.match(read('src/content/work/yushan-2025.md'), /^projectNotes:\n  - \{ stage: \{ zh: 雨山祭（第一屆）活動組員,.*name: \{ zh: 中場互動,/m);
  // 委託人 2026-12-11：「互惠這件事不能寫的這麼直白，不可以讓大兵因此未來還這樣被砍價」
  const dabing = read('src/content/projects/yushan-dabing.md').replace(/^#.*$/gm, '');
  assert.doesNotMatch(dabing, /報價|互換|交換|免費|費用|折扣|砍價|quote|exchange|free|fee|discount/i);
});
