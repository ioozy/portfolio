/**
 * robots.txt（TS 3.6）：允許全部，並寫出 sitemap 的網址。預覽版的頁面另外有 <meta name="robots" content="noindex">（Head.astro），不在這裡擋。
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
