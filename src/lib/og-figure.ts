/**
 * og 圖右邊的資料圖縮圖（spec 5.4：資料圖不當主角；AD 6.5）。從作品檔與 graph 的資料取出 og.ts 要畫的東西，
 * 資料與字串和網站上的圖同一份（Plate.astro、DomePlate.astro）：
 *   dome-dots → 180 點（停工期實心）＋圖例；work-types → KPMG 工作類型；stakeholder-dots → 雨山祭的攤位與店家；timeline → 加拿大 77 天。
 * 沒有資料圖（type-only）、或資料還沒查證的頁回傳 undefined：og 圖只有字。
 */
import type { CollectionEntry } from 'astro:content';
import type { Layout } from './dome.ts';
import type { Locale } from '../i18n/locale.ts';
import { ui } from '../i18n/ui.ts';
import { countRows, eventLabel, timelineGeom, PLATE_TYPES } from './plate.ts';
import { pick } from './pending.ts';
import type { OgFigure, OgLens } from './og.ts';

type WorkData = CollectionEntry<'work'>['data'];
interface DomeData {
  layout: Layout;
  stats: { total: number; periods: { id: string; n: number }[] };
  study: { periods: { id: string; label: { zh: string; en?: string } }[] };
}

export function ogFigureOf(d: WorkData, locale: Locale, dome: DomeData): OgFigure | undefined {
  const u = ui[locale];
  const plate = d.plate;
  if (plate.type === 'dome-dots') {
    const halt = dome.stats.periods.find((p) => p.id === 'halt')!;
    const label = pick(dome.study.periods.find((p) => p.id === 'halt')!.label, locale) ?? '';
    const dots = [
      ...dome.layout.dots.map((x) => ({ x: x.x, y: x.y, on: x.period === 'halt' })),
      ...dome.layout.stacks.map((x) => ({ x: x.x, y: x.y, on: x.periods.includes('halt') })),
    ];
    const outer = dome.layout.rings.find((r) => r.m === 2500)?.r ?? dome.layout.size * 0.47;
    // 圖例和首頁點圖同一句（ui.dome.plateLegend）：拆成實心、空心兩項，記號由 og.ts 畫成圓
    const [on, off] = u.dome.plateLegend(label, halt.n, dome.stats.total - halt.n).split('○');
    return { type: 'dots', dots, outer: (outer / dome.layout.size) * 100, legend: { on: on.replace(/^●\s*/, '').trim(), off: off.trim() } };
  }
  if (plate.type === 'work-types' && d.kind === 'professional') {
    const rows = d.workTypes.flatMap((w) => pick(w, locale) ?? []);
    return rows.length ? { type: 'table', caption: u.plate.workTypes, rows } : undefined;
  }
  if (plate.type === 'stakeholder-dots') {
    const list = (d.stakeholders ?? []).filter((x) => x.verified && (PLATE_TYPES as readonly string[]).includes(x.type)); // 未查證的計數不上圖（同 Plate.astro）
    if (!list.length) return undefined;
    const groups = countRows(list, { team: u.meta.team, unverified: '', strict: true, locale }).map((r) => ({ label: u.stakeholder[r.type as keyof typeof u.stakeholder], count: r.count, mark: r.scopeMark }));
    return { type: 'counts', lens: d.lenses[0] as OgLens, groups };
  }
  if (plate.type === 'timeline') {
    const g = timelineGeom(plate.start, plate.end, plate.events);
    const day = (iso: string) => u.timeline.day(+iso.slice(5, 7), +iso.slice(8));
    const events = g.events
      .map((e, i) => ({ x0: e.x0, x1: e.x1, start: e.start, label: eventLabel(`${pick(plate.events[i].label, locale)}　${u.timeline.range(+e.start.slice(5, 7), +e.start.slice(8), +e.end.slice(8))}`, plate.events[i].scope, u.soloCurated) }))
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(({ x0, x1, label }) => ({ x0, x1, label }));
    return { type: 'timeline', total: u.timeline.days(g.days), from: day(plate.start), to: day(plate.end), events };
  }
  return undefined;
}
