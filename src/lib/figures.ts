/**
 * 案例頁的圖表編號（spec 7：圖號只在案例頁使用，每一個都要在內文中被引用）。純函式；Case.astro 與 integrity.ts 共用。
 * 編號依「在頁面上出現的順序」，不依 case.figures 陣列的寫法（故事線 N-6 之後：圖 1 與表 1 在「方法」，圖 2 在「發現」）。
 */
export type FigureId = 'dome-dots' | 'period-effects';

/** 頁面上由前到後的位置（研究模板：方法 → 發現） */
export const PAGE_ORDER: readonly FigureId[] = ['dome-dots', 'period-effects'];

export interface FigureNumbers {
  /** 圖號；沒放這張圖就沒有這個鍵 */
  fig: Partial<Record<FigureId, number>>;
  /** 表號：只有點圖附表 1（距離帶 × 時期） */
  tab: Partial<Record<FigureId, number>>;
}

export function figureNumbers(figures: readonly string[]): FigureNumbers {
  const out: FigureNumbers = { fig: {}, tab: {} };
  let f = 0, t = 0;
  for (const id of PAGE_ORDER) {
    if (!figures.includes(id)) continue;
    out.fig[id] = ++f;
    if (id === 'dome-dots') out.tab[id] = ++t;
  }
  return out;
}

/** 內文要引用的字：點圖＝圖 n、表 n；時期效果＝圖 n（中文頁的寫法，integrity E-INT-16 掃中文欄位） */
export function requiredRefs(figures: readonly string[]): string[] {
  const n = figureNumbers(figures);
  return PAGE_ORDER.filter((id) => n.fig[id]).flatMap((id) => (id === 'dome-dots' ? [`圖 ${n.fig[id]}`, `表 ${n.tab[id]}`] : [`圖 ${n.fig[id]}`]));
}
