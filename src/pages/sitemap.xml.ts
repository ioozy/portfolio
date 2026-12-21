/**
 * sitemap.xml（TS 3.6）：列出所有公開頁面（中英首頁、每件有案例頁的作品、作品底下的專案頁 D-C107），每個 <url> 附中文、英文與 x-default（＝英文，同 Head.astro）三個 alternate。
 * 網址由 astro.config.ts 的 site 算出；開發頁（/dev/）、404 不列。
 * D-C235：每個 <url> 加 <priority>：首頁 1.0；核心作品（大巨蛋、KPMG）0.9；其他作品頁 0.7；關於我 0.6；專案頁 0.5；製作說明 0.3。
 *   Google 不讀 priority，Bing 等其他搜尋引擎可能參考；作品頁之間的相對重要性也寫在這裡，方便日後調整。
 * D-C164：每個 <url> 加 <lastmod>＝那一頁內容檔最後一次 commit 的日期（lib/lastmod.ts；不確定時不寫）。中英兩頁用同一組內容檔，日期相同。
 */
import type { APIRoute } from 'astro';
import { graph } from '~/lib/graph';
import { LOCALES, localePath, hreflang, type Locale } from '~/i18n/locale';
import { lastCommitDate } from '~/lib/lastmod';

export const GET: APIRoute = async ({ site }) => {
  const { works, projectsOf } = await graph();
  // 每一頁的網址與它的內容檔：首頁＝全部作品與資料；作品頁＝作品檔＋底下的專案檔（作品頁畫專案資料夾）；專案頁＝專案檔
  // ui.ts 是每一頁都有的畫面文字（頂列、選單、小標），每頁都算；大巨蛋的資料（點圖、期別）算在大巨蛋頁與首頁
  const UI = 'src/i18n/ui.ts';
  const DOME = 'src/data/dome';
  const PORTRAIT = 'src/assets/photos/cover-portrait.jpg';
  const pages: { path: string; sources: string[] }[] = [
    { path: '/', sources: ['src/content/work', 'src/content/projects', 'src/data/profile.yaml', 'src/data/tools.yaml', 'src/data/roles.yaml', 'src/data/resume-form.yaml', DOME, PORTRAIT, UI] },
    { path: '/about/', sources: ['src/data/about.ts', 'src/data/profile.yaml', PORTRAIT, UI] },
    { path: '/build-log/', sources: ['src/data/build-log.ts', UI] },
    ...works.filter((w) => w.data.page).flatMap((w) => [
      { path: `/work/${w.id}/`, sources: [`src/content/work/${w.id}.md`, ...projectsOf(w).map((p) => `src/content/projects/${p.id}.md`), ...(w.id === 'taipei-dome' ? [DOME] : []), UI] },
      ...projectsOf(w).map((p) => ({ path: `/work/${w.id}/${p.id}/`, sources: [`src/content/projects/${p.id}.md`, UI] })),
    ]),
  ];
  const paths = pages.map((x) => x.path);
  const CORE = new Set(['/work/taipei-dome/', '/work/kpmg-advisory/']);
  const priority = (p: string) => (p === '/' ? '1.0' : CORE.has(p) ? '0.9' : p === '/about/' ? '0.6' : p === '/build-log/' ? '0.3' : /^\/work\/[^/]+\/$/.test(p) ? '0.7' : '0.5');
  const lastmod = new Map(pages.map((x) => [x.path, lastCommitDate(x.sources)]));
  const abs = (l: Locale, p: string) => new URL(localePath(l, p), site).href;
  const alt = (p: string) =>
    [...LOCALES.map((l) => `<xhtml:link rel="alternate" hreflang="${hreflang[l]}" href="${abs(l, p)}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${abs('en', p)}"/>`].join('');
  const mod = (p: string) => { const d = lastmod.get(p); return d ? `<lastmod>${d}</lastmod>` : ''; };
  const urls = paths.flatMap((p) => LOCALES.map((l) => `<url><loc>${abs(l, p)}</loc>${mod(p)}<priority>${priority(p)}</priority>${alt(p)}</url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
