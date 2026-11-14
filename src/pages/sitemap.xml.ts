/**
 * sitemap.xml（TS 3.6）：列出所有公開頁面（中英首頁、每件有案例頁的作品、作品底下的專案頁 D-C107），每個 <url> 附中文、英文與 x-default（＝英文，同 Head.astro）三個 alternate。
 * 網址由 astro.config.ts 的 site 算出；開發頁（/dev/）、404 不列。
 */
import type { APIRoute } from 'astro';
import { graph } from '~/lib/graph';
import { LOCALES, localePath, hreflang, type Locale } from '~/i18n/locale';

export const GET: APIRoute = async ({ site }) => {
  const { works, projectsOf } = await graph();
  const paths = ['/', '/about/', '/build-log/', ...works.filter((w) => w.data.page).flatMap((w) => [`/work/${w.id}/`, ...projectsOf(w).map((p) => `/work/${w.id}/${p.id}/`)])];
  const abs = (l: Locale, p: string) => new URL(localePath(l, p), site).href;
  const alt = (p: string) =>
    [...LOCALES.map((l) => `<xhtml:link rel="alternate" hreflang="${hreflang[l]}" href="${abs(l, p)}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${abs('en', p)}"/>`].join('');
  const urls = paths.flatMap((p) => LOCALES.map((l) => `<url><loc>${abs(l, p)}</loc>${alt(p)}</url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
