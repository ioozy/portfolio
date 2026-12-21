import { defineConfig } from 'astro/config';
import cjkSubset from './integrations/cjk-subset.ts';
import site from './site.config.ts';

// TS 1.6。字型（spec 3.2）：中文標題字由 cjk-subset 在 build 時依實際用字子集化；西文字型是 scripts/make-latin-fonts.ts 事先做好的 woff2，
// @font-face 在 src/styles/fonts.css（手寫，不用 Astro Fonts API：它把泛用字族塞進字族變數，會排在中文標題字前面，而且中文頁字面要精確的 unicode-range，R-02）。
export default defineConfig({
  site: 'https://ritachen.vercel.app', // D-C14：Vercel 免費子網域；部署時名稱被占用就依序改 rita-chen、ioozy（同步改 scripts/check-head.ts 的 SITE）
  integrations: [cjkSubset({ enabled: site.fonts.cjkSubset })],
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  // D-C236：8 KB 以下的 CSS 直接寫進 HTML（Astro 預設 4 KB），首頁少兩個算繪阻斷的樣式表請求（Base、PhotoSlot 約 7 KB）。其他資產照 Vite 預設
  vite: { build: { assetsInlineLimit: (file: string, content: Buffer) => (file.endsWith('.css') ? content.length < 8192 : undefined) } },
  prefetch: false, // 使用 Head.astro 的 Speculation Rules（spec §11、TS 4.5）
  markdown: { syntaxHighlight: false }, // 作品檔只有 frontmatter；Shiki 的 inline style 和 CSP 不相容
  security: {
    // Astro 會替 inline script 與 style 算 hash；實作時避免在 HTML 寫 style="" 屬性（TS 1.6）。
    // 'self'：Vercel Web Analytics 的 script 是同網域（spec 14、P-14）。
    // 「索取履歷」表單（D-C16）：只允許表單送到 docs.google.com，隱藏 iframe 只能載入 docs.google.com；其他來源不放寬。vercel.json 的 header 是同一組。
    csp: {
      scriptDirective: { resources: ["'self'", "'inline-speculation-rules'"] },
      directives: ["form-action 'self' https://docs.google.com", 'frame-src https://docs.google.com'],
    },
  },
});
