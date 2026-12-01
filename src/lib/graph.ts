/**
 * 反向連結與所有衍生資料，只在這裡算一次（TS 2.4、spec 9.1）。頁面只讀結果。
 * 新增一個作品檔，Index、作品分組、案例頁的上下件都會自動更新。
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { STRICT, asOf } from './env.ts';
import { validate, layout, stats, hitsReport, FACTS, DomeError, type Tx, type LabelText } from './dome.ts';
import { ui } from '../i18n/ui.ts';
import { lines } from './text.ts';
import { meters, km } from '../i18n/format.ts';
import { LOCALES } from '../i18n/locale.ts';
import { collectIssues, assertIntegrity } from './integrity.ts';
import site from '../../site.config';
import { pendingUiKeys } from '../i18n/ui.ts';

export type Work = CollectionEntry<'work'>;
export type Tool = CollectionEntry<'tools'>;
export type Project = CollectionEntry<'projects'>;
/** 首頁作品分組的順序（D-C29：不動產分析｜溝通與企劃；取代視角篩選）。精選作品都要有 group（integrity E-INT-39） */
export const WORK_GROUPS = ['realestate', 'communication', 'code'] as const; // D-C175（委託人 2026-12-01）：第三組「程式專案」放 GitHub 上的專案
export type WorkGroup = (typeof WORK_GROUPS)[number];

/** 工具組的順序：不動產分析排第一（spec 6.7），其後依用途（D-C66） */
const GROUP_ORDER = ['re-analysis', 'data', 'docs', 'design', 'collab', 'ai'] as const;

const byStartDesc = (a: Work, b: Work) => b.data.period.start.localeCompare(a.data.period.start);
const byIndex = (a: Work, b: Work) =>
  (a.data.indexOrder ?? Infinity) - (b.data.indexOrder ?? Infinity) || byStartDesc(a, b);

let memo: ReturnType<typeof build> | undefined;
export const graph = () => (memo ??= build());

async function build() {
  const works = (await getCollection('work')).filter((w) => !(STRICT && w.data.draft));
  const [tools, roles, me, study, tx, form, projectEntries] = await Promise.all([
    getCollection('tools'),
    getCollection('roles'),
    getEntry('profile', 'me'),
    getEntry('domeStudy', 'study'),
    getCollection('domeTx'),
    getEntry('resumeForm', 'form'),
    getCollection('projects'),
  ]);
  if (!me) throw new Error('src/data/profile.yaml 需要一筆 id: me');
  if (!study) throw new Error('src/data/dome/study.yaml 需要一筆 id: study');
  if (!form) throw new Error('src/data/resume-form.yaml 需要一筆 id: form');

  const featured = works.filter((w) => w.data.featured).sort((a, b) => a.data.featured! - b.data.featured!);
  const index = works.filter((w) => !w.data.featured).sort(byIndex);

  // 首頁「方法與工具」：依用途一行一組，tools.yaml 的工具全部列出（D-C66：委託人給的清單；原本只列有作品佐證的工具、底下反查作品，N-9，委託人覺得分不清標題與內容）
  const toolGroups = GROUP_ORDER.map((group) => ({
    group,
    tools: tools.filter((t) => t.data.group === group).sort((a, b) => a.data.order - b.data.order),
  })).filter((g) => g.tools.length);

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
  // 專案頁（D-C107）：依作品分組、照 order 排；作品沒有案例頁時不輸出（integrity E-INT-40 擋）
  const projects = [...projectEntries].sort((a, b) => a.data.order - b.data.order);
  const projectsOf = (w: Work) => projects.filter((p) => p.data.parent === w.id && w.data.page);

  const issues = collectIssues({
    works,
    roles,
    tools,
    projects,
    profile: me.data,
    study: study.data,
    uiPending: pendingUiKeys(),
    domeProblems: dome.layout.problems,
    resumeForm: form.data,
    resumeRequestUrl: site.resumeRequestUrl,
    today: new Date().toISOString().slice(0, 10),
  });
  assertIntegrity(issues, STRICT);

  return {
    works,
    featured,
    index,
    toolGroups,
    toolsById: new Map(tools.map((t) => [t.id, t])),
    roles,
    projects,
    projectsOf,
    dome,
    profile: me.data,
    asOf: now,
    resumeForm: form.data,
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
