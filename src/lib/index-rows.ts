/**
 * 「其他作品」表的列（spec 6.6；IndexTable.astro 與測試共用）。純函式。
 * 規則（審查 IA#1、HR#3）：
 *   - 沒有標題的作品整列不輸出；
 *   - 角色格：團隊作品寫「團隊作品：{我的角色}」，角色待補（或這個語言沒有）就沒有這一格的字；
 *   - 年份：期間還沒查證（verified: false）就不印年份，也不印〔未查證〕；
 *   - 成果：未查證的不印；團隊成果後面緊貼「（團隊）」。
 */
import type { Locale } from '../i18n/locale.ts';
import { pick } from './pending.ts';
import { indexRole, teamMark } from './team.ts';

export interface IndexRowInput {
  id: string;
  data: {
    kind: 'project' | 'professional';
    title: { zh: string; en?: string };
    role: { zh: string; en?: string };
    team: { size?: number | 'withheld' };
    period: { start: string; verified: boolean };
    outcome?: { text: { zh: string; en?: string }; scope: 'mine' | 'team'; verified: boolean };
  };
}

export interface IndexRow<T> {
  work: T;
  title: string;
  year: string;
  role?: string;
  outcome?: string;
}

export function indexRows<T extends IndexRowInput>(works: T[], l: Locale, x: { teamTagShort: string; team: string }): IndexRow<T>[] {
  return works.flatMap((w) => {
    const title = pick(w.data.title, l);
    if (!title) return [];
    const role = pick(w.data.role, l);
    const o = w.data.outcome;
    const outcome = o && o.verified ? pick(o.text, l) : undefined;
    return [{
      work: w,
      title,
      year: w.data.period.verified ? w.data.period.start.slice(0, 4) : '',
      role: role && indexRole(w.data, role, l, x.teamTagShort),
      outcome: outcome && `${outcome}${o!.scope === 'team' ? teamMark(l, x.team) : ''}`,
    }];
  });
}
