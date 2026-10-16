/**
 * 反向連結與所有衍生資料，只在這裡算一次（TS 2.4、spec 9.1）。頁面只讀結果。
 * 新增一個作品檔，Index、視角件數、工具反向連結、案例頁的上下件都會自動更新。
 */
import { statSync } from 'node:fs';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { STRICT, asOf } from './env.ts';
import { validate, layout, stats, hitsReport, FACTS, DomeError, type Tx, type LabelText } from './dome.ts';
import { ui } from '../i18n/ui.ts';
import { lines } from './text.ts';
import { meters, km } from '../i18n/format.ts';
import { LOCALES } from '../i18n/locale.ts';
import { collectIssues, assertIntegrity } from './integrity.ts';
import { buildStrata } from './strata.ts';
import { pendingUiKeys } from '../i18n/ui.ts';

export type Work = CollectionEntry<'work'>;
export type Tool = CollectionEntry<'tools'>;
export const LENSES = ['place', 'people', 'story'] as const;
export type LensId = (typeof LENSES)[number];

/** 工具組的順序：不動產分析排第一（spec 6.7），其後依 AD 5.8 */
const GROUP_ORDER = ['re-analysis', 'data', 'design', 'collab', 'marketing', 'ai-build'] as const;

const byStartDesc = (a: Work, b: Work) => b.data.period.start.localeCompare(a.data.period.start);
const byIndex = (a: Work, b: Work) =>
  (a.data.indexOrder ?? Infinity) - (b.data.indexOrder ?? Infinity) || byStartDesc(a, b);
const byFeaturedThenStartDesc = (a: Work, b: Work) =>
  (a.data.featured ?? Infinity) - (b.data.featured ?? Infinity) || byStartDesc(a, b);

function fileKB(publicPath: string): number | undefined {
  try {
    return Math.round(statSync(`public${publicPath}`).size / 1024);
  } catch {
    return undefined;
  }
}

let memo: ReturnType<typeof build> | undefined;
export const graph = () => (memo ??= build());

async function build() {
  const works = (await getCollection('work')).filter((w) => !(STRICT && w.data.draft));
  const [tools, roles, strataEntries, me, study, tx] = await Promise.all([
    getCollection('tools'),
    getCollection('roles'),
    getCollection('strata'),
    getEntry('profile', 'me'),
    getEntry('domeStudy', 'study'),
    getCollection('domeTx'),
  ]);
  if (!me) throw new Error('src/data/profile.yaml 需要一筆 id: me');
  if (!study) throw new Error('src/data/dome/study.yaml 需要一筆 id: study');

  const featured = works.filter((w) => w.data.featured).sort((a, b) => a.data.featured! - b.data.featured!);
  const index = works.filter((w) => !w.data.featured).sort(byIndex);

  // 反向連結：tool → works；沒有作品佐證的工具自動隱藏（spec 6.7）
  const usesByTool = new Map(tools.map((t) => [t.id, [] as Work[]]));
  for (const w of works) for (const ref of w.data.tools) usesByTool.get(ref.id)?.push(w);
  for (const list of usesByTool.values()) list.sort(byFeaturedThenStartDesc);
  const hidden = tools.filter((t) => !usesByTool.get(t.id)!.length);
  if (hidden.length) console.warn(`[graph] E-INT-18 工具沒有作品佐證，已隱藏：${hidden.map((t) => t.id).join('、')}`);
  const toolGroups = GROUP_ORDER.map((group) => ({
    group,
    tools: tools.filter((t) => t.data.group === group && usesByTool.get(t.id)!.length).sort((a, b) => a.data.order - b.data.order),
  })).filter((g) => g.tools.length);

  // 視角件數只算精選（篩選只作用在精選，spec 6.4）
  const lensCount = Object.fromEntries(LENSES.map((l) => [l, featured.filter((w) => w.data.lenses.includes(l)).length])) as Record<LensId, number>;

  // 大巨蛋：資料檢查任何模式都失敗（E-DOME-xx）
  const rows = validate(tx.map((e) => e.data as Tx));
  for (const p of study.data.periods) {
    if (p.expectedN !== FACTS.n[p.id]) throw new DomeError('E-DOME-01', `study.yaml 的 ${p.id} expectedN 是 ${p.expectedN}，應為 ${FACTS.n[p.id]}`);
  }
  // 標籤寬度取中英較寬者，兩種語言共用同一套位置（Q-09）
  const texts: LabelText[] = LOCALES.map((l) => {
    const u = ui[l].dome;
    return { center: u.center, nearest: (m) => u.nearest(meters(m)), farthest: (m) => u.farthest(meters(m)), ring: km, sampling: lines(u.sampling) };
  });
  const dome = { layout: layout(rows, undefined, texts), stats: stats(rows), study: study.data };
  // 每個圖寬、每個標籤壓到幾個點（R-04 的驗收）；放不下的問題由 integrity 以 E-DOME-03 回報
  for (const line of hitsReport(dome.layout)) console.log(`[dome] ${line}`);

  const now = asOf();
  const strata = buildStrata(strataEntries, roles, now);

  const issues = collectIssues({
    works,
    roles,
    strata: strataEntries,
    profile: me.data,
    study: study.data,
    uiPending: pendingUiKeys(),
    domeProblems: dome.layout.problems,
    today: new Date().toISOString().slice(0, 10),
  });
  assertIntegrity(issues, STRICT);

  return {
    works,
    featured,
    index,
    toolGroups,
    usesByTool,
    toolsById: new Map(tools.map((t) => [t.id, t])),
    lensCount,
    roles,
    strata,
    dome,
    profile: me.data,
    asOf: now,
    resumeKB: { zh: fileKB(me.data.resume.zh), en: fileKB(me.data.resume.en) },
    issues,
  };
}

/** 精選作品的上一件／下一件（循環，AD 4.6） */
export function neighbours(featured: Work[], w: Work): { prev: Work; next: Work } | undefined {
  const i = featured.findIndex((f) => f.id === w.id);
  if (i < 0) return undefined;
  const n = featured.length;
  return { prev: featured[(i - 1 + n) % n], next: featured[(i + 1) % n] };
}
