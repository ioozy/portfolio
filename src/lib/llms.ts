/**
 * /llms.txt（D-C85；格式照 llmstxt.org：H1 名字 → 引言 → 分節的連結清單）：給 AI 工具讀的純文字簡介。
 * 契約：純函式，只用網站上已有的字（首頁 description、學歷、精選作品的標題、導言、角色），不另寫文案。
 *   英文在前（x-default 是英文），中文一節在後；每件作品同時給中英文頁的網址。
 *   團隊作品一律寫「團隊作品＋我的角色」（CLAUDE.md）；作品順序照精選編號。
 */
import type { Locale } from '../i18n/locale.ts';

export interface LlmsWork {
  title: string;
  url: string;
  /** 另一個語言的網址 */
  alt: string;
  dek?: string;
  role?: string;
  team: boolean;
}

export interface LlmsSide {
  /** 首頁 description（主張句＋職位＋可到職） */
  summary: string;
  education?: string;
  home: string;
  works: LlmsWork[];
  labels: { works: string; teamTag: string; role: string; other: string };
}

const end = (s: string, l: Locale) => (/[。.!?！？]$/.test(s) ? s : s + (l === 'zh' ? '。' : '.'));

function workLine(w: LlmsWork, l: Locale, x: LlmsSide['labels']): string {
  const colon = l === 'zh' ? '：' : ': ';
  const role = w.role && end(`${w.team ? x.teamTag : x.role}${colon}${w.role}`, l);
  const body = [w.dek && end(w.dek, l), role].filter(Boolean).join(l === 'zh' ? '' : ' ');
  return `- [${w.title}](${w.url})${body ? colon + body : ''}${l === 'zh' ? '' : ' '}${x.other}${colon}${w.alt}`;
}

export function llmsText(x: { name: string; en: LlmsSide; zh: LlmsSide; links: { label: string; url: string }[] }): string {
  const side = (s: LlmsSide, l: Locale) => [`## ${s.labels.works}`, '', ...s.works.map((w) => workLine(w, l, s.labels))];
  return [
    `# ${x.name}`,
    '',
    `> ${x.en.summary}`,
    '',
    ...(x.en.education ? [x.en.education, ''] : []),
    ...side(x.en, 'en'),
    '',
    `> ${x.zh.summary}`,
    '',
    ...(x.zh.education ? [x.zh.education, ''] : []),
    ...side(x.zh, 'zh'),
    '',
    '## Links',
    '',
    ...x.links.map((k) => `- [${k.label}](${k.url})`),
    '',
  ].join('\n');
}
