/**
 * build 模式（TS 1.5、2.7）。
 * - STRICT：正式版（VERCEL_ENV=production）或 STRICT=1。誠信檢查的 error 一律讓 build 失敗。
 * - 其他：開發與預覽只警告，頁面加 noindex。
 * - AS_OF：Now 列與地層的「現在」，預設 build 當月；可用 AS_OF=2027-03 預覽未來的樣子（TS 2.5）。
 */
export const PRODUCTION = process.env.VERCEL_ENV === 'production';
export const STRICT = PRODUCTION || process.env.STRICT === '1';

export function asOf(): string {
  if (process.env.AS_OF) return process.env.AS_OF;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
