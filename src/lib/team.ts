/**
 * 團隊列的文字（J9、D-T17）。團隊列永遠寫她在團隊裡的身分（team.note）；
 * 人數不公開（team.size: 'withheld'）時，後面加明確的字，不留白：中文「（人數不公開）」、英文 " (…)"。
 * 卡片、案例頁規格列共用這一個函式。
 */
import { t, type Bi, type Locale } from '../i18n/locale.ts';

export function teamText(team: { size?: number | 'withheld'; note: Bi }, l: Locale, withheldLabel: string): string {
  const note = t(team.note, l);
  if (team.size !== 'withheld') return note;
  return l === 'zh' ? `${note}（${withheldLabel}）` : `${note} (${withheldLabel})`;
}

/**
 * 團隊作品（CLAUDE.md：一律標「團隊作品＋我的角色」，只寫公開成果和她個人負責的部分）：專案作品，而且團隊不只她一人（人數是數字 > 1、不公開、或還沒填）。
 * 專業工作（KPMG：她是協助的實習生）不標團隊作品；個人作品（team.size: 1）不標。卡片與案例頁頁首共用。
 */
export function isTeamWork(w: { kind: 'project' | 'professional'; team: { size?: number | 'withheld' } }): boolean {
  return w.kind === 'project' && w.team.size !== 1;
}
