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
