// 內容模型：公開數字的查證、團隊列、計數點陣、案例頁兩種模板（D-T16、D-T17、R-11）。純函式與 zod schema，不需要 Astro。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Metric, Stakeholder, Outcome, CaseSchema, caseRuleIssues, PracticeCase } from '../src/lib/schema.ts';
import { teamText } from '../src/lib/team.ts';
import { countRows } from '../src/lib/plate.ts';
import { readFileSync } from 'node:fs';
import { ui } from '../src/i18n/ui.ts';

const bi = (zh: string, en?: string) => ({ zh, ...(en ? { en } : {}) });
const myPart = [bi('動作甲'), bi('動作乙'), bi('動作丙')];

/* ───────── D-T16：計數要有查證狀態與出處 ───────── */
test('Metric、Stakeholder、Outcome：verified 是必填；verified: true 一定要有 source', () => {
  const metric = { value: '180', label: bi('交易樣本'), scope: 'team' as const };
  assert.ok(!Metric.safeParse(metric).success, '沒寫 verified 要被擋下');
  assert.ok(Metric.safeParse({ ...metric, verified: false }).success);
  const noSource = Metric.safeParse({ ...metric, verified: true });
  assert.ok(!noSource.success && JSON.stringify(noSource.error?.issues).includes('source'), 'verified: true 沒有 source 要被擋下');
  assert.ok(Metric.safeParse({ ...metric, verified: true, source: '公開貼文' }).success);
  assert.ok(!Stakeholder.safeParse({ type: 'stall', count: 74, scope: 'team' }).success);
  assert.ok(!Stakeholder.safeParse({ type: 'stall', count: 74, scope: 'team', verified: true }).success);
  assert.ok(Stakeholder.safeParse({ type: 'stall', count: 74, scope: 'team', verified: false }).success);
  assert.ok(!Outcome.safeParse({ text: bi('成果'), scope: 'team' }).success);
  assert.ok(Outcome.safeParse({ text: bi('成果'), scope: 'team', verified: false }).success);
});

test('Metric：數字不能用「+」湊整（spec 9.2）', () => {
  assert.ok(!Metric.safeParse({ value: '1,500+', label: bi('x'), scope: 'mine', verified: false }).success);
});

/* ───────── 計數點陣：一類一組、團隊緊貼數字、不加總 ───────── */
test('計數點陣的標示：一類一列，攤位 74（團隊）、店家 29（團隊），沒有合計，也不寫 103', () => {
  const rows = countRows(
    [
      { type: 'crew', count: 9, scope: 'mine', verified: true },
      { type: 'volunteer', count: 21, scope: 'mine', verified: true },
      { type: 'stall', count: 74, scope: 'team', verified: true },
      { type: 'shop', count: 29, scope: 'team', verified: false },
    ],
    { team: '團隊', unverified: '〔未查證〕', strict: false },
  );
  assert.equal(rows.length, 4, '輸入幾類就輸出幾列，沒有合計列');
  assert.deepEqual(rows.map((r) => r.count), [9, 21, 74, 29]);
  assert.deepEqual(rows.map((r) => r.scopeMark), ['', '', '（團隊）', '（團隊）']);
  assert.deepEqual(rows.map((r) => r.unverifiedMark), ['', '', '', '〔未查證〕']);
  const text = rows.map((r) => `${r.type} ${r.count}${r.scopeMark}`).join(' ');
  assert.ok(!/\b(103|30|83|104|133)\b/.test(text), '任何兩類以上相加的數字都不能出現');
  // 正式版不顯示〔未查證〕（有未查證的數字根本 build 不過）
  assert.equal(countRows([{ type: 'shop', count: 29, scope: 'team', verified: false }], { team: '團隊', unverified: '〔未查證〕', strict: true })[0].unverifiedMark, '');
});

/* ───────── D-T17：人數不公開 ───────── */
test('團隊列：人數不公開時，後面加「（人數不公開）」，仍寫她在團隊裡的身分，不留白', () => {
  assert.equal(teamText({ size: 'withheld', note: bi('顧問團隊成員', 'Advisory team member') }, 'zh', '人數不公開'), '顧問團隊成員（人數不公開）');
  assert.equal(teamText({ size: 'withheld', note: bi('顧問團隊成員', 'Advisory team member') }, 'en', 'headcount not disclosed'), 'Advisory team member (headcount not disclosed)');
  assert.equal(teamText({ size: 5, note: bi('5 人研究團隊') }, 'zh', '人數不公開'), '5 人研究團隊');
  assert.equal(teamText({ note: bi('待補：團隊') }, 'zh', '人數不公開'), '待補：團隊');
});

/* ───────── R-11：案例頁兩種模板 ───────── */
const research = {
  template: 'research' as const, myPart, question: bi('問題'), approach: bi('方法'), decisions: [bi('決策')], findings: [bi('發現')],
  limitation: bi('限制'), next: bi('下一步'),
};
const practice = { template: 'practice' as const, myPart, situation: bi('情境') };

test('研究模板：問題、方法、決策、發現、限制、下一步都必填', () => {
  assert.ok(CaseSchema.safeParse(research).success);
  for (const k of ['question', 'approach', 'decisions', 'findings', 'limitation', 'next'] as const) {
    const { [k]: _omit, ...rest } = research;
    assert.ok(!CaseSchema.safeParse(rest).success, `研究模板少了 ${k} 要被擋下`);
  }
});

test('實務模板：只有「我做的部分」（3 個）與「情境」必填；成果、證據選填', () => {
  assert.ok(CaseSchema.safeParse(practice).success);
  assert.ok(!CaseSchema.safeParse({ ...practice, myPart: myPart.slice(0, 2) }).success, '我做的部分要剛好 3 個');
  const { situation: _s, ...noSituation } = practice;
  assert.ok(!CaseSchema.safeParse(noSituation).success, '情境必填');
  const ok = CaseSchema.safeParse({ ...practice, outcomes: [{ text: bi('成果一'), basis: bi('2024 年，n = 5'), scope: 'team', verified: true, source: '公開貼文' }] });
  assert.ok(ok.success);
});

test('實務模板擋下越界欄位：問題、方法、決策、發現、意涵、限制、下一步、圖、引用（B13、S5）', () => {
  for (const extra of [
    { question: bi('x') }, { approach: bi('x') }, { decisions: [bi('x')] }, { findings: [bi('x')] }, { implication: bi('x') },
    { limitation: bi('x') }, { next: bi('x') }, { figures: ['dome-dots'] }, { citation: { text: 'x' } }, { monthly: [1, 2, 3] },
  ]) {
    const r = PracticeCase.safeParse({ ...practice, ...extra });
    assert.ok(!r.success, `實務模板不該接受 ${Object.keys(extra)[0]}`);
    assert.match(JSON.stringify(r.error?.issues), /實務模板/, '錯誤訊息要說明為什麼');
  }
});

test('實務模板的成果：每條要有 scope、basis（期間、n 或出處）、verified；沒查證也不能漏寫', () => {
  const o = { text: bi('成果'), basis: bi('2024 年'), scope: 'team' as const };
  assert.ok(!PracticeCase.safeParse({ ...practice, outcomes: [o] }).success, '沒有 verified');
  assert.ok(!PracticeCase.safeParse({ ...practice, outcomes: [{ text: o.text, scope: o.scope, verified: false }] }).success, '沒有 basis');
  assert.ok(PracticeCase.safeParse({ ...practice, outcomes: [{ ...o, verified: false }] }).success);
  assert.ok(!PracticeCase.safeParse({ ...practice, outcomes: Array.from({ length: 4 }, () => ({ ...o, verified: false })) }).success, '最多 3 條');
});

test('跨欄位規則：professional 只能用實務模板；role 放不進規格列就要寫 roleSummary（Q-15）', () => {
  const researchData = CaseSchema.parse(research); // 套完預設值的資料（evidence、figures、footnotes）
  const practiceData = CaseSchema.parse(practice);
  assert.deepEqual(caseRuleIssues({ kind: 'professional', role: bi('實習生'), case: practiceData }), []);
  const bad = caseRuleIssues({ kind: 'professional', role: bi('實習生'), case: researchData });
  assert.equal(bad.length, 1);
  assert.deepEqual(bad[0].path, ['case', 'template']);
  const longRole = bi('共同作者：實價登錄清理、地理編碼與距離計算、迴歸', 'Co-author: data cleaning, geocoding & distance, regression');
  assert.equal(caseRuleIssues({ kind: 'project', role: longRole, case: researchData }).length, 1, 'role 24 字寬，超過規格列的 20');
  assert.deepEqual(caseRuleIssues({ kind: 'project', role: longRole, case: { ...researchData, roleSummary: bi('共同作者', 'Co-author') } }), []);
});

/* ───────── Q-11：時間條的獨立策展標示 ───────── */
import { eventLabel } from '../src/lib/plate.ts';
test('時間條：她獨立策展的那一檔標籤後面寫「（獨立策展）」，另一檔不加；顏色以外也有文字', () => {
  assert.equal(eventLabel('多倫多展覽', 'mine', '（獨立策展）'), '多倫多展覽（獨立策展）');
  assert.equal(eventLabel('溫哥華展覽', 'team', '（獨立策展）'), '溫哥華展覽');
});

/* ───────── F-5：英文期別名稱與用詞 ───────── */
test('英文期別名稱全站一致：Planning／Construction halt／Post-restart（study.yaml）', () => {
  const y = readFileSync(new URL('../src/data/dome/study.yaml', import.meta.url), 'utf8');
  assert.match(y, /id: plan, label: \{ zh: 計畫期, en: Planning \}/);
  assert.match(y, /id: halt, label: \{ zh: 停工期, en: Construction halt \}/);
  assert.match(y, /id: operate, label: \{ zh: 復工至營運期, en: Post-restart \}/);
});

test('英文介面字串的大巨蛋區：交易一律 sales（圖說、sample date）', () => {
  const caption = ui.en.dome.caption(180, 178, '15.9');
  assert.match(caption, /home sales/);
  assert.doesNotMatch(caption, /transaction|trade|deal/i);
  assert.match(caption, /dashed ring marks the 2\.5 km sampling radius/, 'F-4：圖說補虛線環＝2.5 km 抽樣半徑');
  assert.match(caption, /distances are unchanged/, 'F-4：距離保持原值寫 unchanged');
  assert.doesNotMatch(caption, /exact/);
  assert.equal(ui.en.dome.byDate, 'by sample date');
});
