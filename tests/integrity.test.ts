// build 時的誠信檢查（src/lib/integrity.ts）：用捏造的最小輸入逐條試，確認會擋下錯的、放過對的。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectIssues, assertIntegrity, isDomeWork, scanCausal, markIssues, type Issue } from '../src/lib/integrity.ts';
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
  languages: bi('語言', 'Lang'), greeting: bi('歡迎', 'Welcome'), reviewedAt: '2026-10-01', email: 'a@b.co', linkedin: 'https://l.in/x',
  resume: { zh: '/files/chu-yun-chen-resume-zh.pdf', en: '/files/chu-yun-chen-resume-en.pdf', updated: '2026-10-01' }, showColophon: false,
};
const study = { samplingRadius_m: 2500, sampling: bi('抽樣', 'Sampling'), periods: [], effects: [], reportedAs: 'percent' };
const run = (works: ReturnType<typeof work>[], extra: Record<string, unknown> = {}): Issue[] =>
  collectIssues({ works, roles: [], profile, study, uiPending: [], today: '2026-10-15', ...extra } as never);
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

/* D-C23：大標＝論文題名。A1 的放行只有一個：headline 與完整引用的論文題名「完全相同」時不掃（題名不是她的文案）。
 * 中文題名取自 citation.text 的〈…〉，英文是團隊譯名 citation.titleEn；其他任何文字、任何不完全相同的 headline 都照掃。 */
test('E-INT-23 的放行：英文大標＝citation.titleEn（含詞表的 “Impact of”）→ 放行；差一個字就照掃；中文題名放行', () => {
  const TITLE_ZH = '臺北大巨蛋對周邊房價的影響';
  const TITLE_EN = 'The Impact of the Taipei Dome on Surrounding Housing Prices';
  const dome = (headline: ReturnType<typeof bi>, over: Record<string, unknown> = {}, citation: Record<string, string> = { text: `陳竹筠等，〈${TITLE_ZH}〉，《土地問題研究季刊》。`, titleEn: TITLE_EN }) =>
    work('dome', { plate: { type: 'dome-dots' }, headline, case: { template: 'research', figures: ['dome-dots'], myPart: [], question: bi('圖 1 表 1'), approach: bi('方法'), decisions: [bi('決策')], findings: [bi('發現')], limitation: bi('限制'), next: bi('下一步'), footnotes: [], citation, ...over } });
  // 完全相同：放行
  assert.equal(codes(run([dome(bi(TITLE_ZH, TITLE_EN))]), 'E-INT-23').length, 0);
  // 沒有英文譯名（titleEn）時，英文大標含 “Impact of” 照擋：放行靠的是和引用題名相同，不是靠大標欄位本身
  const noEn = codes(run([dome(bi(TITLE_ZH, TITLE_EN), {}, { text: `〈${TITLE_ZH}〉` })]), 'E-INT-23');
  assert.equal(noEn.length, 1);
  assert.match(noEn[0].where, /headline\.en/);
  // 差一個字（多了「s」、少了 The、結尾多一個詞）：照掃
  for (const near of [TITLE_EN + 's', TITLE_EN.replace('The ', ''), `${TITLE_EN} and caused a drop`]) {
    const hit = codes(run([dome(bi(TITLE_ZH, near))]), 'E-INT-23');
    assert.ok(hit.length >= 1 && hit.every((i) => i.severity === 'always'), near);
  }
  // 只有 headline 放行：同樣的字串放在 dek、發現句、question 仍然擋下
  for (const where of ['dek', 'findings']) {
    const over = where === 'dek' ? { dek: bi('導言', TITLE_EN) } : { case: undefined };
    const issues = codes(run([where === 'dek' ? dome(bi(TITLE_ZH, TITLE_EN), over) : dome(bi(TITLE_ZH, TITLE_EN), { findings: [bi('發現', TITLE_EN)] })]), 'E-INT-23');
    assert.ok(issues.length >= 1, `${where} 裡的題名字串不放行`);
  }
  // 中文：「影響」不在詞表，題名本身沒事；但大標若換成別的字、含詞表的詞，照擋
  assert.equal(codes(run([dome(bi('停工造成周邊房價下跌', TITLE_EN))]), 'E-INT-23').filter((i) => /headline\.zh/.test(i.where)).length, 1);
  // 非大巨蛋的作品不受這條影響
  assert.equal(codes(run([work('other', { headline: bi('x', 'The Impact of nothing') })]), 'E-INT-23').length, 0);
});

test('E-INT-23 的放行不會跟著詞表擴大：詞表加了詞（causal 參數），只有題名字串放行', () => {
  const data = { headline: bi('臺北大巨蛋對周邊房價的影響', 'The Impact of the Taipei Dome on Surrounding Housing Prices'), dek: bi('這個影響很大', 'A big impact'), case: { citation: { text: '〈臺北大巨蛋對周邊房價的影響〉', titleEn: 'The Impact of the Taipei Dome on Surrounding Housing Prices' } } };
  const out: Issue[] = [];
  scanCausal('t', data, out, /影響|impact/i);
  assert.deepEqual(out.map((i) => i.where.replace('t: ', '')), ['dek.zh', 'dek.en'], 'headline 兩種語言放行；dek 照掃');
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

/* ───────── N-1：研究頁規格列的角色是完整 role，三個動作要和「我做的部分」同詞 ───────── */
test('E-INT-20：研究頁的 role 要寫出「我做的部分」的三個動作（同詞）；少一個就擋；比對前統一全形／半形冒號與空白', () => {
  const part = (zh: string, en?: string) => ({ zh, ...(en ? { en } : {}), tools: [] });
  const w = (role: ReturnType<typeof bi>, parts = [part('實價登錄清理'), part('地理編碼與距離計算'), part('迴歸')]) =>
    work('w', { role, case: { template: 'research', figures: [], myPart: parts } });
  const ok = bi('共同作者：實價登錄清理、地理編碼與距離計算、迴歸', 'Co-author: data cleaning, geocoding & distance, regression');
  assert.equal(codes(run([w(ok)]), 'E-INT-20').length, 0);
  assert.equal(codes(run([w(bi('共同作者 ： 實價登錄清理、地理編碼與距離計算、迴歸'))]), 'E-INT-20').length, 0, '冒號與空白寫法不同要通過');
  // role 只寫「共同作者」：三個動作都找不到
  const bad = codes(run([w(bi('共同作者'))]), 'E-INT-20');
  assert.equal(bad.length, 3);
  assert.ok(bad.every((i) => i.severity === 'strict' && /同樣的詞/.test(i.message)));
  // 動作換了說法（「迴歸分析」≠「迴歸」之外的詞）：role 裡沒有「地理編碼與距離」整句就擋
  assert.equal(codes(run([w(bi('共同作者：實價登錄清理、地理編碼、迴歸'))]), 'E-INT-20').length, 1);
  // 英文：兩邊都有英文才比
  const en = codes(run([w(bi('共同作者：實價登錄清理、地理編碼與距離計算、迴歸', 'Co-author: cleaning'), [part('實價登錄清理', 'data cleaning'), part('地理編碼與距離計算'), part('迴歸')])]), 'E-INT-20');
  assert.equal(en.length, 1, '英文 role 沒有 data cleaning');
  // 英文不分大小寫：清單裡的動作首字大寫（Data cleaning），角色句裡接在冒號後面是小寫（data cleaning）
  const en2 = codes(run([w(ok, [part('實價登錄清理', 'Data cleaning'), part('地理編碼與距離計算', 'Geocoding & distance'), part('迴歸', 'Regression')])]), 'E-INT-20');
  assert.equal(en2.length, 0, '英文比對不分大小寫');
  // 待補的 role 不比；實務模板不比
  assert.equal(codes(run([w(bi('待補：角色'))]), 'E-INT-20').length, 0);
  assert.equal(codes(run([work('p', { role: bi('協助'), case: { template: 'practice', myPart: [part('動作甲'), part('動作乙'), part('動作丙')], situation: bi('s'), outcomes: [] } })]), 'E-INT-20').length, 0);
});

/* ───────── N-9：工具與「我做的部分」的動作對應 ───────── */
test('E-INT-27／28：myPart 的 tools 要存在、在作品的 tools 裡；同一工具只對應一個動作；作品的工具不必每個都對應到動作（E-INT-31 D-C79 拿掉）', () => {
  const part = (zh: string, tools: string[] = []) => ({ zh, tools });
  const tools = [{ id: 'excel' }, { id: 'geocoding' }, { id: 'regression' }];
  const w = (parts: ReturnType<typeof part>[], declared: string[]) =>
    work('w', { tools: declared.map((id) => ({ id })), case: { template: 'research', figures: [], myPart: parts } });
  const ok = run([w([part('甲', ['geocoding']), part('乙', ['excel']), part('丙')], ['geocoding', 'excel'])], { tools });
  assert.deepEqual(['E-INT-27', 'E-INT-28', 'E-INT-31'].flatMap((c) => codes(ok, c)), []);
  const unknown = codes(run([w([part('甲', ['nope']), part('乙'), part('丙')], ['nope'])], { tools }), 'E-INT-27');
  assert.equal(unknown.length, 1);
  assert.match(unknown[0].message, /找不到工具/);
  const undeclared = codes(run([w([part('甲', ['excel']), part('乙'), part('丙')], [])], { tools }), 'E-INT-27');
  assert.equal(undeclared.length, 1);
  assert.match(undeclared[0].message, /不在這件作品的 tools/);
  const dup = codes(run([w([part('甲', ['excel']), part('乙', ['excel']), part('丙')], ['excel'])], { tools }), 'E-INT-28');
  assert.equal(dup.length, 1);
  assert.equal(dup[0].severity, 'strict');
  assert.equal(codes(run([w([part('甲'), part('乙'), part('丙')], ['excel'])], { tools }), 'E-INT-31').length, 0, '工具沒對應到動作不再警告');
});

/* ───────── N-6、N-7：提問句 ───────── */
test('E-INT-29：團隊作品的提問句與方法段不用「我」／I；個人作品（team.size 1）可以', () => {
  const dome = (q: string, approach: string, size: number | undefined = 5, en?: { q: string; a: string }) =>
    work('d', {
      team: { size, note: bi('團隊') },
      case: { template: 'research', figures: [], myPart: [], question: { zh: q, ...(en ? { en: en.q } : {}) }, approach: { zh: approach, ...(en ? { en: en.a } : {}) }, decisions: [bi('決策')], findings: [bi('發現')], limitation: bi('限'), next: bi('下') },
    });
  assert.equal(codes(run([dome('這個地方的成交價差多少？內文。', '團隊用迴歸比較三期。')]), 'E-INT-29').length, 0);
  const askBad = codes(run([dome('我想知道成交價差多少？內文。', '團隊用迴歸比較三期。')]), 'E-INT-29');
  assert.equal(askBad.length, 1);
  assert.equal(askBad[0].severity, 'strict');
  assert.match(askBad[0].where, /question\.zh/);
  assert.equal(codes(run([dome('成交價差多少？', '我用迴歸比較三期。')]), 'E-INT-29').length, 1, '方法段主詞是團隊');
  assert.equal(codes(run([dome('成交價差多少？', '團隊比較三期。', 5, { q: 'How did I price it?', a: 'The team compared.' })]), 'E-INT-29').length, 1, '英文提問句不用 I');
  assert.equal(codes(run([dome('我想知道成交價差多少？', '我用迴歸。', 1)]), 'E-INT-29').length, 0, '個人作品可以用「我」');
  // 沒有提問句（第一句不是問句）：不檢查提問句，只查方法段
  assert.equal(codes(run([dome('我說明問題。', '團隊比較。')]), 'E-INT-29').length, 0);
});

test('E-INT-30：兩頁提問句的開頭或結尾措辭相同 → 警告；AD 的舊示範句 → 警告（已由 105 定稿取代）；定稿不被擋', () => {
  const page = (id: string, q: string) => work(id, { team: { size: 5, note: bi('團隊') }, case: { template: 'research', figures: [], myPart: [], question: bi(q), approach: bi('方法'), decisions: [bi('決策')], findings: [bi('發現')], limitation: bi('限'), next: bi('下') } });
  const same = codes(run([page('a', '大巨蛋周邊的成交價各差多少？'), page('b', '嘉義的土地使用各差多少？')]), 'E-INT-30');
  assert.equal(same.length, 1, '結尾「各差多少」重複');
  assert.equal(same[0].severity, 'warn');
  const open = codes(run([page('a', '誰在這條街上做生意？'), page('b', '誰在這場活動裡出力？')]), 'E-INT-30');
  assert.equal(open.length, 1, '開頭「誰在這」重複');
  assert.equal(codes(run([page('a', '誰在這條街上做生意？'), page('b', '誰會來到這個活動？')]), 'E-INT-30').length, 0, '開頭、結尾都不同就不算');
  assert.equal(codes(run([page('a', '大巨蛋周邊的成交價，各差多少？'), page('b', '這場活動留下了什麼？')]), 'E-INT-30').length, 0);
  const demo = codes(run([page('a', '大巨蛋周邊的成交價，在計畫、停工、復工三段期間各差多少？')]), 'E-INT-30');
  assert.equal(demo.length, 1);
  assert.match(demo[0].message, /舊示範句/);
  // 105 的定稿（委託人 2026-10-16 授權團隊代寫）：五頁的提問句放在一起，E-INT-30 一條都不報
  const finals = ['大巨蛋周邊的停工期成交價，和復工至營運期差多少？', '雨山祭活動組招商時，攤商與店家要看到什麼？', '104 該對還不用找工作的高中生說什麼？', '臺灣節的兩檔展覽，寫給誰看？'];
  assert.deepEqual(codes(run(finals.map((q, i) => page(`p${i}`, q))), 'E-INT-30'), []);
  // 待補：不比
  assert.equal(codes(run([page('a', '待補：問題'), page('b', '待補：問題')]), 'E-INT-30').length, 0);
});

/* ───────── 〔未查證〕標記：PM 決定（KPMG 的位置先用「協助」並標未查證） ───────── */
test('E-INT-01：文字標著〔未查證〕也算佔位（預覽警告、正式版擋下）', () => {
  const issues = codes(run([work('k', { role: bi('協助複核與資料整理〔未查證〕') })]), 'E-INT-01');
  assert.ok(issues.length >= 1 && issues.every((i) => i.severity === 'strict'));
  assert.throws(() => assertIntegrity(issues, true), /E-INT-01/);
  assert.doesNotThrow(() => assertIntegrity(issues, false));
});

/* ───────── E-INT-16：圖號依頁面順序 ───────── */
test('E-INT-16：圖 1、表 1（方法）與圖 2（發現）都要在內文被引用；圖號依頁面順序，不依 figures 陣列', () => {
  const page = (figures: string[], approach: string, finding: string) =>
    work('d', { plate: { type: 'dome-dots' }, case: { template: 'research', figures, myPart: [], question: bi('問'), approach: bi(approach), decisions: [bi('決策')], findings: [bi(finding)], limitation: bi('限'), next: bi('下') } });
  assert.equal(codes(run([page(['dome-dots', 'period-effects'], '樣本見圖 1、表 1。', '各期差異見圖 2。')]), 'E-INT-16').length, 0);
  assert.equal(codes(run([page(['dome-dots', 'period-effects'], '樣本見圖 1。', '各期差異見圖 2。')]), 'E-INT-16').length, 1, '少引用表 1');
  assert.equal(codes(run([page(['dome-dots', 'period-effects'], '樣本見圖 1、表 1。', '各期差異。')]), 'E-INT-16').length, 1, '少引用圖 2');
  // figures 陣列的順序寫反：頁面上圖 1 還是點圖、圖 2 還是時期效果
  assert.equal(codes(run([page(['period-effects', 'dome-dots'], '樣本見圖 1、表 1。', '各期差異見圖 2。')]), 'E-INT-16').length, 0);
  // 只有時期效果：它是圖 1
  assert.equal(codes(run([page(['period-effects'], '方法', '各期差異見圖 1。')]), 'E-INT-16').length, 0);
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
test('E-INT-19：作品與所屬經歷的類型不一致 → strict（D-C07 這種更正要兩個檔一起改）', () => {
  const roles = [{ id: 'acsea', data: { org: bi('o'), title: bi('t'), type: 'internship', period } }];
  assert.deepEqual(codes(run([work('canada', { context: 'internship', belongsTo: { id: 'acsea' } })], { roles }), 'E-INT-19'), []);
  const issues = codes(run([work('canada', { context: 'extracurricular', belongsTo: { id: 'acsea' } })], { roles }), 'E-INT-19');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, 'strict');
  assert.match(issues[0].where, /canada\.md: context/);
});

/* ───────── 重點詞（E-INT-34）與照片圖說（E-INT-35） ───────── */
test('E-INT-34：作品的 headlineMark、profile 的 claimMark 要是標題、主張句裡的一段連續文字（任何模式）', () => {
  const ok = codes(run([work('w', { headline: bi('停工期低約一成', 'About 10% lower'), headlineMark: bi('約一成', '10% lower') })], { profile: { ...profile, claim: bi('用交易資料｜做分析', 'I analyze real estate｜from sales.'), claimMark: bi('用交易資料', 'real estate') } }), 'E-INT-34');
  assert.deepEqual(ok, []);
  const bad = codes(run([work('w', { headline: bi('停工期低約一成', 'About 10% lower'), headlineMark: bi('一成多', '12% lower') })], { profile: { ...profile, claim: bi('用交易資料｜做分析', 'I analyze real estate'), claimMark: bi('交易資料｜做', 'housing') } }), 'E-INT-34');
  assert.equal(bad.length, 4);
  assert.ok(bad.every((i) => i.severity === 'always'));
  assert.throws(() => assertIntegrity(bad, false), /E-INT-34/);
  assert.deepEqual(markIssues('x', 'headline', undefined, undefined), []);
});

test('E-INT-35：照片沒有圖說（caption）→ strict（預覽警告、正式版擋下）；有圖說放行；沒有 photos 的作品不受影響', () => {
  const photo = (caption?: { zh: string }) => ({ src: 'a.jpg', alt: bi('替代文字'), credit: '待補', team: false, layout: 'plate', fig: 1, ...(caption ? { caption } : {}) });
  assert.deepEqual(codes(run([work('w', { photos: [photo({ zh: '圖說' })] })]), 'E-INT-35'), []);
  assert.deepEqual(codes(run([work('w', {})]), 'E-INT-35'), [], '沒有 photos');
  const bad = codes(run([work('w', { photos: [photo()] })]), 'E-INT-35');
  assert.equal(bad.length, 1);
  assert.equal(bad[0].severity, 'strict');
  assert.match(bad[0].where, /photos\[0\]\.caption/);
  assert.doesNotThrow(() => assertIntegrity(bad, false), '預覽版只警告');
  assert.throws(() => assertIntegrity(bad, true), /E-INT-35/);
});

/* ───────── E-INT-40：專案頁（D-C107） ───────── */
test('E-INT-40：專案頁的 parent 要是有案例頁的作品、同一件作品底下的 order 不重複；專案頁的內容照一般規則掃（缺英文 E-INT-02）', () => {
  const page = { ...work('canada'), data: { ...work('canada').data, page: true } };
  const proj = (id: string, parent: string, order: number, extra: Record<string, unknown> = {}) =>
    ({ id, data: { parent, order, title: bi('展名', 'Title'), role: bi('角色', 'Role'), scope: 'mine', lede: bi('導言', 'Lede'), facts: [{ k: bi('k', 'k'), v: bi('v', 'v') }], sections: [{ heading: bi('h', 'h'), paras: [bi('段', 'Para')], rows: [], items: [] }], links: [], photos: [], verified: true, source: 's', ...extra } });
  assert.deepEqual(codes(run([page], { projects: [proj('a', 'canada', 1), proj('b', 'canada', 2)] }), 'E-INT-40'), []);
  assert.equal(codes(run([page], { projects: [proj('a', 'nope', 1)] }), 'E-INT-40').length, 1, '找不到 parent');
  assert.equal(codes(run([work('canada')], { projects: [proj('a', 'canada', 1)] }), 'E-INT-40').length, 1, 'parent 沒有案例頁');
  assert.equal(codes(run([page], { projects: [proj('a', 'canada', 1), proj('b', 'canada', 1)] }), 'E-INT-40').length, 2, 'order 重複（兩個都報）');
  const missing = codes(run([page], { projects: [proj('a', 'canada', 1, { lede: bi('導言') })] }), 'E-INT-02');
  assert.ok(missing.some((i) => /projects\/a\.md: lede$/.test(i.where)), '專案頁缺英文');
  // 正式名稱照原名大寫（展覽名、報導題名）：不發 sentence case 的警告
  assert.deepEqual(codes(run([page], { projects: [proj('a', 'canada', 1, { title: bi('展名', 'The Red Brick Era of Northern Taiwan') })] }), 'E-INT-24'), []);
});

/* ───────── E-INT-41：我做的部分連到專案頁（D-C111） ───────── */
test('E-INT-41：我做的部分的 project 要是同一件作品底下的專案頁；note 只跟著 project 出現', () => {
  const proj = (id: string, parent: string) => ({ id, data: { parent, order: 1, title: bi('展名', 'Title'), role: bi('角色', 'Role'), scope: 'mine', lede: bi('導言', 'Lede'), facts: [], sections: [], links: [], photos: [], verified: true, source: 's' } });
  const part = (extra: Record<string, unknown> = {}) => ({ ...bi('動作', 'Action'), tools: [], ...extra });
  const page = (parts: unknown[]) => work('canada', { page: true, case: { template: 'practice', myPart: parts, situation: bi('情境', 'Situation'), outcomes: [], evidence: [] } });
  const projects = [proj('a', 'canada'), proj('b', 'other')];
  assert.deepEqual(codes(run([page([part({ project: 'a', note: bi('產出', 'Output') }), part(), part()])], { projects }), 'E-INT-41'), []);
  assert.equal(codes(run([page([part({ project: 'nope' }), part(), part()])], { projects }), 'E-INT-41').length, 1, '找不到專案');
  assert.equal(codes(run([page([part({ project: 'b' }), part(), part()])], { projects }), 'E-INT-41').length, 1, '別的作品底下的專案');
  assert.equal(codes(run([page([part({ note: bi('產出', 'Output') }), part(), part()])], { projects }), 'E-INT-41').length, 1, '有 note 沒有 project');
});

test('D-C163：學到的兩段時，重點詞要整個落在其中一段；跨段的擋下（頁面逐段畫螢光筆，跨段畫不出來）', () => {
  const kase = (learnedMark: { zh: string }) => ({ template: 'practice', myPart: [], outcomes: [], learned: [bi('第一段的結尾'), bi('開頭的第二段')], learnedMark });
  assert.equal(codes(run([work('k', { case: kase({ zh: '開頭的第二' }) })]), 'E-INT-34').length, 0, '在第二段裡');
  assert.ok(codes(run([work('k', { case: kase({ zh: '結尾開頭' }) })]), 'E-INT-34').length > 0, '跨段');
});

test('D-C167：文字檢查走訪內容時不讀照片的影像資料（讀了 Astro 會多輸出原圖 jpg，E-IMG-01）', async () => {
  const { isImageRef } = await import('../src/lib/pending.ts');
  assert.equal(isImageRef('src', { src: '/x.jpg', width: 1 }), true);
  assert.equal(isImageRef('src', '../../assets/photos/x.jpg'), false, '字串照舊');
  let touched = 0;
  const trap = new Proxy({ src: '/x.jpg', width: 1 }, { get(t, k) { touched++; return (t as Record<string | symbol, unknown>)[k]; }, ownKeys(t) { touched++; return Reflect.ownKeys(t); } });
  run([work('w', { photos: [{ src: trap, alt: bi('說明', 'Alt'), caption: bi('圖說', 'Caption'), credit: 'c', team: false, layout: 'frame' }] })]);
  assert.equal(touched, 0, '影像資料一個屬性都沒有被讀');
  for (const f of ['src/components/StoryShot.astro', 'src/components/PhotoStory.astro']) assert.doesNotMatch(readFileSync(f, 'utf8'), /src\.width/, `${f} 不讀 src.width`);
});

test('D-C172：英文標題的所有格看詞本身（Vancouver’s → Vancouver）；Hakka House、Chinatown 是專有名詞', async () => {
  const { suspectCaps: sc } = await import('../src/lib/proper-nouns.ts');
  assert.deepEqual(sc('A people whose name means “guest” welcome visitors to Hakka House in Vancouver’s Chinatown'), []);
  assert.deepEqual(sc("A visit to Someone's House"), ['Someone']);
});
