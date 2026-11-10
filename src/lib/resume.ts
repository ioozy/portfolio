/**
 * 「下載履歷」按鈕的目標。預設連到首頁的公開履歷區塊（#resume）；
 * 客製表單由首頁的 #resume-request 連結開啟；site.config.ts 的 resumeRequestUrl 只供表單檢查使用。
 */
import { localePath, type Locale } from '../i18n/locale.ts';

export const RESUME_ANCHOR = 'resume';

export function resumeLink(l: Locale): { href: string; external: boolean } {
  return { href: `${localePath(l, '/')}#${RESUME_ANCHOR}`, external: false };
}
