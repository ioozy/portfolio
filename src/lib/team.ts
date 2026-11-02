/**
 * 團隊列的文字（J9、D-T17）。團隊列永遠寫她在團隊裡的身分（team.note）；
 * 人數不公開（team.size: 'withheld'）時，後面加明確的字，不留白：中文「（人數不公開）」、英文 " (…)"。
 * 案例頁（withDetail）在身分後面補 team.detail（例：雨山祭「雨山祭活動組：組員 9 人，與另一位活動組長共同帶領」，審查 IA#8）。
 * 該語言的 note 還是待補（或缺英文）時回傳 undefined：呼叫端整列不輸出（待補不上畫面，HR#3）。
 * 卡片、案例頁規格列共用這一個函式。
 */
import type { Bi, Locale } from '../i18n/locale.ts';
import { pick } from './pending.ts';

type Team = { size?: number | 'withheld'; note: Partial<Bi>; detail?: Partial<Bi> };

export function teamText(team: Team, l: Locale, withheldLabel: string, withDetail = false): string | undefined {
  const note = pick(team.note, l);
  if (!note) return undefined;
  const detail = withDetail ? pick(team.detail, l) : undefined;
  const head = detail ? `${note}${l === 'zh' ? '：' : ': '}${detail}` : note;
  if (team.size !== 'withheld') return head;
  return l === 'zh' ? `${head}（${withheldLabel}）` : `${head} (${withheldLabel})`;
}

/**
 * 團隊作品（CLAUDE.md：一律標「團隊作品＋我的角色」，只寫公開成果和她個人負責的部分）：專案作品，而且團隊不只她一人（人數是數字 > 1、不公開、或還沒填）。
 * 專業工作（KPMG：她是協助的實習生）不標團隊作品；個人作品（team.size: 1）不標。卡片、案例頁頁首、其他作品的角色欄共用。
 */
export function isTeamWork(w: { kind: 'project' | 'professional'; team: { size?: number | 'withheld' } }): boolean {
  return w.kind === 'project' && w.team.size !== 1;
}

/** 「（團隊）」／" (team)"：團隊成果的標記，緊貼在數字、動作、成果後面（D-C05）。label 是介面字串的「團隊」／“Team” */
export const teamMark = (l: Locale, label: string): string => (l === 'zh' ? `（${label}）` : ` (${label.toLowerCase()})`);

/** 其他作品的角色格（審查 IA#1，CLAUDE.md：團隊作品一律標「團隊作品＋我的角色」）：「團隊作品：主責實價登錄章節」；個人作品與專業工作只寫角色 */
export function indexRole(w: { kind: 'project' | 'professional'; team: { size?: number | 'withheld' } }, role: string, l: Locale, teamTagShort: string): string {
  return isTeamWork(w) ? `${teamTagShort}${l === 'zh' ? '：' : ': '}${role}` : role;
}
