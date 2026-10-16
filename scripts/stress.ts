/**
 * 字數上限壓力測試的內容（M10、spec §10、Q-24）：用「最長」與「最短」兩組內容各產生一份作品檔，寫到 .stress/。
 *   max：每個欄位剛好到上限。中文用全形「國」（顯示寬度 1），英文用 'Housing market ' 重複後截斷（接近真實英文的字寬）。
 *   min：最短的真實內容。2 字的動作、只有一條的決策與發現、所有選填欄都空著（沒有 roleSummary、origin、implication、metrics、tools…）。
 * 用法（兩組各 build 到自己的資料夾，不覆蓋 dist）：
 *   node scripts/stress.ts
 *   STRESS=max npx astro build --outDir .stress/dist-max
 *   STRESS=min npx astro build --outDir .stress/dist-min
 *   node scripts/stress-check.mjs      在 320／375／768／1440 檢查水平捲動與單字孤行，並截圖
 * 預覽版的內容檢查會警告（滿版內容不是正式內容），不影響這個測試。
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { L, type Limit } from '../src/lib/limits.ts';

type Mode = 'max' | 'min';

const zhMax = (n: number) => '國'.repeat(Math.floor(n)) + (n % 1 ? 'a' : '');
/** 'Housing market ' 重複後截斷；最後一個字元若是空格就換成字母，長度剛好 n（不會產生一長串不能斷行的字母） */
const enMax = (n: number) => 'Housing market '.repeat(30).slice(0, n).replace(/ $/, 'x');
const max = (l: Limit) => ({ zh: zhMax(l.zh), en: l.enUnit === 'width' ? zhMax(l.en) : enMax(l.en) });

/** 最短的真實內容：每個欄位一個實際會寫的短字串（中英各一） */
const SHORT = {
  title: { zh: '雨山祭', en: 'Yushan' },
  headline: { zh: '價低約一成', en: 'About 10% lower' },
  dek: { zh: '研究臺北大巨蛋周邊房價。', en: 'A study of housing prices near the Taipei Dome.' },
  role: { zh: '組長', en: 'Team lead' },
  team: { zh: '5 人', en: '5 people' },
  label: { zh: '樣本', en: 'Sample' },
  place: { zh: '臺北', en: 'Taipei' },
  one: { zh: '迴歸', en: 'Regression' },
  short: { zh: '清理', en: 'Cleaning' },
  line: { zh: '未設對照區', en: 'No control area' },
  sentence: { zh: '用特徵價格模型比較三個時期。', en: 'Compared three periods with a hedonic model.' },
};

const pick = (mode: Mode, l: Limit, short: { zh: string; en: string }) => (mode === 'max' ? max(l) : short);

function work(mode: Mode, n: number, template: 'research' | 'practice') {
  const M = (l: Limit, s: { zh: string; en: string }) => pick(mode, l, s);
  const myPart = [M(L.myPart, SHORT.one), M(L.myPart, SHORT.short), M(L.myPart, SHORT.one)];
  const common = { myPart, ...(mode === 'max' ? { roleSummary: max(L.specValue), origin: max(L.specValue) } : {}) };
  const kase =
    template === 'research'
      ? {
          template, ...common,
          question: M(L.question, SHORT.sentence), approach: M(L.approach, SHORT.sentence),
          decisions: mode === 'max' ? [max(L.decision), max(L.decision), max(L.decision)] : [SHORT.one],
          findings: mode === 'max' ? [max(L.finding), max(L.finding), max(L.finding)] : [SHORT.sentence],
          ...(mode === 'max' ? { implication: max(L.implication) } : {}),
          limitation: M(L.oneLine, SHORT.line), next: M(L.oneLine, SHORT.line),
        }
      : {
          template, ...common,
          situation: M(L.situation, SHORT.sentence),
          ...(mode === 'max' ? { outcomes: [1, 2, 3].map(() => ({ text: max(L.oneLine), basis: max(L.basis), scope: 'team', verified: true, source: 'stress' })) } : {}),
        };
  return {
    kind: 'project',
    title: M(L.title, SHORT.title), headline: M(L.headline, SHORT.headline), dek: M(L.dek, SHORT.dek),
    period: { start: '2025-01', end: '2025-12', verified: true }, context: 'research', lenses: mode === 'max' ? ['place', 'people', 'story'] : ['place'],
    role: M(L.role, SHORT.role), team: { size: 5, note: M(L.team, SHORT.team) },
    metrics: mode === 'max' ? [1, 2, 3].map(() => ({ value: '1,234', unit: max({ zh: 4, en: 12 }), label: max(L.metricLabel), scope: 'mine', verified: true, source: 'stress' })) : [],
    locations: [{ name: M(L.specValue, SHORT.place), city: 'Taipei', country: 'TW', precision: 'city' }],
    featured: n, page: true, case: kase,
    ...(n <= 3 ? { cover: { figure: M(L.coverFigure, { zh: '1 篇', en: '1 paper' }), role: M(L.coverRole, SHORT.role), ...(mode === 'max' ? { note: max(L.coverNote) } : {}) } } : {}),
  };
}

for (const mode of ['max', 'min'] as const) {
  const dir = `.stress/${mode}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const write = (name: string, v: unknown) => writeFileSync(`${dir}/${name}.md`, `---\n${JSON.stringify(v, null, 1)}\n---\n`);
  // No.1 是大巨蛋點圖；No.4、No.5 用實務模板，其餘用研究模板
  for (const n of [1, 2, 3, 4, 5]) {
    const w = work(mode, n, n >= 4 ? 'practice' : 'research');
    write(`${mode}-${n}`, n === 1 ? { ...w, plate: { type: 'dome-dots' }, case: { ...w.case, figures: ['dome-dots'] } } : w);
  }
  const idx = work(mode, 0, 'research');
  write(`${mode}-index`, { ...idx, featured: undefined, page: false, case: undefined, cover: undefined, outcome: { text: pick(mode, L.outcome, SHORT.label), scope: 'mine', verified: true, source: 'stress' } });
  console.log(`寫好 ${dir}/（6 件）：${mode === 'max' ? '每個欄位剛好到上限' : '最短的真實內容、選填欄全空'}`);
}
