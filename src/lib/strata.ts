/**
 * 經歷地層的資料（spec 6.5：一層一列，只做 rows 模式）。
 * 輸入：strata.yaml（層，由新到舊）、roles.yaml（期間）。
 * 輸出：每層的期間、預設月份的讀數；桌面的 SVG 幾何與尺規還沒實作。
 * 還沒有角色的層，期間顯示「待補」，不畫進時間軸。
 */
import type { CollectionEntry } from 'astro:content';

type Stratum = CollectionEntry<'strata'>;
type Role = CollectionEntry<'roles'>;

export interface Span {
  start: string;
  end: string;
  verified: boolean;
}

export interface Layer {
  id: string;
  data: Stratum['data'];
  spans: Span[];
  /** 連到哪件作品（slug） */
  link?: string;
}

export interface StrataModel {
  layers: Layer[];
  /** 時間窗（spec 6.5：60 個月） */
  window: { start: string; end: string };
  activeAt: (ym: string) => Layer[];
}

const WINDOW_MONTHS = 60;

function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
}

export function buildStrata(strata: Stratum[], roles: Role[], asOf: string): StrataModel {
  const layers = [...strata].sort((a, b) => a.data.order - b.data.order).map((s): Layer => {
    const spans = roles
      .filter((r) => r.data.stratum?.id === s.id && r.data.period.start <= asOf) // 未來的經歷不畫進地層（TS 2.5）
      .map((r) => ({ start: r.data.period.start, end: r.data.period.end === 'present' ? asOf : r.data.period.end, verified: r.data.period.verified }))
      .sort((a, b) => a.start.localeCompare(b.start));
    return { id: s.id, data: s.data, spans, link: s.data.link?.id };
  });
  return {
    layers,
    window: { start: addMonths(asOf, -(WINDOW_MONTHS - 1)), end: asOf },
    activeAt: (ym) => layers.filter((l) => l.spans.some((p) => p.start <= ym && ym <= p.end)),
  };
}
