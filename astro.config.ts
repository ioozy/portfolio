import { defineConfig } from 'astro/config';

// TS 1.6。中文標題字子集化（cjk-subset）與 Astro Fonts API 等字型檔進來後再接上（spec 3.2）。
export default defineConfig({
  site: 'https://chuyunchen.com', // 暫定（TS 1.6）；網域待委託人確認（spec 14）
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: false, // 改用 Speculation Rules（spec 11、TS 4.5）
  markdown: { syntaxHighlight: false }, // 作品檔只有 frontmatter；Shiki 的 inline style 和 CSP 不相容
  security: {
    // Astro 會替 inline script 與 style 算 hash；實作時避免在 HTML 寫 style="" 屬性（TS 1.6）。
    // 'self'：Vercel Web Analytics 的 script 是同網域（spec 14、P-14）。
    csp: { scriptDirective: { resources: ["'self'"] } },
  },
});
