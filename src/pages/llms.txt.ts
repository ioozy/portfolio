/**
 * llms.txt（D-C85）：給 AI 工具讀的純文字簡介，內容全部來自網站已有的字（src/lib/llms.ts）。
 * 作品：精選作品中有案例頁的，照精選編號；網址由 astro.config.ts 的 site 算出。
 */
import type { APIRoute } from 'astro';
import { graph } from '~/lib/graph';
import { LOCALES, localePath, other, type Locale } from '~/i18n/locale';
import { ui } from '~/i18n/ui';
import { homeMeta } from '~/lib/seo';
import { seekingOf } from '~/lib/now';
import { isTeamWork } from '~/lib/team';
import { pick, displayTitle } from '~/lib/pending';
import { llmsText, type LlmsSide } from '~/lib/llms';

export const GET: APIRoute = async ({ site }) => {
  const g = await graph();
  const p = g.profile;
  const abs = (l: Locale, path: string) => new URL(localePath(l, path), site).href;
  const end = (s: string, l: Locale) => (/[。.]$/.test(s) ? s : s + (l === 'zh' ? '。' : '.'));
  const sideOf = (l: Locale): LlmsSide => {
    const u = ui[l];
    const { seeking, available } = seekingOf(p, l);
    const edu = p.education && [pick(p.education.value, l), pick(p.education.note, l)].flatMap((s) => (s ? [end(s, l)] : [])).join(l === 'zh' ? '' : ' ');
    return {
      summary: homeMeta(l, { name: pick(p.name, l)!, claim: pick(p.claim, l)!, seeking, available }).description,
      education: edu || undefined,
      home: abs(l, '/'),
      works: g.featured.filter((w) => w.data.page && displayTitle(w.data, l, u.context)).map((w) => ({
        title: displayTitle(w.data, l, u.context)!,
        url: abs(l, `/work/${w.id}/`),
        alt: abs(other(l), `/work/${w.id}/`),
        dek: pick(w.data.dek, l),
        role: pick(w.data.role, l),
        team: isTeamWork(w.data),
      })),
      labels: { works: u.nav.work, teamTag: u.work.teamTag, role: u.meta.role, other: u.langSwitch },
    };
  };
  const [zh, en] = LOCALES.map(sideOf) as [LlmsSide, LlmsSide];
  const text = llmsText({
    name: [p.name.en, p.name.zh].filter(Boolean).join(' '),
    en,
    zh,
    links: [
      { label: 'English', url: en.home },
      { label: '中文', url: zh.home },
      { label: 'About', url: abs('en', '/about/') },
      { label: '關於我', url: abs('zh', '/about/') },
      { label: 'How I built this site', url: abs('en', '/build-log/') },
      { label: '這個網站怎麼做的', url: abs('zh', '/build-log/') },
      ...(p.linkedin.includes('example.invalid') ? [] : [{ label: 'LinkedIn', url: p.linkedin }]),
    ],
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
