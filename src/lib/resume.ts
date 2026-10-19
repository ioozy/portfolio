/**
 * 「索取履歷」按鈕的目標（D-C10、D-C16）。履歷 PDF 不公開放在網頁上，所以全站沒有 PDF 連結。
 * 預設連到首頁的「索取履歷」區塊（#resume-request，用網站自己的表單，背後送到委託人的 Google 表單）；
 * site.config.ts 的 resumeRequestUrl 填了網址，才改連到那個外部表單。頂列、頁尾、404 共用這一個函式。
 */
import site from '../../site.config.ts';
import { localePath, type Locale } from '../i18n/locale.ts';

export const RESUME_ANCHOR = 'resume-request';

export function resumeLink(l: Locale, requestUrl: string = site.resumeRequestUrl): { href: string; external: boolean } {
  const url = requestUrl.trim();
  return url ? { href: url, external: true } : { href: `${localePath(l, '/')}#${RESUME_ANCHOR}`, external: false };
}
