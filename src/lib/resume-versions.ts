/**
 * 公開履歷的四個版本（D-C227，委託人 2026-12-12）：主線兩版（不動產估價與顧問、不動產研究與投資）在前，備選兩版（商業分析、商務開發與行銷）在後。
 * PDF 與縮圖由 scripts/resume-pdf.ts 從 resume-src/resumes.ts 產生；檔名 public/resume/Rita-Chen-Resume-{file}-{ZH,EN}.pdf。
 * tint：首頁縮圖的膠帶與版本名底線色（--h3 薄荷、--h4 天藍、--h5 淡紫、--h2 黃）；star：縮圖角落星星的顏色。
 */
export const RESUME_VERSIONS = [
  { key: 'valuation', file: 'Valuation', tint: 'mint', star: 'blue' },
  { key: 'research', file: 'Research', tint: 'sky', star: 'pink' },
  { key: 'business', file: 'Business', tint: 'lavender', star: 'blue' },
  { key: 'bd', file: 'BD', tint: 'yellow', star: 'pink' },
] as const;

export type ResumeKey = (typeof RESUME_VERSIONS)[number]['key'];

export const resumePdf = (file: string, lang: 'ZH' | 'EN') => `/resume/Rita-Chen-Resume-${file}-${lang}.pdf`;

export const RESUME_PDFS = RESUME_VERSIONS.flatMap((v) => [resumePdf(v.file, 'ZH'), resumePdf(v.file, 'EN')]);
